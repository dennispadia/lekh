import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getSchema, type JSONContent } from '@tiptap/core';
import { MarkdownManager } from '@tiptap/markdown';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import { TableKit } from '@tiptap/extension-table';
import type { Schema } from '@tiptap/pm/model';
import { EditorState } from '@tiptap/pm/state';
import { Marked } from 'marked';
import { DetailsNode } from '../src/details-node.js';
import { AlertNode } from '../src/alert-node.js';
import { PublishingNode } from '../src/publishing-node.js';
import { detailsBlockAtStart, MAX_DETAILS_DEPTH } from '../lib/details.js';
import { parser, previewParser } from '../lib/markdown.js';

const sample = [
  '<details><summary>Cloud Shell commands (steps 1&ndash;3)</summary>',
  '',
  '```bash',
  'echo "</details>"',
  'az group list',
  '```',
  '',
  '</details>',
].join('\n');

function fixture() {
  let schema: Schema;
  const extensions = [
    StarterKit.configure({ trailingNode: false, link: { openOnClick: false } }),
    Image, TaskList, TaskItem.configure({ nested: true }), TableKit.configure({ table: { resizable: false } }),
    AlertNode.configure({ schema: () => schema }), DetailsNode.configure({ schema: () => schema }), PublishingNode,
  ];
  schema = getSchema(extensions);
  const manager = new MarkdownManager({ extensions, marked: new Marked() as unknown as typeof import('marked').marked });
  return { schema, manager };
}

function find(node: JSONContent, type: string): JSONContent | undefined {
  if (node.type === type) return node;
  for (const child of node.content ?? []) {
    const found = find(child, type);
    if (found) return found;
  }
  return undefined;
}

function destinations(node: JSONContent): { type: string; href: string; title: string | null }[] {
  const result = (node.marks ?? []).filter(mark => mark.type === 'link').map(mark => ({
    type: 'link', href: String(mark.attrs?.href), title: mark.attrs?.title ?? null,
  }));
  if (node.type === 'image') result.push({ type: 'image', href: String(node.attrs?.src), title: node.attrs?.title ?? null });
  return [...result, ...(node.content ?? []).flatMap(destinations)];
}

test('details blocks render as collapsible sections in Preview', () => {
  const html = parser.render(`Intro\n\n${sample}\n\nAfter`);
  assert.match(html, /<details class="lekh-details"><summary>Cloud Shell commands \(steps 1–3\)<\/summary>/);
  assert.match(html, /<code class="language-bash">echo &quot;&lt;\/details&gt;&quot;\naz group list/);
  assert.match(html, /<\/div><\/details>\n<p>After<\/p>/);
  assert.match(parser.render('<details open>\n<summary>A &amp; B</summary>\n\n- **one**\n\n</details>'),
    /<details class="lekh-details" open><summary>A &amp; B<\/summary>\n<div class="lekh-details-body">\n<ul>\n<li><strong>one<\/strong><\/li>/);
});

test('nested details and static exports', () => {
  const nested = '<details>\n<summary>Outer</summary>\n\n<details>\n<summary>Inner</summary>\n\nText\n\n</details>\n\n</details>';
  assert.equal(detailsBlockAtStart(nested)?.raw, nested);
  assert.equal(parser.render(nested).match(/<details class="lekh-details">/g)?.length, 2);
  assert.match(parser.render(sample, { publishingExport: true }), /<details class="lekh-details" open>/);
  assert.equal(detailsBlockAtStart('<details>\n<summary>Unclosed</summary>\n\ntext'), null);
});

test('Visual mode edits details content and saves unchanged blocks verbatim', () => {
  const { schema, manager } = fixture();
  const json = manager.parse(`Intro\n\n${sample}\n\nAfter`);
  const details = find(json, 'lekhDetails');
  assert.ok(details);
  assert.equal(details.attrs?.summary, 'Cloud Shell commands (steps 1–3)');
  assert.equal(details.attrs?.open, false);
  assert.equal(find(details, 'codeBlock')?.content?.[0]?.text, 'echo "</details>"\naz group list');
  assert.equal(manager.serialize(schema.nodeFromJSON(json).toJSON()), `Intro\n\n${sample}\n\nAfter`);

  details.attrs = { ...details.attrs, summary: 'Renamed <b>', open: true };
  assert.equal(manager.serialize(schema.nodeFromJSON(json).toJSON()),
    'Intro\n\n<details open>\n<summary>Renamed &lt;b&gt;</summary>\n\n```bash\necho "</details>"\naz group list\n```\n\n</details>\n\nAfter');
});

