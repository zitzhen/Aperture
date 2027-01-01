import { useMemo, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { highlightCode, type ToolCallItem } from '@aperture/core';

interface ToolCallCardProps {
  call: ToolCallItem;
  defaultOpen?: boolean;
  onCopy?: (msg: string) => void;
}

export function ToolCallCard({ call, defaultOpen = false, onCopy }: ToolCallCardProps) {
  const [open, setOpen] = useState(defaultOpen);

  const argHtml = useMemo(
    () => highlightCode(call.formattedArguments, call.argumentsIsJson ? 'json' : 'text'),
    [call.formattedArguments, call.argumentsIsJson]
  );

  const resultHtml = useMemo(
    () => (call.result ? highlightCode(call.result.formatted, call.result.isJson ? 'json' : 'text') : ''),
    [call.result]
  );

  const copyText = (text: string, label: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    onCopy?.(label);
  };

  const isErr = Boolean(call.result?.isError);

  return (
    <div
      className="overflow-hidden rounded-md border"
      style={{ borderColor: 'var(--border)', background: 'var(--bg-elevated)' }}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full cursor-pointer items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors"
        style={{ background: 'var(--bg-surface)' }}
      >
        <div className="flex min-w-0 items-center gap-2 font-mono-code text-[12.5px]">
          <ChevronRight
            size={14}
            className="shrink-0 transition-transform duration-150"
            style={{
              color: 'var(--ink-muted)',
              transform: open ? 'rotate(90deg)' : 'rotate(0deg)'
            }}
          />
          <span className="shrink-0 font-semibold" style={{ color: 'var(--ink-primary)' }}>
            {call.name}
          </span>
          <span className="truncate" style={{ color: 'var(--ink-muted)' }}>
            ({call.argSummary})
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {call.result?.durationMs != null && (
            <span className="font-mono-code text-[11px]" style={{ color: 'var(--ink-muted)' }}>
              {call.result.durationMs}ms
            </span>
          )}
          <span
            className="rounded px-1.5 py-0.5 font-mono-code text-[10.5px] font-semibold tracking-[0.04em]"
            style={{
              color: isErr ? 'var(--status-err)' : 'var(--status-ok)',
              background: isErr ? 'var(--status-err-bg)' : 'var(--status-ok-bg)'
            }}
          >
            {call.result ? (isErr ? 'ERROR' : 'OK') : 'PENDING'}
          </span>
        </div>
      </button>

      {open && (
        <div className="border-t" style={{ borderColor: 'var(--border)' }}>
          <div className="px-3.5 py-3">
            <div className="mb-2 flex items-center justify-between">
              <span
                className="font-mono-code text-[11px] font-medium uppercase tracking-[0.06em]"
                style={{ color: 'var(--ink-muted)' }}
              >
                Arguments
              </span>
              <button
                type="button"
                onClick={() => copyText(call.formattedArguments, 'Arguments copied')}
                className="cursor-pointer rounded border px-2 py-0.5 font-mono-code text-[11px]"
                style={{ borderColor: 'var(--border)', color: 'var(--ink-secondary)' }}
              >
                Copy JSON
              </button>
            </div>
            <pre
              className="m-0 max-h-80 overflow-auto rounded border px-3 py-2.5 font-mono-code text-[12.5px] leading-[1.55]"
              style={{ borderColor: 'var(--border)', background: 'var(--bg-code)' }}
            >
              <code className="hljs" dangerouslySetInnerHTML={{ __html: argHtml }} />
            </pre>
          </div>

          {call.result && (
            <div className="border-t px-3.5 py-3" style={{ borderColor: 'var(--border)' }}>
              <div className="mb-2 flex items-center justify-between">
                <span
                  className="font-mono-code text-[11px] font-medium uppercase tracking-[0.06em]"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  Tool Result
                </span>
                <button
                  type="button"
                  onClick={() => copyText(call.result!.formatted, 'Tool result copied')}
                  className="cursor-pointer rounded border px-2 py-0.5 font-mono-code text-[11px]"
                  style={{ borderColor: 'var(--border)', color: 'var(--ink-secondary)' }}
                >
                  Copy Output
                </button>
              </div>
              <pre
                className="m-0 max-h-80 overflow-auto rounded border px-3 py-2.5 font-mono-code text-[12.5px] leading-[1.55]"
                style={{ borderColor: 'var(--border)', background: 'var(--bg-code)' }}
              >
                <code className="hljs" dangerouslySetInnerHTML={{ __html: resultHtml }} />
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
