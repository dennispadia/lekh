import { Node, type Editor, type JSONContent, type MarkdownToken, type MarkdownTokenizer } from '@tiptap/core';
import type { Schema } from '@tiptap/pm/model';
import { detailsBlockAtStart, detailsMarkdown, MAX_DETAILS_DEPTH } from '../lib/details.js';
import { containsResolvedReference, inlineDestinations, referenceDefinitions, snapshot, withoutSource } from './publishing-source.js';

export interface DetailsOptions {
  /** Use a per-editor closure, or the matching getSchema() result for a standalone MarkdownManager. */
  schema: (() => Schema) | null;
}

const bodyClass = 'lekh-details-body';

const DetailsBlockSource = Node.create({
  name: 'lekhDetailsBlockSource',
  group: 'block',
  atom: true,
  addAttributes: () => ({ markdown: { default: '', rendered: false, parseHTML: element => element.textContent ?? '' } }),
  parseHTML: () => [{ tag: 'pre[data-lekh-details-source]' }],
  renderHTML: ({ node }) => ['pre', {
    'data-lekh-details-source': '', contenteditable: 'false',
    title: 'HTML source is preserved. Edit it in Markdown view.',
  }, String(node.attrs.markdown)],
  parseMarkdown: (token, helpers) => helpers.createNode('lekhDetailsBlockSource', { markdown: token.raw ?? '' }),
  renderMarkdown: node => String(node.attrs?.markdown ?? '').replace(/\r?\n$/, ''),
});

const DetailsInlineSource = Node.create({
  name: 'lekhDetailsInlineSource',
  group: 'inline',
  inline: true,
  atom: true,
  addAttributes: () => ({ markdown: { default: '', rendered: false, parseHTML: element => element.textContent ?? '' } }),
  parseHTML: () => [{ tag: 'span[data-lekh-details-source]' }],
  renderHTML: ({ node }) => ['span', {
    'data-lekh-details-source': '', contenteditable: 'false',
    title: 'HTML source is preserved. Edit it in Markdown view.',
  }, String(node.attrs.markdown)],
  parseMarkdown: (token, helpers) => helpers.createNode('lekhDetailsInlineSource', { markdown: token.raw ?? '' }),
  renderMarkdown: node => String(node.attrs?.markdown ?? ''),
});

function preserveHtmlTokens(value: unknown): void {
  if (Array.isArray(value)) {
    for (const item of value) {
      if (item && typeof item === 'object' && item.type === 'html' && typeof item.raw === 'string') {
        item.type = item.block ? 'lekhDetailsBlockSource' : 'lekhDetailsInlineSource';
      }
      preserveHtmlTokens(item);
    }
    return;
  }
  if (!value || typeof value !== 'object') return;
  const token = value as MarkdownToken;
  for (const key of ['tokens', 'items', 'header', 'rows', 'nestedTokens', 'panels']) preserveHtmlTokens(token[key]);
}

export function setDetailsEditable(editor: Editor, editable: boolean): void {
  editor.view.dom.querySelectorAll<HTMLInputElement>('.lekh-details-summary-input')
    .forEach(input => { input.disabled = !editable; });
}

function summaryValue(summary: unknown): string {
  return typeof summary === 'string' ? summary.replace(/[\r\n]+/g, ' ').trim() || 'Details' : 'Details';
}

function detailsTokenizer(): MarkdownTokenizer {
  let depth = 0;
  return {
    name: 'lekhDetails',
    level: 'block',
    start: source => /^ {0,3}<details\b/im.exec(source)?.index ?? -1,
    tokenize: (source, _tokens, lexer) => {
      const block = detailsBlockAtStart(source);
      if (!block) return undefined;
      if (depth >= MAX_DETAILS_DEPTH) return { type: 'lekhDetailsBlockSource', raw: block.raw };
      depth++;
      try {
        return {
          type: 'lekhDetails',
          raw: block.raw,
          summary: block.summary,
          open: block.open,
          tokens: lexer.blockTokens(block.body),
        };
      } finally {
        depth--;
      }
    },
  };
}

function bodyElement(element: HTMLElement): HTMLElement | undefined {
  return Array.from(element.children).find(child => child.classList.contains(bodyClass)) as HTMLElement | undefined;
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    lekhDetails: {
      setDetails: (summary?: string) => ReturnType;
    };
  }
}