test('editing the body preserves unchanged summary markup', () => {
  const { schema, manager } = fixture();
  const source = '<details><summary><code>Install</code> &amp; verify</summary>\n\nOriginal body\n\n</details>';
  const json = manager.parse(source);
  const details = find(json, 'lekhDetails');
  assert.ok(details);
  const paragraph = find(details, 'paragraph');
  assert.ok(paragraph?.content?.[0]);
  paragraph.content[0].text = 'Updated body';
  assert.match(manager.serialize(schema.nodeFromJSON(json).toJSON()),
    /<summary><code>Install<\/code> &amp; verify<\/summary>\n\nUpdated body/);

  details.attrs = { ...details.attrs, summary: 'Renamed & checked' };
  assert.match(manager.serialize(schema.nodeFromJSON(json).toJSON()),
    /<summary>Renamed &amp; checked<\/summary>\n\nUpdated body/);
});

test('comments and fenced code cannot open or close a details section', () => {
  const source = [
    '<details>',
    '<summary>Outer</summary>',
    '',
    '<!--',
    '</details>',
    '<details>',
    'hidden',
    '-->',
    '',
    '```html',
    '</details>',
    '```',
    '',
    '<details>',
    '<summary>Inner</summary>',
    '',
    'Visible',
    '',
    '</details>',
    '',
    '</details>',
  ].join('\n');
  assert.equal(detailsBlockAtStart(`${source}\n\nOutside`)?.raw, source);
  const html = previewParser.render(`${source}\n\nOutside`);
  assert.equal((html.match(/<details class="lekh-details"/g) ?? []).length, 2);
  assert.doesNotMatch(html, /hidden|<!--/);
  assert.match(html, /<p>Outside<\/p>/);
});

test('comment markers inside indented code and fence info strings do not hide the closing tag', () => {
  for (const body of [
    '    <!--\n\nVisible',
    '```html <!--\n</details>\n```\n\nVisible',
  ]) {
    const source = `<details>\n<summary>Code</summary>\n\n${body}\n\n</details>`;
    assert.equal(detailsBlockAtStart(source)?.raw, source);
    assert.match(previewParser.render(source), /<p>Visible<\/p>/);
  }
});

test('editing a details body preserves block and inline comments as raw source', () => {
  const { schema, manager } = fixture();
  const source = '<details>\n<summary>Notes</summary>\n\nBefore <!-- inline --> text.\n\n<!--\n</details>\n<details>\nhidden\n-->\n\nAfter.\n\n</details>\n\nOutside';
  const doc = schema.nodeFromJSON(manager.parse(source));
  doc.check();
  assert.equal(manager.serialize(doc.toJSON()), source);
  const edited = EditorState.create({ schema, doc }).tr.insertText('Edited ', 2).doc;
  const markdown = manager.serialize(edited.toJSON());
  assert.match(markdown, /Edited Before <!-- inline --> text\./);
  assert.match(markdown, /<!--\n<\/details>\n<details>\nhidden\n-->/);
  assert.doesNotMatch(previewParser.render(markdown), /<!--|hidden/);
  assert.equal((previewParser.render(markdown).match(/<details class="lekh-details"/g) ?? []).length, 1);
});

test('editing a details body preserves comments nested in Markdown and other HTML', () => {
  const { schema, manager } = fixture();
  const body = [
    'Before **bold <!-- strong --> text** and <span>inline <!-- span --> text</span>.',
    '',
    '- Item <!-- list -->',
    '',
    '| Column |',
    '| --- |',
    '| Cell <!-- table --> |',
    '',
    '<div class="custom">',
    '<!-- block inside HTML -->',
    'Content',
    '</div>',
  ].join('\n');
  const source = `<details>\n<summary>Comments</summary>\n\n${body}\n\n</details>`;
  const doc = schema.nodeFromJSON(manager.parse(source));
  doc.check();
  const edited = EditorState.create({ schema, doc }).tr.insertText('Edited ', 2).doc;
  const markdown = manager.serialize(edited.toJSON());
  for (const comment of ['<!-- strong -->', '<!-- span -->', '<!-- list -->', '<!-- table -->', '<!-- block inside HTML -->']) {
    assert.ok(markdown.includes(comment), comment);
  }
  assert.match(markdown, /<span>inline <!-- span --> text<\/span>/);
  assert.match(markdown, /<div class="custom">\n<!-- block inside HTML -->\nContent\n<\/div>/);
  schema.nodeFromJSON(manager.parse(markdown)).check();
});

