import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cleanCotSteps } from '../utils/textCleanup';

interface FinalCotAccordionProps {
  steps: string[];
}

export function FinalCotAccordion({ steps }: FinalCotAccordionProps) {
  const [isOpen, setIsOpen] = useState(false);
  const cleanedSteps = cleanCotSteps(steps);

  if (cleanedSteps.length === 0) return null;

  return (
    <section
      aria-label="Síntese Lógica final"
      className="rounded-xl border border-zinc-200/85 dark:border-zinc-800/85 bg-[#faf9fd] dark:bg-[#14141c] overflow-hidden"
    >
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-zinc-100/60 dark:hover:bg-zinc-800/35 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[13px] font-semibold text-zinc-800 dark:text-zinc-200">
            Síntese Lógica (Chain-of-Thought Final)
          </span>
          <span className="text-[12px] text-zinc-500 dark:text-zinc-400 tabular-nums shrink-0">
            · {cleanedSteps.length} {cleanedSteps.length === 1 ? 'passo' : 'passos'}
          </span>
        </div>

        <ChevronDown
          className={[
            'w-4 h-4 text-zinc-400 shrink-0 transition-transform duration-200',
            isOpen ? 'rotate-180 text-zinc-700 dark:text-zinc-200' : '',
          ].join(' ')}
        />
      </button>

      <div className="accordion-grid" data-open={isOpen}>
        <div className="accordion-inner">
          <div className="px-4 pb-4 pt-2 border-t border-zinc-200/60 dark:border-zinc-800/70">
            <ol className="space-y-2 text-[13.5px] leading-relaxed text-zinc-700 dark:text-zinc-300 tabular-nums">
              {cleanedSteps.map((step, index) => (
                <li key={index} className="flex gap-2.5">
                  <span className="font-[var(--font-mono)] text-[11.5px] text-[#6436c9] dark:text-[#b388f7] pt-0.5 shrink-0 w-4 text-right font-medium">
                    {index + 1}.
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
