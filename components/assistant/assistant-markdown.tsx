import { memo } from 'react';
import { parseAssistantMarkdown, parseInlineBold } from '@/lib/assistant/markdown-blocks';

function Inline({ text }: { text: string }) {
  return (
    <>
      {parseInlineBold(text).map((segment, index) =>
        segment.bold ? (
          <strong key={index} className="font-semibold text-foreground">
            {segment.text}
          </strong>
        ) : (
          <span key={index}>{segment.text}</span>
        ),
      )}
    </>
  );
}

/** Lightweight markdown for assistant answers: headings, bullets, paragraphs and bold. */
export const AssistantMarkdown = memo(function AssistantMarkdown({ markdown }: { markdown: string }) {
  const blocks = parseAssistantMarkdown(markdown);
  return (
    <div className="flex flex-col gap-1.5 text-sm leading-relaxed">
      {blocks.map((block, index) => {
        switch (block.kind) {
          case 'heading':
            return (
              <h4 key={index} className="mt-1 font-semibold text-foreground">
                <Inline text={block.text} />
              </h4>
            );
          case 'bullet':
            return (
              <p key={index} className="flex gap-2 pl-1">
                <span aria-hidden className="text-primary">•</span>
                <span>
                  <Inline text={block.text} />
                </span>
              </p>
            );
          case 'paragraph':
            return (
              <p key={index}>
                <Inline text={block.text} />
              </p>
            );
          default: {
            const _exhaustive: never = block;
            return _exhaustive;
          }
        }
      })}
    </div>
  );
});
