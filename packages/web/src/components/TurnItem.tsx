import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import type { ConversationTurn } from '@aperture/core';
import { MarkdownProse } from './MarkdownProse';
import { ToolCallCard } from './ToolCallCard';

interface TurnItemProps {
  turn: ConversationTurn;
  showMeta: boolean;
  query?: string;
  expandTools?: boolean;
  onCopy?: (msg: string) => void;
  setRef: (el: HTMLElement | null) => void;
}

export function TurnItem({ turn, showMeta, query, expandTools, onCopy, setRef }: TurnItemProps) {
  const [reasoningOpen, setReasoningOpen] = useState(false);

  return (
    <article ref={setRef} className="relative">
      <div className="mb-2.5 flex items-center justify-between gap-3">
        <span
          className="inline-flex items-center gap-2 font-mono-code text-[11.5px] font-semibold uppercase tracking-[0.06em]"
          style={{ color: turn.role === 'user' ? 'var(--accent)' : 'var(--ink-muted)' }}
        >
          <span>{String(turn.index).padStart(2, '0')}</span>
          <span>·</span>
          <span>{turn.toolName ? `tool · ${turn.toolName}` : turn.role}</span>
        </span>

        {showMeta && (
          <div className="flex items-center gap-2.5 font-mono-code text-[11px]" style={{ color: 'var(--ink-muted)' }}>
            {turn.toolCalls.length > 0 && (
              <span>
                {turn.toolCalls.length} tool{turn.toolCalls.length > 1 ? 's' : ''}
              </span>
            )}
            {turn.timestamp && <span>{turn.timestamp}</span>}
          </div>
        )}
      </div>

      {turn.role === 'user' ? (
        <div
          className="rounded-md border px-5 py-4"
          style={{ borderColor: 'var(--border)', background: 'var(--bg-surface)' }}
        >
          {turn.images && turn.images.length > 0 && (
            <div className="mb-3 flex flex-wrap gap-2">
              {turn.images.map((img, i) => (
                <img
                  key={i}
                  src={img.url}
                  alt="Attached visual"
                  loading="lazy"
                  className="max-h-72 rounded border"
                  style={{ borderColor: 'var(--border)' }}
                />
              ))}
            </div>
          )}
          <MarkdownProse content={turn.content} query={query} onCopy={onCopy} />
        </div>
      ) : (
        <div className="py-0.5">
          {turn.reasoning && (
            <div
              className="mb-4 overflow-hidden rounded-md border border-dashed"
              style={{ borderColor: 'var(--border-strong)' }}
            >
              <button
                type="button"
                onClick={() => setReasoningOpen((v) => !v)}
                className="flex w-full cursor-pointer items-center justify-between px-3.5 py-2 font-mono-code text-[11.5px]"
                style={{ color: 'var(--ink-muted)' }}
              >
                <span className="inline-flex items-center gap-1.5">
                  <ChevronRight
                    size={13}
                    className="transition-transform duration-150"
                    style={{ transform: reasoningOpen ? 'rotate(90deg)' : 'rotate(0deg)' }}
                  />
                  REASONING TRACE
                </span>
                <span>{turn.reasoning.length} chars</span>
              </button>
              {reasoningOpen && (
                <div
                  className="border-t border-dashed px-4 py-3 font-display text-[14.5px] italic leading-[1.7]"
                  style={{ borderColor: 'var(--border)', color: 'var(--ink-secondary)' }}
                >
                  {turn.reasoning}
                </div>
              )}
            </div>
          )}

          {turn.content && <MarkdownProse content={turn.content} query={query} onCopy={onCopy} />}

          {turn.toolCalls.length > 0 && (
            <div className="my-4 flex flex-col gap-2.5">
              {turn.toolCalls.map((tc, idx) => (
                <ToolCallCard
                  key={tc.id}
                  call={tc}
                  defaultOpen={Boolean(expandTools) || (idx === 0 && turn.index === 2)}
                  onCopy={onCopy}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </article>
  );
}
