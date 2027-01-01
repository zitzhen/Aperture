import { useEffect, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import type { SystemPromptItem } from '@aperture/core';
import { MarkdownProse } from './MarkdownProse';

interface SystemDossierProps {
  prompt: SystemPromptItem;
  defaultOpen: boolean;
  query?: string;
  onCopy?: (msg: string) => void;
}

export function SystemDossier({ prompt, defaultOpen, query, onCopy }: SystemDossierProps) {
  const [open, setOpen] = useState(defaultOpen);

  useEffect(() => {
    setOpen(defaultOpen);
  }, [defaultOpen]);

  const preview = prompt.content.replace(/\s+/g, ' ').slice(0, 90);

  return (
    <section
      className="overflow-hidden rounded-md border"
      style={{
        borderColor: 'var(--border)',
        background: 'var(--bg-surface)',
        marginBottom: 'var(--turn-gap)'
      }}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left transition-colors"
        style={{ background: 'transparent' }}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <ChevronRight
            size={14}
            className="shrink-0 transition-transform duration-150"
            style={{
              color: 'var(--ink-muted)',
              transform: open ? 'rotate(90deg)' : 'rotate(0deg)'
            }}
          />
          <span
            className="shrink-0 font-mono-code text-[11px] font-semibold uppercase tracking-[0.06em]"
            style={{ color: 'var(--ink-muted)' }}
          >
            {prompt.role} prompt
          </span>
          {!open && (
            <span className="truncate text-[13px]" style={{ color: 'var(--ink-secondary)' }}>
              {preview}
              {prompt.content.length > 90 ? '…' : ''}
            </span>
          )}
        </div>
        <span className="shrink-0 font-mono-code text-[11px]" style={{ color: 'var(--ink-muted)' }}>
          {prompt.content.length} chars
        </span>
      </button>

      {open && (
        <div
          className="border-t px-5 py-4"
          style={{ borderColor: 'var(--border)', background: 'var(--bg-elevated)' }}
        >
          <MarkdownProse content={prompt.content} query={query} onCopy={onCopy} />
        </div>
      )}
    </section>
  );
}