export const DetailsNode = Node.create<DetailsOptions>({
  name: 'lekhDetails',
  group: 'block',
  content: 'block+',
  defining: true,

  addOptions: () => ({ schema: null }),
  addExtensions: () => [DetailsBlockSource, DetailsInlineSource],
  addAttributes: () => ({
    summary: {
      default: 'Details',
      rendered: false,
      parseHTML: element => summaryValue(element.querySelector(':scope > summary')?.textContent),
    },
    open: {
      default: false,
      rendered: false,
      parseHTML: element => element.hasAttribute('open'),
    },
    sourceMarkdown: { default: null, rendered: false, parseHTML: () => null },
    sourceBaseline: { default: null, rendered: false, parseHTML: () => null },
    sourceHasReferences: { default: false, rendered: false, parseHTML: () => false },
    sourceDefinitions: { default: [], rendered: false, parseHTML: () => [] },
  }),
  parseHTML: () => [{
    tag: 'details.lekh-details',
    getAttrs: element => bodyElement(element) ? null : false,
    contentElement: element => bodyElement(element)!,
  }],
  renderHTML: ({ node }) => ['details', { class: 'lekh-details', ...(node.attrs.open ? { open: '' } : {}) },
    ['summary', { contenteditable: 'false' }, summaryValue(node.attrs.summary)],
    ['div', { class: bodyClass }, 0]],

  markdownTokenName: 'lekhDetails',
  markdownTokenizer: detailsTokenizer(),
  parseMarkdown(token, helpers) {
    const sourceHasReferences = containsResolvedReference(token.tokens);
    const sourceDefinitions = referenceDefinitions(token.tokens);
    preserveHtmlTokens(token.tokens);
    const children = (helpers.parseBlockChildren ?? helpers.parseChildren)(token.tokens ?? []);
    const content = children.length ? children : [helpers.createNode('paragraph', undefined, [])];
    const node = helpers.createNode(this.name, { summary: summaryValue(token.summary), open: Boolean(token.open), sourceDefinitions }, content);
    node.attrs = {
      ...node.attrs,
      sourceMarkdown: token.raw ?? '',
      sourceBaseline: JSON.stringify(withoutSource(node)),
      sourceHasReferences,
    };
    return node;
  },
  renderMarkdown(node, helpers) {
    const schema = this.options.schema?.() ?? null;
    const raw = node.attrs?.sourceMarkdown;
    const baseline = node.attrs?.sourceBaseline;
    if (!node.attrs?.sourceHasReferences && typeof raw === 'string' && typeof baseline === 'string') {
      try {
        if (snapshot(node, schema) === snapshot(JSON.parse(baseline) as JSONContent, schema)) return raw.replace(/\r?\n$/, '');
      } catch (error) {
        console.warn('Invalid details provenance was ignored; the editable model will be serialized.', error);
      }
    }
    const renderedBody = (node.content ?? []).map((child, index) => {
      const rendered = node.attrs?.sourceHasReferences ? inlineDestinations(child) : child;
      return helpers.renderChild?.(rendered, index) ?? helpers.renderChildren([rendered]);
    }).join('\n\n');
    const definitions: string[] = Array.isArray(node.attrs?.sourceDefinitions)
      ? node.attrs.sourceDefinitions.filter((item: unknown): item is string => typeof item === 'string') : [];
    const body = [...definitions.map(raw => raw.replace(/(?:\r?\n)+$/, '')), renderedBody].filter(Boolean).join('\n\n');
    const summary = summaryValue(node.attrs?.summary);
    const original = typeof raw === 'string' ? detailsBlockAtStart(raw) : null;
    return detailsMarkdown(summary, Boolean(node.attrs?.open), body, original?.summary === summary ? original.sourceSummary : undefined);
  },

  addCommands() {
    return {
      setDetails: (summary = 'Details') => ({ commands }) => commands.wrapIn(this.name, { summary: summaryValue(summary) }),
    };
  },

  addNodeView() {
    return ({ node: initial, editor, getPos }) => {
      let current = initial;
      // Expanded/collapsed is view state; it must not mark the document as changed.
      let expanded = true;
      const dom = document.createElement('div');
      dom.className = 'lekh-details';
      const header = document.createElement('div');
      header.className = 'lekh-details-summary';
      header.contentEditable = 'false';
      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'lekh-details-toggle';
      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'lekh-details-summary-input';
      input.setAttribute('aria-label', 'Collapsible section summary');
      header.append(toggle, input);
      const contentDOM = document.createElement('div');
      contentDOM.className = bodyClass;
      dom.append(header, contentDOM);

      const paint = () => {
        dom.classList.toggle('is-collapsed', !expanded);
        toggle.textContent = '▸';
        toggle.title = expanded ? 'Collapse' : 'Expand';
        toggle.setAttribute('aria-expanded', String(expanded));
        input.disabled = !editor.isEditable;
        const summary = summaryValue(current.attrs.summary);
        if (document.activeElement !== input && input.value !== summary) input.value = summary;
      };
      toggle.addEventListener('mousedown', event => event.preventDefault());
      toggle.addEventListener('click', () => { expanded = !expanded; paint(); });
      const commit = () => {
        const position = typeof getPos === 'function' ? getPos() : undefined;
        if (typeof position !== 'number' || !editor.isEditable) return;
        const summary = summaryValue(input.value);
        if (summary === current.attrs.summary) return;
        editor.view.dispatch(editor.state.tr.setNodeMarkup(position, undefined, { ...current.attrs, summary }));
      };
      input.addEventListener('input', commit);
      input.addEventListener('change', commit);
      input.addEventListener('blur', () => { commit(); paint(); });
      input.addEventListener('keydown', event => {
        if (event.key === 'Enter') { event.preventDefault(); commit(); editor.commands.focus(); }
      });
      paint();
      return {
        dom,
        contentDOM,
        update: node => {
          if (node.type !== initial.type) return false;
          current = node;
          paint();
          return true;
        },
        stopEvent: event => header.contains(event.target as globalThis.Node),
        ignoreMutation: mutation => mutation.type !== 'selection' && (
          header.contains(mutation.target) || mutation.type === 'attributes' && mutation.target === dom
        ),
      };
    };
  },
});
