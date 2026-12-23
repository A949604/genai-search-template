import { ShieldAlert } from 'lucide-react';
import type { GuardrailBlockInfo } from '../types/research';

interface GuardrailBannerProps {
  block: GuardrailBlockInfo;
  query: string;
}

export function GuardrailBanner({ block, query }: GuardrailBannerProps) {
  const sourceLabel =
    block.source === 'local_heuristic'
      ? 'Validação local anti-prompt injection'
      : 'Filtros de segurança da API Gemini';

  return (
    <section
      role="alert"
      className="animate-step-in rounded-2xl border border-amber-200/90 dark:border-amber-500/25 bg-amber-50/70 dark:bg-amber-500/[0.06] p-5 sm:p-6"
    >
      <div className="flex items-start gap-3.5">
        <div className="shrink-0 w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-500/15 flex items-center justify-center text-amber-700 dark:text-amber-400">
          <ShieldAlert className="w-[18px] h-[18px]" strokeWidth={2} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <h2 className="text-[15px] font-semibold text-amber-950 dark:text-amber-100">
              Solicitação retida pelo Guardrail
            </h2>
            <span className="text-xs text-amber-800/80 dark:text-amber-300/80">
              · {sourceLabel}
              {block.matchedRule ? ` · ${block.matchedRule}` : ''}
            </span>
          </div>

          <p className="mt-2 text-[14.5px] leading-relaxed text-amber-900/90 dark:text-amber-100/85">
            {block.reason}
          </p>

          <p className="mt-3 text-xs text-amber-800/75 dark:text-amber-300/70 leading-relaxed">
            Consulta analisada: <span className="font-medium text-amber-950/85 dark:text-amber-200">“{query}”</span>. O loop de pesquisa foi interrompido imediatamente antes de acionar ferramentas externas.
          </p>
        </div>
      </div>
    </section>
  );
}
