import type MarkdownIt from 'markdown-it';
import { unescapeAll } from 'markdown-it/lib/common/utils.mjs';
import { scanHtmlComments } from './publishing.js';

export type DetailsBlock = {
  raw: string;
  summary: string;
  sourceSummary?: string;
  open: boolean;
  body: string;
  /** Line offsets within the matched source: body is [bodyStart, bodyEnd), closing tag is on bodyEnd. */
  bodyStart: number;
  bodyEnd: number;
  lines: number;
};

export const MAX_DETAILS_DEPTH = 12;
const openPattern = /^ {0,3}<details(\s+open(?:\s*=\s*(?:""|''|"open"|'open'|open))?)?\s*>[ \t]*(.*)$/i;
const summaryPattern = /^ {0,3}<summary\s*>(.*?)<\/summary\s*>[ \t]*$/i;
const closePattern = /^ {0,3}<\/details\s*>[ \t]*$/i;
const fencePattern = /^ {0,3}(`{3,}|~{3,})(.*)$/;

/** Plain summary text; markup inside <summary> is reduced to its text. */
export function summaryText(html: string): string {
  return unescapeAll(html.replace(/<[^>]*>/g, '')).replace(/\s+/g, ' ').trim();
}

export function summaryMarkup(text: string): string {
  return text.replace(/[\r\n]+/g, ' ').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function detailsMarkdown(summary: string, open: boolean, body: string, sourceSummary?: string): string {
  const summaryLine = sourceSummary ?? `<summary>${summaryMarkup(summary)}</summary>`;
  return `<details${open ? ' open' : ''}>\n${summaryLine}\n\n${body.replace(/^(?:\r?\n)+|(?:\r?\n)+$/g, '')}\n\n</details>`;
}

/** Recognizes a <details> block whose tags sit on their own lines (as GitHub and Learn authors write them). */
export function detailsBlockAtStart(source: string): DetailsBlock | null {
  const lines = source.split('\n');
  const text = (index: number) => lines[index]?.replace(/\r$/, '');
  const opening = openPattern.exec(text(0) ?? '');
  if (!opening) return null;
  let summary = '';
  let sourceSummary: string | undefined;
  let cursor = 1;
  const inline = opening[2].trim();
  if (inline) {
    const match = summaryPattern.exec(inline);
    if (!match) return null;
    sourceSummary = match[0].trim();
    summary = summaryText(match[1]);
  } else {
    while (cursor < lines.length && !text(cursor)!.trim()) cursor++;
    const match = summaryPattern.exec(text(cursor) ?? '');
    if (match) { sourceSummary = match[0].trim(); summary = summaryText(match[1]); cursor++; }
    else cursor = 1;
  }
  const bodyStart = cursor;
  let depth = 0;
  let comment = false;
  let fence: { character: string; length: number } | undefined;
  for (; cursor < lines.length; cursor++) {
    const line = text(cursor)!;
    const marker = fencePattern.exec(line);
    if (fence) {
      if (marker && marker[1][0] === fence.character && marker[1].length >= fence.length && !marker[2].trim()) fence = undefined;
      continue;
    }
    if (!comment && /^(?: {4}|\t)/.test(line)) continue;
    if (!comment && marker && (marker[1][0] !== '`' || !marker[2].includes('`'))) {
      fence = { character: marker[1][0], length: marker[1].length };
      continue;
    }
    const state = scanHtmlComments(line, comment);
    comment = state.open;
    if (state.touched) continue;
    if (openPattern.test(line)) depth++;
    else if (closePattern.test(line)) {
      if (!depth) {
        const body = lines.slice(bodyStart, cursor).map(item => item.replace(/\r$/, '')).join('\n')
          .replace(/^(?:[ \t]*\n)+/, '').replace(/(?:\n[ \t]*)+$/, '');
        const raw = lines.slice(0, cursor + 1).join('\n');
        return { raw, summary: summary || 'Details', sourceSummary, open: Boolean(opening[1]), body, bodyStart, bodyEnd: cursor, lines: cursor + 1 };
      }
      depth--;
    }
  }
  return null;
}

export function registerDetails(parser: MarkdownIt): void {
  let depth = 0;
  parser.block.ruler.before('fence', 'lekh_details', (state, start, end, silent) => {
    if (state.sCount[start] - state.blkIndent >= 4) return false;
    const first = state.bMarks[start] + state.tShift[start];
    if (state.src.charCodeAt(first) !== 0x3c || !/^<details\b/i.test(state.src.slice(first, first + 9))) return false;
    if (depth >= MAX_DETAILS_DEPTH) return false;
    const block = detailsBlockAtStart(state.getLines(start, end, state.blkIndent, false));
    if (!block) return false;
    if (silent) return true;
    const stop = start + block.lines;
    const open = state.push('lekh_details_open', 'details', 1);
    open.map = [start, stop];
    open.meta = { summary: block.summary, open: block.open };
    if (block.open) open.attrSet('open', '');
    const oldParent = state.parentType;
    const oldMax = state.lineMax;
    const oldIndent = state.blkIndent;
    state.parentType = 'lekh_details' as typeof state.parentType;
    state.lineMax = start + block.bodyEnd;
    depth++;
    try {
      state.md.block.tokenize(state, start + block.bodyStart, start + block.bodyEnd);
    } finally {
      depth--;
      state.parentType = oldParent;
      state.lineMax = oldMax;
      state.blkIndent = oldIndent;
    }
    state.push('lekh_details_close', 'details', -1);
    state.line = stop;
    return true;
  }, { alt: ['paragraph', 'reference', 'blockquote', 'list'] });

  const escape = parser.utils.escapeHtml;
  parser.renderer.rules.lekh_details_open = (tokens, index, _options, env) => {
    const meta = tokens[index].meta as { summary: string; open: boolean };
    // Static PDF/print exports cannot be expanded by readers, so always show the content.
    const open = meta.open || (env?.publishingExport && !env.publishingInteractive);
    return `<details class="lekh-details"${open ? ' open' : ''}><summary>${escape(meta.summary)}</summary>\n<div class="lekh-details-body">\n`;
  };
  parser.renderer.rules.lekh_details_close = () => '</div></details>\n';
}
