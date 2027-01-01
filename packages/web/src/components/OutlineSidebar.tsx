import type { ConversationDocument, ConversationTurn } from '@aperture/core';

export type RoleFilter = 'all' | 'user' | 'assistant' | 'tools';

interface OutlineSidebarProps {
  doc: ConversationDocument;
  visibleTurns: ConversationTurn[];
  roleFilter: RoleFilter;
  activeTurnId: string | null;
  onFilterChange: (filter: RoleFilter) => void;
  onJumpToTurn: (turnId: string) => void;
}

export function OutlineSidebar({
  doc,
  visibleTurns,
  roleFilter,
  activeTurnId,
  onFilterChange,
  onJumpToTurn
}: OutlineSidebarProps) {
  const filters: Array<{ id: RoleFilter; label: string; count: number }> = [
    { id: 'all', label: 'All', count: doc.stats.turns },
    { id: 'user', label: 'User', count: doc.stats.userTurns },
    { id: 'assistant', label: 'Assistant', count: doc.stats.assistantTurns },
    { id: 'tools', label: 'Tools', count: doc.stats.toolCalls }
  ];

  return (
    <aside
      className="hidden w-64 shrink-0 flex-col border-r md:flex"
      style={{ borderColor: 'var(--border)', background: 'var(--bg-canvas)' }}
    >
      <div className="border-b px-4 py-3.5" style={{ borderColor: 'var(--border)' }}>
        <div
          className="font-mono-code text-[11px] font-medium uppercase tracking-[0.06em]"
          style={{ color: 'var(--ink-muted)' }}
        >
          Filter View
        </div>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {filters.map((f) => {
            const active = roleFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => onFilterChange(f.id)}
                className="inline-flex h-[26px] cursor-pointer items-center gap-1.5 rounded-full border px-2.5 text-[12px] transition-colors"
                style={{
                  borderColor: active ? 'var(--ink-primary)' : 'var(--border)',
                  background: active ? 'var(--ink-primary)' : 'transparent',
                  color: active ? 'var(--bg-canvas)' : 'var(--ink-secondary)'
                }}
              >
                <span>{f.label}</span>
                <span className="font-mono-code text-[10.5px] opacity-70">{f.count}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="px-4 pt-3.5 pb-2">
        <div
          className="font-mono-code text-[11px] font-medium uppercase tracking-[0.06em]"
          style={{ color: 'var(--ink-muted)' }}
        >
          Conversation Outline
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 pb-6" aria-label="Conversation outline">
        {visibleTurns.map((t) => {
          const isCurrent = activeTurnId === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onJumpToTurn(t.id)}
              className="flex w-full cursor-pointer items-baseline gap-2 rounded px-2.5 py-1.5 text-left text-[13px] transition-colors"
              style={{
                background: isCurrent ? 'var(--accent-soft)' : 'transparent',
                color: isCurrent ? 'var(--accent)' : 'var(--ink-secondary)'
              }}
            >
              <span className="w-5 shrink-0 font-mono-code text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                {String(t.index).padStart(2, '0')}
              </span>
              <span className="truncate">
                {t.role === 'user' ? 'User · ' : ''}
                {t.outlineLabel}
              </span>
            </button>
          );
        })}
        {visibleTurns.length === 0 && (
          <div className="px-2.5 py-3 text-[13px]" style={{ color: 'var(--ink-muted)' }}>
            No matching turns.
          </div>
        )}
      </nav>

      <div
        className="grid grid-cols-2 gap-2 border-t px-4 py-3 font-mono-code text-[11px]"
        style={{ borderColor: 'var(--border)', color: 'var(--ink-muted)' }}
      >
        <div>
          TURNS
          <span className="mt-0.5 block text-[13px] font-semibold" style={{ color: 'var(--ink-primary)' }}>
            {doc.stats.turns}
          </span>
        </div>
        <div>
          TOOL CALLS
          <span className="mt-0.5 block text-[13px] font-semibold" style={{ color: 'var(--ink-primary)' }}>
            {doc.stats.toolCalls}
          </span>
        </div>
        <div>
          EST. TOKENS
          <span className="mt-0.5 block text-[13px] font-semibold" style={{ color: 'var(--ink-primary)' }}>
            {doc.stats.estTokens.toLocaleString()}
          </span>
        </div>
        <div>
          FORMAT
          <span className="mt-0.5 block truncate text-[12px] font-semibold" style={{ color: 'var(--ink-primary)' }}>
            OpenAI
          </span>
        </div>
      </div>
    </aside>
  );
}
