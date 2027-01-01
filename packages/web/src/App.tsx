import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Aperture as ApertureIcon,
  Download,
  PanelLeft,
  Search,
  SlidersHorizontal,
  Terminal,
  Upload,
  X
} from 'lucide-react';
import {
  exportToHtml,
  parseConversation,
  type ConversationDocument,
  type ReadingTheme
} from '@aperture/core';
import { BUILTIN_SAMPLES } from './data/samples';
import { CliModal, ExportModal, ImportModal } from './components/Modals';
import { OutlineSidebar, type RoleFilter } from './components/OutlineSidebar';
import { SystemDossier } from './components/SystemDossier';
import { TurnItem } from './components/TurnItem';

type Density = 'spacious' | 'comfortable' | 'compact';

interface ReaderPrefs {
  theme: ReadingTheme;
  measure: number;
  density: Density;
  showMeta: boolean;
  expandSystem: boolean;
}

const DEFAULT_PREFS: ReaderPrefs = {
  theme: 'editorial',
  measure: 740,
  density: 'comfortable',
  showMeta: true,
  expandSystem: false
};

const STORAGE_KEY = 'aperture_reader_prefs_v1';

export function App() {
  const [prefs, setPrefs] = useState<ReaderPrefs>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? { ...DEFAULT_PREFS, ...JSON.parse(saved) } : DEFAULT_PREFS;
    } catch {
      return DEFAULT_PREFS;
    }
  });

  const [doc, setDoc] = useState<ConversationDocument>(() =>
    parseConversation(BUILTIN_SAMPLES[0]!.raw, { fileName: BUILTIN_SAMPLES[0]!.fileName })
  );
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTurnId, setActiveTurnId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [cliOpen, setCliOpen] = useState(false);
  const [parseError, setParseError] = useState('');
  const [toast, setToast] = useState('');

  const readerRef = useRef<HTMLElement | null>(null);
  const turnRefs = useRef<Record<string, HTMLElement | null>>({});
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const updatePref = useCallback(<K extends keyof ReaderPrefs>(key: K, value: ReaderPrefs[K]) => {
    setPrefs((prev) => {
      const next = { ...prev, [key]: value };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? '' : cur)), 2000);
  }, []);

  const loadRaw = useCallback(
    (raw: string, fileName: string) => {
      try {
        const parsed = parseConversation(raw, { fileName });
        setDoc(parsed);
        setParseError('');
        setImportOpen(false);
        setRoleFilter('all');
        setSearchQuery('');
        if (readerRef.current) readerRef.current.scrollTop = 0;
        showToast(`Loaded ${parsed.stats.turns} turns`);
      } catch (err) {
        setParseError(err instanceof Error ? err.message : 'Failed to parse JSON / JSONL');
      }
    },
    [showToast]
  );

  const handleFile = useCallback(
    (file: File | undefined) => {
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (e) => loadRaw(String(e.target?.result ?? ''), file.name);
      reader.readAsText(file);
    },
    [loadRaw]
  );

  // Global drag & drop
  useEffect(() => {
    let depth = 0;
    const onDragEnter = (e: DragEvent) => {
      e.preventDefault();
      depth++;
      setIsDragging(true);
    };
    const onDragOver = (e: DragEvent) => e.preventDefault();
    const onDragLeave = (e: DragEvent) => {
      e.preventDefault();
      depth--;
      if (depth <= 0) setIsDragging(false);
    };
    const onDrop = (e: DragEvent) => {
      e.preventDefault();
      depth = 0;
      setIsDragging(false);
      handleFile(e.dataTransfer?.files?.[0]);
    };
    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
    };
  }, [handleFile]);

  const visibleTurns = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return doc.turns.filter((turn) => {
      if (roleFilter === 'user' && turn.role !== 'user') return false;
      if (roleFilter === 'assistant' && turn.role !== 'assistant') return false;
      if (roleFilter === 'tools' && turn.toolCalls.length === 0 && turn.role !== 'tool') return false;
      if (!q) return true;
      const hay = [
        turn.content,
        turn.reasoning ?? '',
        ...turn.toolCalls.map((c) => `${c.name} ${c.formattedArguments} ${c.result?.formatted ?? ''}`)
      ]
        .join('\n')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [doc.turns, roleFilter, searchQuery]);

  const jumpToTurn = (turnId: string) => {
    setActiveTurnId(turnId);
    const container = readerRef.current;
    const el = turnRefs.current[turnId];
    if (!container || !el) return;
    const top = el.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop - 24;
    container.scrollTo({ top, behavior: 'smooth' });
  };

  const handleExport = (opts: { theme: ReadingTheme; expandSystem: boolean; redact: boolean }) => {
    const html = exportToHtml(doc, opts);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const slug = doc.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'aperture-log';
    a.download = `${slug}.html`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported standalone HTML');
  };

  return (
    <div
      className="flex h-screen flex-col overflow-hidden transition-colors duration-150"
      data-theme={prefs.theme}
      data-density={prefs.density}
      style={{ background: 'var(--bg-canvas)', color: 'var(--ink-primary)' }}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,.jsonl,.txt"
        className="hidden"
        onChange={(e) => {
          handleFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {/* Top Bar */}
      <header
        className="z-20 flex h-[52px] shrink-0 items-center justify-between gap-4 border-b px-5"
        style={{ borderColor: 'var(--border)', background: 'var(--bg-canvas)' }}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            title="Toggle outline sidebar"
            onClick={() => setSidebarOpen((v) => !v)}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border transition-colors"
            style={{
              borderColor: sidebarOpen ? 'var(--accent)' : 'var(--border)',
              background: sidebarOpen ? 'var(--accent-soft)' : 'transparent',
              color: sidebarOpen ? 'var(--accent)' : 'var(--ink-primary)'
            }}
          >
            <PanelLeft size={15} />
          </button>

          <span className="flex select-none items-center gap-2 font-display text-[18px] font-semibold tracking-[-0.02em]">
            <ApertureIcon size={18} style={{ color: 'var(--accent)' }} />
            Aperture
          </span>

          <span className="hidden h-4 w-px sm:inline-block" style={{ background: 'var(--border-strong)' }} />
          <span
            className="hidden max-w-[200px] truncate font-mono-code text-[12px] sm:inline-block"
            style={{ color: 'var(--ink-secondary)' }}
          >
            {doc.model}
          </span>
        </div>

        <div className="relative flex max-w-md flex-1 items-center">
          <Search size={14} className="pointer-events-none absolute left-2.5" style={{ color: 'var(--ink-muted)' }} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search prompts, code, tool outputs..."
            className="h-8 w-full rounded-md border pr-7 pl-8 text-[13px] outline-none transition-colors"
            style={{
              borderColor: 'var(--border)',
              background: 'var(--bg-surface)',
              color: 'var(--ink-primary)'
            }}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2 cursor-pointer p-0.5"
              style={{ color: 'var(--ink-muted)' }}
            >
              <X size={13} />
            </button>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setParseError('');
              setImportOpen(true);
            }}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border px-2.5 text-[13px] font-medium"
            style={{ borderColor: 'var(--border)', color: 'var(--ink-primary)' }}
          >
            <Upload size={14} />
            <span className="hidden sm:inline">Open JSON</span>
          </button>

          <button
            type="button"
            onClick={() => setCliOpen(true)}
            className="hidden h-8 cursor-pointer items-center gap-1.5 rounded-md border px-2.5 text-[13px] font-medium lg:inline-flex"
            style={{ borderColor: 'var(--border)', color: 'var(--ink-primary)' }}
          >
            <Terminal size={14} />
            <span>CLI</span>
          </button>

          <button
            type="button"
            title="Reading preferences"
            onClick={() => setSettingsOpen((v) => !v)}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border"
            style={{
              borderColor: settingsOpen ? 'var(--accent)' : 'var(--border)',
              background: settingsOpen ? 'var(--accent-soft)' : 'transparent',
              color: settingsOpen ? 'var(--accent)' : 'var(--ink-primary)'
            }}
          >
            <SlidersHorizontal size={14} />
          </button>

          <button
            type="button"
            onClick={() => setExportOpen(true)}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md px-3 text-[13px] font-medium"
            style={{ background: 'var(--ink-primary)', color: 'var(--bg-canvas)' }}
          >
            <Download size={14} />
            <span className="hidden sm:inline">Export HTML</span>
          </button>
        </div>
      </header>

      {/* Reading Preferences Popover */}
      {settingsOpen && (
        <aside
          className="fixed top-[60px] right-5 z-40 flex w-72 flex-col gap-3.5 rounded-lg border p-4 shadow-xl"
          style={{ borderColor: 'var(--border-strong)', background: 'var(--bg-elevated)' }}
        >
          <div className="flex items-center justify-between">
            <span
              className="font-mono-code text-[11px] font-medium uppercase tracking-[0.06em]"
              style={{ color: 'var(--ink-muted)' }}
            >
              Reading Preferences
            </span>
            <button
              type="button"
              onClick={() => setSettingsOpen(false)}
              className="cursor-pointer font-mono-code text-[11px]"
              style={{ color: 'var(--ink-muted)' }}
            >
              Close
            </button>
          </div>

          <div>
            <div className="mb-1.5 font-mono-code text-[11px] uppercase" style={{ color: 'var(--ink-muted)' }}>
              Theme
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
                  onClick={() => updatePref('theme', opt.id)}
                  className="cursor-pointer rounded py-1 text-[12px] font-medium"
                  style={{
                    background: prefs.theme === opt.id ? 'var(--bg-elevated)' : 'transparent',
                    color: prefs.theme === opt.id ? 'var(--ink-primary)' : 'var(--ink-secondary)'
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1.5 font-mono-code text-[11px] uppercase" style={{ color: 'var(--ink-muted)' }}>
              Reading Width
            </div>
            <div
              className="grid grid-cols-3 gap-1 rounded-md border p-1"
              style={{ borderColor: 'var(--border)', background: 'var(--bg-surface)' }}
            >
              {[680, 740, 880].map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => updatePref('measure', w)}
                  className="cursor-pointer rounded py-1 text-[12px] font-medium"
                  style={{
                    background: prefs.measure === w ? 'var(--bg-elevated)' : 'transparent',
                    color: prefs.measure === w ? 'var(--ink-primary)' : 'var(--ink-secondary)'
                  }}
                >
                  {w}px
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1.5 font-mono-code text-[11px] uppercase" style={{ color: 'var(--ink-muted)' }}>
              Density
            </div>
            <div
              className="grid grid-cols-3 gap-1 rounded-md border p-1"
              style={{ borderColor: 'var(--border)', background: 'var(--bg-surface)' }}
            >
              {(
                [
                  { id: 'spacious', label: 'Spacious' },
                  { id: 'comfortable', label: 'Balanced' },
                  { id: 'compact', label: 'Compact' }
                ] as const
              ).map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => updatePref('density', d.id)}
                  className="cursor-pointer rounded py-1 text-[12px] font-medium"
                  style={{
                    background: prefs.density === d.id ? 'var(--bg-elevated)' : 'transparent',
                    color: prefs.density === d.id ? 'var(--ink-primary)' : 'var(--ink-secondary)'
                  }}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <label className="flex cursor-pointer items-center justify-between text-[13px]">
            <span style={{ color: 'var(--ink-secondary)' }}>Show turn timestamps</span>
            <input
              type="checkbox"
              checked={prefs.showMeta}
              onChange={(e) => updatePref('showMeta', e.target.checked)}
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between text-[13px]">
            <span style={{ color: 'var(--ink-secondary)' }}>Expand system prompt</span>
            <input
              type="checkbox"
              checked={prefs.expandSystem}
              onChange={(e) => updatePref('expandSystem', e.target.checked)}
            />
          </label>
        </aside>
      )}

      {/* Main Body */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {sidebarOpen && (
          <OutlineSidebar
            doc={doc}
            visibleTurns={visibleTurns}
            roleFilter={roleFilter}
            activeTurnId={activeTurnId}
            onFilterChange={setRoleFilter}
            onJumpToTurn={jumpToTurn}
          />
        )}

        <main ref={readerRef} className="min-w-0 flex-1 overflow-y-auto scroll-smooth">
          <div className="mx-auto px-7 pt-10 pb-28" style={{ maxWidth: `${prefs.measure}px` }}>
            {/* Parse Warnings Banner */}
            {doc.warnings.length > 0 && (
              <div
                className="mb-6 rounded-md border px-4 py-3 font-mono-code text-[12px]"
                style={{
                  borderColor: 'var(--status-err)',
                  background: 'var(--status-err-bg)',
                  color: 'var(--status-err)'
                }}
              >
                Parsed with {doc.warnings.length} warning(s): {doc.warnings[0]?.message}
              </div>
            )}

            {/* Document Header */}
            <header className="mb-7 border-b pb-6" style={{ borderColor: 'var(--border)' }}>
              <div
                className="mb-2.5 flex flex-wrap items-center gap-2.5 font-mono-code text-[11.5px]"
                style={{ color: 'var(--ink-muted)' }}
              >
                <span
                  className="rounded border px-2 py-0.5 font-medium"
                  style={{
                    borderColor: 'var(--border-strong)',
                    background: 'var(--bg-surface)',
                    color: 'var(--ink-primary)'
                  }}
                >
                  {doc.model}
                </span>
                {doc.created && <span>{doc.created}</span>}
                <span>·</span>
                <span>{doc.stats.turns} turns</span>
                {doc.stats.toolCalls > 0 && (
                  <>
                    <span>·</span>
                    <span>{doc.stats.toolCalls} tool calls</span>
                  </>
                )}
                {doc.usage?.totalTokens && (
                  <>
                    <span>·</span>
                    <span>{doc.usage.totalTokens.toLocaleString()} tokens</span>
                  </>
                )}
              </div>
              <h1 className="m-0 font-display text-[28px] font-semibold leading-tight tracking-[-0.02em]">
                {doc.title}
              </h1>
            </header>

            {/* System Prompt Dossiers */}
            {doc.systemPrompts.map((sp) => (
              <SystemDossier
                key={sp.id}
                prompt={sp}
                defaultOpen={prefs.expandSystem}
                query={searchQuery}
                onCopy={showToast}
              />
            ))}

            {/* Conversation Stream */}
            <div className="flex flex-col" style={{ gap: 'var(--turn-gap)' }}>
              {visibleTurns.map((turn) => (
                <TurnItem
                  key={turn.id}
                  turn={turn}
                  showMeta={prefs.showMeta}
                  query={searchQuery}
                  expandTools={roleFilter === 'tools'}
                  onCopy={showToast}
                  setRef={(el) => {
                    turnRefs.current[turn.id] = el;
                  }}
                />
              ))}
            </div>
          </div>
        </main>
      </div>

      {/* Drag Overlay */}
      {isDragging && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-8 backdrop-blur-xs"
          style={{ background: 'color-mix(in oklch, var(--bg-canvas) 88%, transparent)' }}
        >
          <div
            className="w-full max-w-lg rounded-lg border border-dashed px-8 py-12 text-center"
            style={{ borderColor: 'var(--accent)', background: 'var(--bg-elevated)' }}
          >
            <div
              className="mb-2 font-mono-code text-[11px] uppercase tracking-[0.06em]"
              style={{ color: 'var(--accent)' }}
            >
              Drop to inspect locally
            </div>
            <h2 className="m-0 mb-2 font-display text-[22px] font-semibold">
              Release OpenAI JSON or JSONL file
            </h2>
            <p className="m-0 text-[14px]" style={{ color: 'var(--ink-secondary)' }}>
              Parsed entirely in your browser — nothing leaves your machine.
            </p>
          </div>
        </div>
      )}

      {importOpen && (
        <ImportModal
          onClose={() => setImportOpen(false)}
          onPickFile={() => fileInputRef.current?.click()}
          onLoadRaw={loadRaw}
          parseError={parseError}
        />
      )}

      {exportOpen && (
        <ExportModal
          defaultTheme={prefs.theme}
          defaultExpandSystem={prefs.expandSystem}
          onClose={() => setExportOpen(false)}
          onExport={handleExport}
        />
      )}

      {cliOpen && <CliModal theme={prefs.theme} onClose={() => setCliOpen(false)} onCopy={showToast} />}

      {toast && (
        <div
          className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full px-3.5 py-2 font-mono-code text-[12px] shadow-lg"
          style={{ background: 'var(--ink-primary)', color: 'var(--bg-canvas)' }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}