test('editing a details body preserves other raw HTML', () => {
  const { schema, manager } = fixture();
  const source = '<details>\n<summary>HTML</summary>\n\nBefore <kbd>Ctrl</kbd> text.\n\n' +
    '<div class="custom">\n<span>Custom content</span>\n</div>\n\nAfter.\n\n</details>';
  const doc = schema.nodeFromJSON(manager.parse(source));
  doc.check();
  const edited = EditorState.create({ schema, doc }).tr.insertText('Edited ', 2).doc;
  const markdown = manager.serialize(edited.toJSON());
  assert.match(markdown, /Before <kbd>Ctrl<\/kbd> text\./);
  assert.match(markdown, /<div class="custom">\n<span>Custom content<\/span>\n<\/div>/);
});

test('nested details beyond the editable depth remain intact when their ancestor changes', () => {
  const { schema, manager } = fixture();
  const depth = MAX_DETAILS_DEPTH + 2;
  let nested = 'Deep content';
  for (let index = 0; index < depth; index++) {
    nested = `<details>\n<summary>Level ${index}</summary>\n\nEditable ${index}.\n\n${nested}\n\n</details>`;
  }
  const doc = schema.nodeFromJSON(manager.parse(nested));
  doc.check();
  let deepest = 0;
  doc.descendants((node, pos) => { if (node.type.name === 'lekhDetails') deepest = pos; });
  const edited = EditorState.create({ schema, doc }).tr.insertText('Edited ', deepest + 2).doc;
  const markdown = manager.serialize(edited.toJSON());
  assert.match(markdown, /Edited Editable \d+\./);
  assert.equal((markdown.match(/<details>/g) ?? []).length, depth);
  assert.match(markdown, /Deep content/);
});

test('edited or deleted details definition producers cannot break sibling and nested reference consumers', () => {
  const { schema, manager } = fixture();
  for (const definition of [
    String.raw`[ref]: <docs/my file.md> "Spaced path"`,
    String.raw`[ref]: https://example.com/docs "A \"quoted\" title"`,
    String.raw`[ref]: <docs/a\>b.md> "Angle bracket and \\ backslash"`,
  ]) {
    const source = `<details>\n<summary>Definitions</summary>\n\nContext.\n\n${definition}\n\n</details>\n\n` +
      '<details>\n<summary>Consumer</summary>\n\n[docs][ref].\n\n![logo][ref]\n\n' +
      '<details>\n<summary>Nested</summary>\n\n- **[nested][ref]**\n\n</details>\n\n</details>';
    const doc = schema.nodeFromJSON(manager.parse(source));
    doc.check();
    const expected = destinations(doc.toJSON());
    assert.equal(expected.length, 3, definition);
    const state = EditorState.create({ schema, doc });
    for (const changed of [
      state.tr.insertText('Edited ', 2).doc,
      state.tr.delete(0, doc.firstChild!.nodeSize).doc,
    ]) {
      const model = changed.toJSON();
      const before = JSON.stringify(model);
      const markdown = manager.serialize(model);
      const reparsed = schema.nodeFromJSON(manager.parse(markdown));
      reparsed.check();
      assert.equal(JSON.stringify(model), before, 'serialization must not mutate the editor model');
      assert.deepEqual(destinations(reparsed.toJSON()), expected, definition);
      assert.doesNotMatch(markdown, /\[docs\]\[ref\]|!\[logo\]\[ref\]|\[nested\]\[ref\]/);
    }
  }
});

test('edited details retain owned definitions without duplicating nested definitions', () => {
  const { schema, manager } = fixture();
  const source = '<details>\n<summary>Outer</summary>\n\nContext.\n\n[outer]: https://example.com/outer\n\n' +
    '<details>\n<summary>Inner</summary>\n\nNested.\n\n[inner]: https://example.com/inner\n\n</details>\n\n</details>';
  const doc = schema.nodeFromJSON(manager.parse(source));
  const edited = EditorState.create({ schema, doc }).tr.insertText('Edited ', 2).doc;
  const markdown = manager.serialize(edited.toJSON());
  const html = previewParser.render(`${markdown}\n\n[outer] and [inner]`);
  assert.match(html, /href="https:\/\/example.com\/outer"/);
  assert.match(html, /href="https:\/\/example.com\/inner"/);
  assert.equal((markdown.match(/\[outer\]:/g) ?? []).length, 1);
  assert.equal((markdown.match(/\[inner\]:/g) ?? []).length, 1);
});
