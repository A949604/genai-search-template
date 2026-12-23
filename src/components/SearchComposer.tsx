import { useState, useRef, useEffect, type FormEvent, type KeyboardEvent } from 'react';
import { ShieldCheck, ArrowUp, Square } from 'lucide-react';

interface SearchComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (query: string) => void;
  onCancel?: () => void;
  isLoading: boolean;
  variant: 'hero' | 'compact';
  suggestions?: string[];
}

export function SearchComposer({
  value,
  onChange,
  onSubmit,
  onCancel,
  isLoading,
  variant,
  suggestions = [],
}: SearchComposerProps) {
  const [showTooltip, setShowTooltip] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const maxHeight = variant === 'hero' ? 160 : 120;
    el.style.height = `${Math.min(el.scrollHeight, maxHeight)}px`;
  }, [value, variant]);

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isLoading || !value.trim()) return;
    onSubmit(value.trim());
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!isLoading && value.trim()) {
        onSubmit(value.trim());
      }
    }
  };

  return (
    <div className="w-full">
      <form
        onSubmit={handleFormSubmit}
        className={[
          'relative flex items-end gap-2 w-full rounded-2xl border transition-all duration-150',
          'bg-white dark:bg-[#17171f]',
          'border-zinc-200 dark:border-zinc-800',
          'focus-within:border-[#b388f7] dark:focus-within:border-[#b388f7]',
          'focus-within:ring-4 focus-within:ring-[#b388f7]/15',
          variant === 'hero'
            ? 'px-4 py-3 shadow-[0_8px_30px_rgba(17,12,46,0.05)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.3)]'
            : 'px-3.5 py-2.5 shadow-[0_2px_10px_rgba(17,12,46,0.03)] dark:shadow-none',
        ].join(' ')}
      >
        {/* Escudo discreto com tooltip informativo */}
        <div
          className="relative flex items-center justify-center self-center shrink-0"
          onMouseEnter={() => setShowTooltip(true)}
          onMouseLeave={() => setShowTooltip(false)}
        >
          <button
            type="button"
            onFocus={() => setShowTooltip(true)}
            onBlur={() => setShowTooltip(false)}
            onClick={() => setShowTooltip((prev) => !prev)}
            aria-label="Proteção ativa: filtros de segurança e anti-prompt injection"
            className="p-1.5 rounded-lg text-[#6d3fd1] dark:text-[#b388f7] hover:bg-[#f5effe] dark:hover:bg-[#b388f7]/10 transition-colors cursor-pointer"
          >
            <ShieldCheck className="w-[18px] h-[18px]" strokeWidth={1.9} />
          </button>

          {showTooltip && (
            <div
              role="tooltip"
              className="absolute bottom-full left-0 mb-2.5 w-64 px-3 py-2 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-zinc-50 dark:text-zinc-900 text-xs leading-relaxed shadow-lg z-30 pointer-events-none"
            >
              Proteção ativa: filtros de segurança e anti-prompt injection
            </div>
          )}
        </div>

        <textarea
          ref={textareaRef}
          rows={1}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isLoading}
          placeholder={
            variant === 'hero'
              ? 'Faça uma pergunta para pesquisar com raciocínio verificável...'
              : 'Fazer nova pesquisa...'
          }
          aria-label="Campo de pergunta de pesquisa"
          className={[
            'flex-1 bg-transparent resize-none border-0 outline-none',
            'text-[15px] leading-relaxed text-zinc-900 dark:text-zinc-100',
            'placeholder:text-zinc-400 dark:placeholder:text-zinc-500',
            'py-1 min-h-[28px] subtle-scroll disabled:opacity-60',
          ].join(' ')}
        />

        {isLoading && onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            title="Interromper pesquisa"
            aria-label="Interromper pesquisa em andamento"
            className="shrink-0 w-9 h-9 rounded-xl flex items-center justify-center bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 hover:opacity-90 transition-opacity cursor-pointer"
          >
            <Square className="w-3.5 h-3.5 fill-current" />
          </button>
        ) : (
          <button
            type="submit"
            disabled={!value.trim() || isLoading}
            title="Pesquisar"
            aria-label="Enviar pesquisa"
            className={[
              'shrink-0 w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-150',
              value.trim() && !isLoading
                ? 'bg-[#b388f7] hover:bg-[#a16ff5] text-[#1d1238] cursor-pointer active:scale-[0.97]'
                : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-400 dark:text-zinc-600 cursor-not-allowed',
            ].join(' ')}
          >
            <ArrowUp className="w-4 h-4" strokeWidth={2.2} />
          </button>
        )}
      </form>

      {/* 3 chips discretos de sugestões no estado inicial */}
      {variant === 'hero' && suggestions.length > 0 && (
        <div className="mt-5 flex flex-col gap-2">
          {suggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              disabled={isLoading}
              onClick={() => onSubmit(suggestion)}
              className="group w-full text-left px-3.5 py-2.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800/80 bg-white/70 dark:bg-[#15151c]/70 hover:border-[#b388f7]/70 dark:hover:border-[#b388f7]/50 hover:bg-[#f8f5fe] dark:hover:bg-[#b388f7]/[0.06] text-[13.5px] text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white transition-all duration-150 cursor-pointer disabled:opacity-50"
            >
              {suggestion}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
