import { Plus, Trash2, ShieldAlert, PanelLeftClose } from 'lucide-react';
import type { ResearchRecord } from '../types/research';

interface SidebarProps {
  records: ResearchRecord[];
  activeId: string | null;
  isOpen: boolean;
  onSelect: (record: ResearchRecord) => void;
  onNewSearch: () => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

function formatShortDate(ts: number): string {
  const date = new Date(ts);
  const now = new Date();
  const isToday =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  if (isToday) {
    return new Intl.DateTimeFormat('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  }

  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short',
  })
    .format(date)
    .replace('.', '');
}

export function Sidebar({
  records,
  activeId,
  isOpen,
  onSelect,
  onNewSearch,
  onDelete,
  onClose,
}: SidebarProps) {
  return (
    <>
      {/* Backdrop mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-zinc-950/35 backdrop-blur-[1px] lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Histórico de pesquisas"
        className={[
          'fixed lg:static inset-y-0 left-0 z-40 flex flex-col shrink-0',
          'bg-[#f8f7fc] dark:bg-[#14141a]',
          'border-r border-zinc-200/80 dark:border-zinc-800/80',
          'transition-[transform,opacity,width] duration-200 ease-out overflow-hidden',
          isOpen
            ? 'w-[272px] translate-x-0 opacity-100'
            : 'w-[272px] -translate-x-full opacity-0 pointer-events-none lg:w-0 lg:border-r-0',
        ].join(' ')}
      >
        <div className="w-[272px] flex flex-col h-full">
          {/* Topo da sidebar */}
          <div className="flex items-center justify-between gap-2 px-4 h-14 border-b border-zinc-200/70 dark:border-zinc-800/70 shrink-0">
            <span className="text-[13px] font-semibold tracking-tight text-zinc-700 dark:text-zinc-200 font-[var(--font-display)]">
              Histórico
            </span>
            <button
              type="button"
              onClick={onClose}
              title="Recolher histórico"
              aria-label="Recolher barra lateral de histórico"
              className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-zinc-200/60 dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-zinc-800/80 transition-colors cursor-pointer"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          </div>

          {/* Botão Nova Pesquisa */}
          <div className="p-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                onNewSearch();
                if (window.innerWidth < 1024) onClose();
              }}
              className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-medium bg-white dark:bg-[#1c1c25] text-zinc-900 dark:text-zinc-100 border border-zinc-200/90 dark:border-zinc-700/70 hover:border-[#b388f7] dark:hover:border-[#b388f7]/70 transition-colors cursor-pointer shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
            >
              <Plus className="w-4 h-4 text-[#7c4ce0] dark:text-[#b388f7]" />
              <span className="whitespace-nowrap">Nova Pesquisa</span>
            </button>
          </div>

          {/* Lista de pesquisas */}
          <div className="flex-1 overflow-y-auto subtle-scroll px-2.5 pb-4">
            {records.length === 0 ? (
              <p className="px-3 py-8 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400 text-center">
                Suas pesquisas e traços de raciocínio salvos aparecerão aqui.
              </p>
            ) : (
              <ul className="space-y-0.5">
                {records.map((item) => {
                  const isActive = item.id === activeId;
                  const isBlocked = Boolean(item.blocked?.isBlocked);
                  const roundCount = item.iterations.length;

                  return (
                    <li key={item.id} className="group relative">
                      <button
                        type="button"
                        onClick={() => {
                          onSelect(item);
                          if (window.innerWidth < 1024) onClose();
                        }}
                        className={[
                          'w-full text-left px-3 py-2.5 pr-9 rounded-lg transition-colors cursor-pointer',
                          isActive
                            ? 'bg-[#efe8fd] dark:bg-[#b388f7]/14 text-zinc-950 dark:text-white'
                            : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200/50 dark:hover:bg-zinc-800/50',
                        ].join(' ')}
                      >
                        <div className="text-[13.5px] font-medium leading-snug truncate">
                          {item.query}
                        </div>
                        <div className="mt-1 flex items-center gap-1.5 text-[11.5px] text-zinc-500 dark:text-zinc-400 tabular-nums">
                          {isBlocked ? (
                            <>
                              <ShieldAlert className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" />
                              <span className="text-amber-700 dark:text-amber-400">Retida</span>
                            </>
                          ) : (
                            <span>
                              {roundCount} {roundCount === 1 ? 'rodada' : 'rodadas'}
                            </span>
                          )}
                          <span aria-hidden="true">·</span>
                          <span>{formatShortDate(item.timestamp)}</span>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDelete(item.id);
                        }}
                        title="Excluir pesquisa"
                        aria-label={`Excluir pesquisa: ${item.query}`}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-zinc-400 hover:text-red-600 hover:bg-red-50 dark:hover:text-red-400 dark:hover:bg-red-950/40 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
