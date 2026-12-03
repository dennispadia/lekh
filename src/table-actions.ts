import { Extension } from '@tiptap/core';
import { TableView } from '@tiptap/extension-table';
import type { Node as ProseMirrorNode } from '@tiptap/pm/model';
import { Plugin, TextSelection, type Command } from '@tiptap/pm/state';
import { addRowBefore, addRowAfter, deleteRow, addColumnBefore, addColumnAfter, deleteColumn,
  deleteTable, isInTable, selectedRect } from '@tiptap/pm/tables';
import { Decoration, DecorationSet, type EditorView } from '@tiptap/pm/view';
import { ContextMenu } from './context-menu.js';
import type { ContextMenuItem } from './bridge.js';

const structuralActions: Record<string, Command> = {
  'row-above': addRowBefore, 'row-below': addRowAfter, 'delete-row': deleteRow,
  'column-left': addColumnBefore, 'column-right': addColumnAfter, 'delete-column': deleteColumn,
  'delete-table': deleteTable,
};

export class AutoFitTableView extends TableView {
  update(node: ProseMirrorNode): boolean {
    if (!super.update(node)) return false;
    const columns = this.colgroup.querySelectorAll('col');
    let column = 0;
    node.firstChild?.forEach(cell => {
      for (let index = 0; index < cell.attrs.colspan; index++, column++) {
        // Tiptap leaves the previous inline width behind when a width is cleared.
        if (!cell.attrs.colwidth?.[index]) columns[column]?.style.removeProperty('width');
      }
    });
    return true;
  }
}

/** Alignment belongs to the whole Markdown column, not just its selected cell. */
export function tableCellAction(action: string): Command {
  return (state, dispatch, view) => {
    if (!isInTable(state)) return false;
    if (structuralActions[action]) return structuralActions[action](state, dispatch, view);
    if (action !== 'auto-width' && !['align-left', 'align-center', 'align-right'].includes(action)) return false;
    const rect = selectedRect(state);
    const positions = action === 'auto-width' ? [...new Set(rect.map.map)]
      : rect.map.cellsInRect({ left: rect.left, right: rect.right, top: 0, bottom: rect.map.height });
    const attribute = action === 'auto-width' ? 'colwidth' : 'align';
    const value = action === 'auto-width' ? null : action.slice(6);
    const transaction = state.tr;
    for (const offset of positions) {
      const cell = rect.table.nodeAt(offset);
      if (cell && cell.attrs[attribute] !== value) {
        transaction.setNodeMarkup(rect.tableStart + offset, undefined, { ...cell.attrs, [attribute]: value });
      }
    }
    if (dispatch && transaction.docChanged) dispatch(transaction);
    return true;
  };
}

const items: [string, string][] = [
  ['row-above', 'Insert row above'], ['row-below', 'Insert row below'], ['delete-row', 'Delete row'],
  ['column-left', 'Insert column left'], ['column-right', 'Insert column right'], ['delete-column', 'Delete column'],
  ['align-left', 'Align column left'], ['align-center', 'Align column center'], ['align-right', 'Align column right'],
  ['auto-width', 'Auto-fit columns'], ['delete-table', 'Delete table'],
];

function actionIcon(name: string): string {
  const paths = name.startsWith('align-')
    ? name === 'align-center' ? '<path d="M4 5h16M8 10h8M4 15h16M8 20h8"/>'
      : name === 'align-right' ? '<path d="M4 5h16M12 10h8M4 15h16M12 20h8"/>'
        : '<path d="M4 5h16M4 10h8M4 15h16M4 20h8"/>'
    : name.startsWith('delete-') ? '<path d="M4 6h16M9 6V3h6v3M7 6l1 15h8l1-15M10 10v7M14 10v7"/>'
      : name.startsWith('row-') ? '<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M3 10h18M3 15h18M9 7h6"/>'
        : name.startsWith('column-') ? '<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M9 4v16M15 4v16M6 9v6"/>'
          : '<path d="M3 5v14M21 5v14M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4"/>';
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">${paths}</svg>`;
}

let menuId = 0;

