import { useState, useEffect } from 'react';
import { ChevronDown, Search, Loader2, ExternalLink } from 'lucide-react';
import type { ActivePhase, ResearchIteration } from '../types/research';
import {
  cleanCotSteps,
  cleanObservationText,
} from '../utils/textCleanup';

interface ExecutionTraceProps {
  iterations: ResearchIteration[];
  activePhase: ActivePhase;
  activeRound: number;
  activeQuery?: string;
  stopReason?: string;
  statusNote?: string | null;
}

function getStopReasonLabel(stopReason?: string): string | null {
  switch (stopReason) {
    case 'duplicate_query':
      return 'Busca repetida evitada — seguindo para síntese';
    case 'no_search_needed':
      return 'Evidências suficientes reunidas';
    case 'max_iterations':
      return 'Limite de 3 rodadas atingido';
    case 'synthesis_failed':
      return 'Evidências preservadas — síntese pendente';
    case 'error':
      return 'Execução pausada — evidências preservadas';
    default:
      return null;
  }
}

export function ExecutionTrace({
  iterations,
  activePhase,
  activeRound,
  activeQuery,
  stopReason,
  statusNote,
}: ExecutionTraceProps) {
  const [expandedRounds, setExpandedRounds] = useState<Set<number>>(new Set());

  // Mantém a rodada em execução expandida automaticamente durante a pesquisa
  useEffect(() => {
    if (
      activePhase === 'thought' ||
      activePhase === 'search' ||
      activePhase === 'synthesize'
    ) {
      setExpandedRounds((prev) => {
        const next = new Set(prev);
        if (activeRound > 0) next.add(activeRound);
        return next;
      });
    }
  }, [activePhase, activeRound]);

  // Ao abrir um registro do histórico (ou concluir), recolhe por padrão para limpeza visual
  useEffect(() => {
    if (activePhase === 'idle' || activePhase === 'done') {
      setExpandedRounds(new Set());
    }
  }, [activePhase]);

  const toggleRound = (round: number) => {
    setExpandedRounds((prev) => {
      const next = new Set(prev);
      if (next.has(round)) {
        next.delete(round);
      } else {
        next.add(round);
      }
      return next;
    });
  };

  const isRunning =
    activePhase === 'thought' ||
    activePhase === 'search' ||
    activePhase === 'synthesize';

  const stopLabel = getStopReasonLabel(stopReason);

  if (iterations.length === 0 && !isRunning) {
    return null;
  }

  return (
    <section aria-label="Traço de execução ReAct e Chain-of-Thought" className="w-full">
      <div className="flex items-center justify-between gap-3 mb-3">
        <h2 className="text-[13px] font-semibold text-zinc-700 dark:text-zinc-300 tracking-tight">
          Traço de Execução
        </h2>
        <div className="text-[12px] text-zinc-500 dark:text-zinc-400 tabular-nums">
          {isRunning ? (
            <span className="inline-flex items-center gap-1.5">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#7c4ce0] dark:text-[#b388f7]" />
              {statusNote ? (
                statusNote
              ) : (
                <>
                  {activePhase === 'thought' && `Raciocinando · rodada ${activeRound} de 3`}
                  {activePhase === 'search' && `Pesquisando · rodada ${activeRound} de 3`}
                  {activePhase === 'synthesize' && 'Sintetizando resposta final'}
                </>
              )}
            </span>
          ) : (
            <span>
              {iterations.length} {iterations.length === 1 ? 'rodada' : 'rodadas'}
              {stopLabel ? ` · ${stopLabel}` : ''}
            </span>
          )}
        </div>
      </div>

      {/* Linha do tempo compacta com acordeões */}
      <div className="relative pl-5 space-y-2">
        {/* Eixo vertical sutil */}
        <div
          aria-hidden="true"
          className="absolute left-[7px] top-4 bottom-4 w-px bg-zinc-200 dark:bg-zinc-800"
        />

        {iterations.map((iteration) => {
          const isOpen = expandedRounds.has(iteration.round);
          const hasSearch =
            iteration.needs_search &&
            iteration.search_query &&
            !iteration.skipped_reason;

          return (
            <div key={iteration.round} className="relative animate-step-in">
              {/* Nó da timeline */}
              <span
                aria-hidden="true"
                className={[
                  'absolute -left-5 top-[18px] w-[15px] h-[15px] rounded-full border-2 transition-colors',
                  'bg-white dark:bg-[#0f0f13]',
                  isOpen
                    ? 'border-[#b388f7]'
                    : 'border-zinc-300 dark:border-zinc-700',
                ].join(' ')}
              />

              <div className="rounded-xl border border-zinc-200/85 dark:border-zinc-800/85 bg-white dark:bg-[#15151c] overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggleRound(iteration.round)}
                  aria-expanded={isOpen}
                  className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-zinc-50/90 dark:hover:bg-zinc-800/35 transition-colors cursor-pointer"
                >
                  <div className="min-w-0 flex items-center gap-2.5">
                    <span className="text-[13px] font-semibold text-zinc-900 dark:text-zinc-100 whitespace-nowrap shrink-0 tabular-nums">
                      Rodada {iteration.round}
                    </span>
                    <span className="text-zinc-300 dark:text-zinc-700" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-[12.5px] text-zinc-500 dark:text-zinc-400 truncate">
                      {iteration.skipped_reason === 'duplicate_query'
                        ? `Query repetida evitada: "${iteration.search_query}"`
                        : hasSearch
                          ? iteration.search_query
                          : 'Raciocínio concluído sem nova busca'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    {hasSearch && iteration.sources.length > 0 && (
                      <span className="hidden sm:inline text-[11.5px] text-zinc-400 dark:text-zinc-500 tabular-nums whitespace-nowrap">
                        {iteration.sources.length}{' '}
                        {iteration.sources.length === 1 ? 'fonte' : 'fontes'}
                      </span>
                    )}
                    <ChevronDown
                      className={[
                        'w-4 h-4 text-zinc-400 transition-transform duration-200',
                        isOpen ? 'rotate-180 text-zinc-700 dark:text-zinc-200' : '',
                      ].join(' ')}
                    />
                  </div>
                </button>

                <div className="accordion-grid" data-open={isOpen}>
                  <div className="accordion-inner">
                    <div className="px-4 pb-4 pt-1 space-y-4 border-t border-zinc-100 dark:border-zinc-800/70">
                      {/* Thought (CoT) */}
                      {(() => {
                        const visibleSteps = cleanCotSteps(iteration.cot_steps);
                        if (visibleSteps.length === 0) return null;
                        return (
                          <div className="pt-2.5">
                            <div className="text-[12px] font-semibold text-[#6436c9] dark:text-[#c7a6fa] mb-2">
                              Thought · Raciocínio
                            </div>
                            <ol className="space-y-1.5 text-[13.5px] leading-relaxed text-zinc-700 dark:text-zinc-300 tabular-nums">
                              {visibleSteps.map((step, idx) => (
                                <li key={idx} className="flex gap-2.5">
                                  <span className="font-[var(--font-mono)] text-[11.5px] text-zinc-400 dark:text-zinc-500 pt-0.5 shrink-0 w-4 text-right">
                                    {idx + 1}.
                                  </span>
                                  <span>{step}</span>
                                </li>
                              ))}
                            </ol>
                          </div>
                        );
                      })()}

                      {/* Action */}
                      {(hasSearch || iteration.skipped_reason === 'duplicate_query') && (
                        <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800/60">
                          <div className="text-[12px] font-semibold text-zinc-600 dark:text-zinc-300 mb-1.5">
                            Action · Google Search
                          </div>
                          <div className="flex items-center gap-2 text-[12.5px] font-[var(--font-mono)] text-zinc-800 dark:text-zinc-200 bg-zinc-50 dark:bg-zinc-900/70 px-3 py-2 rounded-lg border border-zinc-200/70 dark:border-zinc-800/80">
                            <Search className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                            <span className="break-all">{iteration.search_query}</span>
                          </div>
                          {iteration.skipped_reason === 'duplicate_query' && (
                            <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                              Esta consulta já havia sido executada em uma rodada anterior; o loop avançou diretamente para a síntese final.
                            </p>
                          )}
                        </div>
                      )}

                      {/* Observation */}
                      {hasSearch && (
                        <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800/60">
                          <div className="text-[12px] font-semibold text-zinc-600 dark:text-zinc-300 mb-1.5">
                            Observation · Evidências coletadas
                          </div>
                          {iteration.observation_text ? (
                            <div className="space-y-1.5 text-[13.5px] leading-relaxed text-zinc-600 dark:text-zinc-300 whitespace-pre-line">
                              {cleanObservationText(iteration.observation_text)}
                            </div>
                          ) : activePhase === 'error' ? (
                            <p className="text-[13px] text-red-700 dark:text-red-300 py-1">
                              Etapa interrompida devido ao erro exibido acima.
                            </p>
                          ) : (
                            <div className="flex items-center gap-2 text-[13px] text-zinc-500 dark:text-zinc-400 py-1">
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#b388f7]" />
                              {statusNote || 'Consultando Google Search...'}
                            </div>
                          )}

                          {iteration.sources.length > 0 && (
                            <div className="mt-3 flex flex-wrap gap-1.5">
                              {iteration.sources.map((src) => (
                                <a
                                  key={src.url}
                                  href={src.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11.5px] border border-zinc-200/80 dark:border-zinc-700/70 text-zinc-600 dark:text-zinc-300 hover:border-[#b388f7] hover:text-zinc-950 dark:hover:text-white transition-colors"
                                >
                                  <span className="truncate max-w-[180px]">{src.domain}</span>
                                  <ExternalLink className="w-2.5 h-2.5 opacity-60 shrink-0" />
                                </a>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {/* Indicador de rodada em andamento quando ainda não há item Thought renderizado */}
        {activePhase === 'thought' &&
          !iterations.some((it) => it.round === activeRound) && (
            <div className="relative animate-step-in">
              <span
                aria-hidden="true"
                className="absolute -left-5 top-[18px] w-[15px] h-[15px] rounded-full border-2 border-[#b388f7] bg-white dark:bg-[#0f0f13]"
              />
              <div className="rounded-xl border border-zinc-200/85 dark:border-zinc-800/85 bg-white dark:bg-[#15151c] px-4 py-3.5 flex items-center gap-2.5 text-[13.5px] text-zinc-600 dark:text-zinc-300">
                <Loader2 className="w-4 h-4 animate-spin text-[#7c4ce0] dark:text-[#b388f7] shrink-0" />
                <span>
                  {statusNote ||
                    `Rodada ${activeRound} · Estruturando passos lógicos (Chain-of-Thought)...`}
                </span>
              </div>
            </div>
          )}

        {/* Indicador da etapa de síntese */}
        {activePhase === 'synthesize' && (
          <div className="relative animate-step-in">
            <span
              aria-hidden="true"
              className="absolute -left-5 top-[18px] w-[15px] h-[15px] rounded-full border-2 border-[#b388f7] bg-[#b388f7]/25"
            />
            <div className="rounded-xl border border-zinc-200/85 dark:border-zinc-800/85 bg-white dark:bg-[#15151c] px-4 py-3.5 flex items-center gap-2.5 text-[13.5px] text-zinc-600 dark:text-zinc-300">
              <Loader2 className="w-4 h-4 animate-spin text-[#7c4ce0] dark:text-[#b388f7] shrink-0" />
              <span>
                {statusNote ||
                  (activeQuery
                    ? 'Cruzando evidências para gerar a síntese conclusiva e resposta final...'
                    : 'Gerando resposta final...')}
              </span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
