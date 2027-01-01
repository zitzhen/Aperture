import { useMemo, useState } from 'react';
import { highlightCode } from '@aperture/core';

interface CodeBlockProps {
  code: string;
  lang?: string;
  onCopy?: (msg: string) => void;
}

export function CodeBlock({ code, lang = 'text', onCopy }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const html = useMemo(() => highlightCode(code, lang), [code, lang]);

  const handleCopy = () => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopied(true);
    onCopy?.('Code copied');
    setTimeout(() => setCopied(false), 1400);
  };

  return (
    <div
      className="my-4 overflow-hidden rounded-md border"
      style={{ borderColor: 'var(--border)', background: 'var(--bg-code)' }}
    >
      <div
        className="flex items-center justify-between border-b px-3 py-1.5 font-mono-code text-[11px]"
        style={{
          borderColor: 'var(--border)',
          background: 'var(--bg-surface)',
          color: 'var(--ink-muted)'
        }}
      >
        <span>{lang.toUpperCase()}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="cursor-pointer rounded border px-2 py-0.5 text-[11px] transition-colors hover:opacity-80"
          style={{ borderColor: 'var(--border)', color: 'var(--ink-secondary)' }}
        >
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="m-0 overflow-x-auto px-4 py-3.5 font-mono-code text-[13px] leading-[1.6]">
        <code className="hljs" dangerouslySetInnerHTML={{ __html: html }} />
      </pre>
    </div>
  );
}