export const TableCellActions = Extension.create({
  name: 'tableCellActions',
  addProseMirrorPlugins() {
    let menu: ContextMenu | undefined;
    let origin: HTMLButtonElement | undefined;
    const open = (view: EditorView, button: HTMLButtonElement, position: number) => {
      if (!view.editable || !view.dom.contains(button) || !menu) return;
      view.focus();
      view.dispatch(view.state.tr.setSelection(TextSelection.near(view.state.doc.resolve(position))));
      origin = button;
      const bounds = button.getBoundingClientRect();
      const entries: ContextMenuItem[] = [];
      for (const [id, label] of items) {
        if (['column-left', 'align-left', 'auto-width', 'delete-table'].includes(id)) {
          entries.push({ id: `${id}-separator`, label: '', enabled: false, separator: true });
        }
        entries.push({ id, label, icon: id, enabled: tableCellAction(id)(view.state), separator: false });
      }
      button.setAttribute('aria-expanded', 'true');
      menu.show({ id: 'table-cell', x: bounds.right - 236, y: bounds.bottom + 3, items: entries }, button, action => {
        if (!view.editable) return;
        tableCellAction(action)(view.state, view.dispatch, view);
        view.focus();
      });
    };
    const decorations = (doc: ProseMirrorNode) => {
      const widgets: Decoration[] = [];
      doc.descendants((node, position) => {
        if (!['tableCell', 'tableHeader'].includes(node.type.name)) return;
        widgets.push(Decoration.widget(position + 1, (view, getPosition) => {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'table-cell-actions';
          button.contentEditable = 'false';
          button.tabIndex = -1;
          button.setAttribute('aria-label', 'Table cell actions');
          button.setAttribute('aria-haspopup', 'menu');
          button.setAttribute('aria-expanded', 'false');
          button.title = 'Table cell actions (Alt+Down)';
          button.innerHTML = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg>';
          button.addEventListener('mousedown', event => event.preventDefault());
          button.addEventListener('click', event => {
            event.preventDefault();
            event.stopPropagation();
            const current = getPosition();
            if (current !== undefined) open(view, button, current);
          });
          return button;
        }, { side: -1, stopEvent: () => true, ignoreSelection: true }));
      });
      return DecorationSet.create(doc, widgets);
    };
    const plugin: Plugin<DecorationSet> = new Plugin<DecorationSet>({
      state: {
        init: (_, state) => decorations(state.doc),
        apply: (transaction, previous) => transaction.docChanged ? decorations(transaction.doc) : previous,
      },
      props: {
        decorations: state => plugin.getState(state),
        handleKeyDown: (view, event) => {
          if (!view.editable || !event.altKey || event.key !== 'ArrowDown' || !isInTable(view.state)) return false;
          const { $from } = view.state.selection;
          for (let depth = $from.depth; depth > 0; depth--) {
            if (!['tableCell', 'tableHeader'].includes($from.node(depth).type.name)) continue;
            const cell = view.nodeDOM($from.before(depth));
            const button = cell instanceof HTMLElement ? cell.querySelector<HTMLButtonElement>('.table-cell-actions') : null;
            if (button) { open(view, button, $from.start(depth)); return true; }
          }
          return false;
        },
      },
      view: view => {
        menu = new ContextMenu(() => '', { id: `table-cell-menu-${++menuId}`, label: 'Table cell actions', itemIcon: actionIcon });
        const dismiss = () => { menu?.hide(); origin?.setAttribute('aria-expanded', 'false'); };
        const outside = (event: Event) => {
          if (event.target instanceof Element && !event.target.closest('.table-cell-actions, .editor-context-menu')) dismiss();
        };
        const toggle = () => {
          if (!document.querySelector(`#table-cell-menu-${id}:popover-open`)) origin?.setAttribute('aria-expanded', 'false');
        };
        const id = menuId;
        const root = document.getElementById(`table-cell-menu-${id}`)!;
        root.addEventListener('toggle', toggle);
        window.addEventListener('scroll', dismiss, true);
        document.addEventListener('pointerdown', outside, true);
        return {
          update: (_, previous) => {
            if (previous.doc !== view.state.doc || previous.selection !== view.state.selection || !view.editable) dismiss();
          },
          destroy: () => {
            window.removeEventListener('scroll', dismiss, true);
            document.removeEventListener('pointerdown', outside, true);
            root.removeEventListener('toggle', toggle);
            menu?.destroy();
          },
        };
      },
    });
    return [plugin];
  },
});
