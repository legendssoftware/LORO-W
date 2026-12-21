export type AssistantMarkdownBlock =
  | { kind: 'heading'; text: string }
  | { kind: 'bullet'; text: string }
  | { kind: 'paragraph'; text: string };

export type InlineSegment = { text: string; bold: boolean };

/**
 * Splits assistant markdown into headings, bullets and paragraphs.
 * Markdown tables and rules are dropped because tables arrive as structured data.
 * @param markdown Assistant answer markdown
 */
export function parseAssistantMarkdown(markdown: string): AssistantMarkdownBlock[] {
  const blocks: AssistantMarkdownBlock[] = [];
  for (const rawLine of markdown.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('|') || /^-{3,}$/.test(line)) continue;
    const heading = line.match(/^#{1,6}\s+(.*)$/);
    if (heading) {
      blocks.push({ kind: 'heading', text: heading[1] });
      continue;
    }
    const bullet = line.match(/^(?:[-*+]|\d+[.)])\s+(.*)$/);
    if (bullet) {
      blocks.push({ kind: 'bullet', text: bullet[1] });
      continue;
    }
    blocks.push({ kind: 'paragraph', text: line });
  }
  return blocks;
}

/**
 * Splits a line on `**bold**` markers; other inline markdown is shown as plain text.
 * @param text One markdown line
 */
export function parseInlineBold(text: string): InlineSegment[] {
  return text
    .split(/(\*\*[^*]+\*\*)/g)
    .filter(Boolean)
    .map((part) =>
      part.startsWith('**') && part.endsWith('**') && part.length > 4
        ? { text: part.slice(2, -2), bold: true }
        : { text: part.replace(/`([^`]+)`/g, '$1'), bold: false },
    );
}
