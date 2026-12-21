import { describe, expect, it } from 'vitest';
import { parseAssistantMarkdown, parseInlineBold } from '@/lib/assistant/markdown-blocks';

describe('parseAssistantMarkdown', () => {
  it('splits headings, bullets and paragraphs and drops markdown tables', () => {
    const blocks = parseAssistantMarkdown(
      ['## Headline', 'Sales are **up 12%**.', '', '- Coach Sam', '2. Call Jane', '| a | b |', '|---|---|', '---'].join('\n'),
    );
    expect(blocks).toEqual([
      { kind: 'heading', text: 'Headline' },
      { kind: 'paragraph', text: 'Sales are **up 12%**.' },
      { kind: 'bullet', text: 'Coach Sam' },
      { kind: 'bullet', text: 'Call Jane' },
    ]);
  });
});

describe('parseInlineBold', () => {
  it('marks bold segments', () => {
    expect(parseInlineBold('Revenue **R1 000** today')).toEqual([
      { text: 'Revenue ', bold: false },
      { text: 'R1 000', bold: true },
      { text: ' today', bold: false },
    ]);
  });

  it('keeps unmatched markers as plain text', () => {
    expect(parseInlineBold('2 ** 3')).toEqual([{ text: '2 ** 3', bold: false }]);
  });
});
