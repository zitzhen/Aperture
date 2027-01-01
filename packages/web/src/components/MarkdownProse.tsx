import { useMemo } from 'react';
import { parseMarkdownBlocks, renderInlineHtml } from '@aperture/core';
import { CodeBlock } from './CodeBlock';

interface MarkdownProseProps {
  content: string;
  query?: string;
  onCopy?: (msg: string) => void;
}

export function MarkdownProse({ content, query, onCopy }: MarkdownProseProps) {
  const blocks = useMemo(() => parseMarkdownBlocks(content), [content]);

  return (
    <div className="ap-prose">
      {blocks.map((block, i) => {
        switch (block.type) {
          case 'code':
            return <CodeBlock key={i} code={block.code} lang={block.lang} onCopy={onCopy} />;
          case 'heading': {
            const Tag = `h${block.level}` as 'h1' | 'h2' | 'h3';
            return <Tag key={i} dangerouslySetInnerHTML={{ __html: renderInlineHtml(block.text, query) }} />;
          }
          case 'quote':
            return (
              <blockquote
                key={i}
                dangerouslySetInnerHTML={{ __html: renderInlineHtml(block.text, query).replace(/\n/g, '<br/>') }}
              />
            );
          case 'ul':
            return (
              <ul key={i}>
                {block.items.map((item, idx) => (
                  <li key={idx} dangerouslySetInnerHTML={{ __html: renderInlineHtml(item, query) }} />
                ))}
              </ul>
            );
          case 'ol':
            return (
              <ol key={i}>
                {block.items.map((item, idx) => (
                  <li key={idx} dangerouslySetInnerHTML={{ __html: renderInlineHtml(item, query) }} />
                ))}
              </ol>
            );
          case 'hr':
            return <hr key={i} />;
          case 'paragraph':
            return (
              <p
                key={i}
                dangerouslySetInnerHTML={{ __html: renderInlineHtml(block.text, query).replace(/\n/g, '<br/>') }}
              />
            );
        }
      })}
    </div>
  );
}
