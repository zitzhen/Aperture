import { useState } from 'react';
import { Download, Upload } from 'lucide-react';
import type { ReadingTheme } from '@aperture/core';
import { BUILTIN_SAMPLES } from '../data/samples';
import { CodeBlock } from './CodeBlock';

interface ImportModalProps {
  onClose: () => void;
  onPickFile: () => void;
  onLoadRaw: (raw: string, fileName: string) => void;
  parseError: string;
}

export function ImportModal({ onClose, onPickFile, onLoadRaw, parseError }: ImportModalProps) {
  const [pasteText, setPasteText] = useState('');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-lg border shadow-2xl"
        style={{ borderColor: 'var(--border-strong)', background: 'var(--bg-elevated)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center justify-between border-b px-5 py-4"
          style={{ borderColor: 'var(--border)' }}
        >
          <h2 className="m-0 font-display text-[18px] font-semibold">Open OpenAI JSON / JSONL</h2>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded border px-2.5 py-1 text-[13px]"
            style={{ borderColor: 'var(--border)', color: 'var(--ink-secondary)' }}
          >
            Close
          </button>
        </div>

        <div className="flex flex-col gap-4 p-5">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onPickFile}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md px-3 text-[13px] font-medium"
              style={{ background: 'var(--ink-primary)', color: 'var(--bg-canvas)' }}
            >
              <Upload size={14} />
              <span>Choose .json / .jsonl file</span>
            </button>

            {BUILTIN_SAMPLES.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onLoadRaw(s.raw, s.fileName)}
                className="inline-flex h-8 cursor-pointer items-center rounded-md border px-2.5 text-[12.5px]"
                style={{ borderColor: 'var(--border)', color: 'var(--ink-primary)' }}
              >
                Sample: {s.label}
              </button>
            ))}
          </div>

          <div>
            <div
              className="mb-1.5 font-mono-code text-[11px] uppercase tracking-[0.06em]"
              style={{ color: 'var(--ink-muted)' }}
            >
              Or paste OpenAI JSON / JSONL directly
            </div>
            <textarea
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder='{"model":"gpt-4o","messages":[{"role":"system","content":"..."},{"role":"user","content":"..."}]}'
              className="min-h-48 w-full resize-y rounded-md border p-3 font-mono-code text-[12.5px] leading-relaxed outline-none"
              style={{
                borderColor: 'var(--border-strong)',
                background: 'var(--bg-code)',
                color: 'var(--ink-primary)'
              }}
            />
          </div>

          {parseError && (
            <div className="font-mono-code text-[12.5px]" style={{ color: 'var(--status-err)' }}>
              {parseError}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              disabled={!pasteText.trim()}
              onClick={() => onLoadRaw(pasteText, 'pasted-conversation.json')}
              className="inline-flex h-8 cursor-pointer items-center rounded-md px-3.5 text-[13px] font-medium disabled:opacity-40"
              style={{ background: 'var(--ink-primary)', color: 'var(--bg-canvas)' }}
            >
              Render Conversation
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface ExportModalProps {
  defaultTheme: ReadingTheme;
  defaultExpandSystem: boolean;
  onClose: () => void;
  onExport: (opts: { theme: ReadingTheme; expandSystem: boolean; redact: boolean }) => void;
}

export function ExportModal({ defaultTheme, defaultExpandSystem, onClose, onExport }: ExportModalProps) {
  const [theme, setTheme] = useState<ReadingTheme>(defaultTheme);
  const [expandSystem, setExpandSystem] = useState(defaultExpandSystem);
  const [redact, setRedact] = useState(true);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-lg border shadow-2xl"
        style={{ borderColor: 'var(--border-strong)', background: 'var(--bg-elevated)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center justify-between border-b px-5 py-4"
          style={{ borderColor: 'var(--border)' }}
        >
          <h2 className="m-0 font-display text-[18px] font-semibold">Export Single-File HTML</h2>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded border px-2.5 py-1 text-[13px]"
            style={{ borderColor: 'var(--border)', color: 'var(--ink-secondary)' }}
          >
            Close
          </button>
        </div>

        <div className="flex flex-col gap-4 p-5">
          <div>
            <div
              className="mb-1.5 font-mono-code text-[11px] uppercase tracking-[0.06em]"
              style={{ color: 'var(--ink-muted)' }}
            >
              Export Theme
            </div>
            <div
              className="grid grid-cols-3 gap-1 rounded-md border p-1"
              style={{ borderColor: 'var(--border)', background: 'var(--bg-surface)' }}
            >
              {(
                [
                  { id: 'editorial', label: 'Paper' },
                  { id: 'dark', label: 'Ink Dark' },
                  { id: 'swiss', label: 'Swiss' }
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTheme(opt.id)}
                  className="cursor-pointer rounded py-1.5 text-[12.5px] font-medium transition-colors"
                  style={{
                    background: theme === opt.id ? 'var(--bg-elevated)' : 'transparent',
                    color: theme === opt.id ? 'var(--ink-primary)' : 'var(--ink-secondary)'
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <label className="flex cursor-pointer items-center justify-between text-[13.5px]">
            <span>Redact API keys &amp; Bearer tokens</span>
            <input type="checkbox" checked={redact} onChange={(e) => setRedact(e.target.checked)} />
          </label>

          <label className="flex cursor-pointer items-center justify-between text-[13.5px]">
            <span>Expand System Prompt by default</span>
            <input
              type="checkbox"
              checked={expandSystem}
              onChange={(e) => setExpandSystem(e.target.checked)}
            />
          </label>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => {
                onExport({ theme, expandSystem, redact });
                onClose();
              }}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md px-3.5 text-[13px] font-medium"
              style={{ background: 'var(--ink-primary)', color: 'var(--bg-canvas)' }}
            >
              <Download size={14} />
              <span>Download .html</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface CliModalProps {
  theme: ReadingTheme;
  onClose: () => void;
  onCopy?: (msg: string) => void;
}

export function CliModal({ theme, onClose, onCopy }: CliModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-lg border shadow-2xl"
        style={{ borderColor: 'var(--border-strong)', background: 'var(--bg-elevated)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center justify-between border-b px-5 py-4"
          style={{ borderColor: 'var(--border)' }}
        >
          <h2 className="m-0 font-display text-[18px] font-semibold">Aperture CLI</h2>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded border px-2.5 py-1 text-[13px]"
            style={{ borderColor: 'var(--border)', color: 'var(--ink-secondary)' }}
          >
            Close
          </button>
        </div>

        <div className="p-5">
          <p className="mt-0 mb-3 text-[13.5px] leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
            Convert OpenAI JSON or JSONL logs directly from your terminal using the exact same parser and HTML exporter:
          </p>
          <CodeBlock
            lang="bash"
            onCopy={onCopy}
            code={`# Convert a JSONL file to standalone HTML\naperture session.jsonl -o session.html --theme ${theme} --redact\n\n# Pipe from stdin\ncat trace.json | aperture -o trace.html --title "Debug Trace"`}
          />
        </div>
      </div>
    </div>
  );
}
