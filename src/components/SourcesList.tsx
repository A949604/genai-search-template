import { ExternalLink, Globe } from 'lucide-react';
import type { SourceItem } from '../types/research';

interface SourcesListProps {
  sources: SourceItem[];
}

export function SourcesList({ sources }: SourcesListProps) {
  if (!sources || sources.length === 0) return null;

  return (
    <section aria-label="Fontes consultadas" className="pt-1">
      <div className="flex items-center gap-2 mb-2.5">
        <h2 className="text-[13px] font-semibold text-zinc-700 dark:text-zinc-300 tracking-tight">
          Fontes Consultadas
        </h2>
        <span className="text-[12px] text-zinc-400 dark:text-zinc-500 tabular-nums">
          · {sources.length} {sources.length === 1 ? 'link' : 'links'}
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        {sources.map((src) => {
          const displayTitle =
            src.title && src.title.toLowerCase() !== src.domain.toLowerCase()
              ? src.title
              : null;

          return (
            <a
              key={src.url}
              href={src.url}
              target="_blank"
              rel="noopener noreferrer"
              title={`${src.title} (${src.domain})`}
              className="group inline-flex items-center gap-2 max-w-full sm:max-w-[360px] px-3 py-1.5 rounded-full border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#15151c] hover:border-[#b388f7] dark:hover:border-[#b388f7]/70 hover:bg-[#f8f5fe] dark:hover:bg-[#b388f7]/[0.06] transition-all duration-150"
            >
              <Globe className="w-3.5 h-3.5 text-zinc-400 group-hover:text-[#6d3fd1] dark:group-hover:text-[#b388f7] shrink-0 transition-colors" />
              <span className="text-[12px] font-medium text-zinc-800 dark:text-zinc-200 truncate">
                {src.domain}
              </span>
              {displayTitle && (
                <>
                  <span className="text-zinc-300 dark:text-zinc-700 shrink-0" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-[12px] text-zinc-500 dark:text-zinc-400 truncate">
                    {displayTitle}
                  </span>
                </>
              )}
              <ExternalLink className="w-3 h-3 text-zinc-400 group-hover:text-[#6d3fd1] dark:group-hover:text-[#b388f7] shrink-0 transition-colors" />
            </a>
          );
        })}
      </div>
    </section>
  );
}
