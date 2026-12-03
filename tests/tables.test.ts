import { test } from 'node:test';
import assert from 'node:assert/strict';
import MarkdownIt from 'markdown-it';
import { MAX_TABLE_COLUMNS, MAX_TABLE_ROWS, tableMarkdown, validateTableSize } from '../lib/tables.js';
import { getSchema } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { TableKit } from '@tiptap/extension-table';
import { EditorState, TextSelection } from '@tiptap/pm/state';
import { history, undo } from '@tiptap/pm/history';
import { MarkdownManager } from '@tiptap/markdown';
import { tableCellAction } from '../src/table-actions.js';

test('table dimensions accept inclusive limits and reject invalid or oversized values', () => {
  for (const [rows, columns] of [[1, 1], [4, 3], [MAX_TABLE_ROWS, MAX_TABLE_COLUMNS]]) {
    assert.doesNotThrow(() => validateTableSize(rows, columns));
  }
  for (const [rows, columns] of [[0, 3], [4, 0], [-1, 3], [1.5, 3], [4, 2.5], [NaN, 3], [4, Infinity], [101, 3], [4, 51]]) {
    assert.throws(() => tableMarkdown(rows, columns), /whole numbers/);
  }
});

test('Markdown tables render the exact chosen dimensions, counting the header as a row', () => {
  const parser = new MarkdownIt();
  for (const [rows, columns] of [[1, 1], [4, 3], [7, 5], [MAX_TABLE_ROWS, MAX_TABLE_COLUMNS]]) {
    const html = parser.render(tableMarkdown(rows, columns));
    assert.equal((html.match(/<tr>/g) ?? []).length, rows);
    assert.equal((html.match(/<th>/g) ?? []).length, columns);
    assert.equal((html.match(/<td>/g) ?? []).length, (rows - 1) * columns);
  }
});

function actionFixture() {
  const extensions = [StarterKit, TableKit];
  const schema = getSchema(extensions);
  const paragraph = (text: string) => schema.nodes.paragraph.create(null, schema.text(text));
  const table = () => schema.nodes.table.create(null, [
    schema.nodes.tableRow.create(null, [
      schema.nodes.tableHeader.create(null, paragraph('#')),
      schema.nodes.tableHeader.create(null, paragraph('Question')),
    ]),
    ...['1', '2'].map(number => schema.nodes.tableRow.create(null, [
      schema.nodes.tableCell.create(null, paragraph(number)),
      schema.nodes.tableCell.create(null, paragraph(`Question ${number}`)),
    ])),
  ]);
  const doc = schema.nodes.doc.create(null, [table(), paragraph('Between tables'), table()]);
  let state = EditorState.create({ schema, doc, selection: TextSelection.create(doc, 4), plugins: [history()] });
  const dispatch = (transaction: typeof state.tr) => { state = state.apply(transaction); };
  return {
    get state() { return state; },
    run: (action: string) => tableCellAction(action)(state, dispatch),
    undo: () => undo(state, dispatch),
    markdown: () => new MarkdownManager({ extensions }).serialize(state.doc.toJSON()),
    resize: () => {
      const transaction = state.tr;
      state.doc.firstChild!.descendants((node, pos) => {
        if (['tableCell', 'tableHeader'].includes(node.type.name)) {
          transaction.setNodeMarkup(pos + 1, undefined, { ...node.attrs, colwidth: [120] });
        }
      });
      dispatch(transaction);
    },
  };
}

test('cell actions insert on either side of the selected cell and preserve undo and neighboring tables', () => {
  for (const [action, rows, columns] of [
    ['row-above', 4, 2], ['row-below', 4, 2], ['delete-row', 2, 2],
    ['column-left', 3, 3], ['column-right', 3, 3], ['delete-column', 3, 1],
  ] as const) {
    const fixture = actionFixture();
    const original = fixture.state.doc;
    assert.equal(fixture.run(action), true);
    assert.equal(fixture.state.doc.firstChild!.childCount, rows);
    assert.equal(fixture.state.doc.firstChild!.firstChild!.childCount, columns);
    assert.ok(fixture.state.doc.lastChild!.eq(original.lastChild!));
    if (action === 'column-left') assert.equal(fixture.state.doc.firstChild!.firstChild!.child(1).textContent, '#');
    if (action === 'column-right') assert.equal(fixture.state.doc.firstChild!.firstChild!.child(0).textContent, '#');
    assert.equal(fixture.undo(), true);
    assert.ok(fixture.state.doc.eq(original));
  }
});

test('column alignment updates every row, survives Markdown, and does not change adjacent columns or tables', () => {
  for (const align of ['left', 'center', 'right']) {
    const fixture = actionFixture();
    const neighboringTable = fixture.state.doc.lastChild!;
    assert.equal(fixture.run(`align-${align}`), true);
    fixture.state.doc.firstChild!.forEach(row => {
      assert.equal(row.firstChild!.attrs.align, align);
      assert.equal(row.lastChild!.attrs.align, null);
    });
    const separator = fixture.markdown().split('\n').find(line => /^\|\s*:?-/.test(line))!;
    assert.match(separator, align === 'center' ? /^\|\s*:-+:/ : align === 'right' ? /^\|\s*-+:/ : /^\|\s*:-+/);
    assert.ok(fixture.state.doc.lastChild!.eq(neighboringTable));
  }
});

test('auto-fit clears only the current table widths and retains contents and alignment', () => {
  const fixture = actionFixture();
  fixture.run('align-right');
  fixture.resize();
  const before = fixture.markdown();
  assert.equal(fixture.state.doc.firstChild!.firstChild!.firstChild!.attrs.colwidth[0], 120);
  assert.equal(fixture.run('auto-width'), true);
  fixture.state.doc.firstChild!.descendants(node => {
    if (['tableCell', 'tableHeader'].includes(node.type.name)) assert.equal(node.attrs.colwidth, null);
  });
  assert.equal(fixture.markdown(), before);
  assert.equal(fixture.state.doc.firstChild!.firstChild!.firstChild!.attrs.align, 'right');
});

test('delete table removes only its own table; cell commands cannot run outside a table', () => {
  const fixture = actionFixture();
  const otherTable = fixture.state.doc.lastChild!;
  assert.equal(fixture.run('delete-table'), true);
  assert.equal(fixture.state.doc.childCount, 2);
  assert.ok(fixture.state.doc.lastChild!.eq(otherTable));
  assert.equal(fixture.run('row-below'), false);
  assert.equal(fixture.run('align-center'), false);
});
