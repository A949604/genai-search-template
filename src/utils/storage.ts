import {
  HISTORY_SCHEMA_VERSION,
  type ResearchRecord,
  type ResearchIteration,
  type SourceItem,
} from '../types/research';

const STORAGE_KEY = 'nexo_pesquisa_history';
const THEME_KEY = 'nexo_pesquisa_theme_v2';
const MAX_HISTORY_ITEMS = 50;

function isValidSource(value: unknown): value is SourceItem {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.url === 'string' &&
    typeof item.title === 'string' &&
    typeof item.domain === 'string'
  );
}

function isValidIteration(value: unknown): value is ResearchIteration {
  if (!value || typeof value !== 'object') return false;
  const it = value as Record<string, unknown>;
  return (
    typeof it.round === 'number' &&
    Array.isArray(it.cot_steps) &&
    it.cot_steps.every((s) => typeof s === 'string') &&
    typeof it.needs_search === 'boolean' &&
    typeof it.search_query === 'string' &&
    typeof it.observation_text === 'string' &&
    Array.isArray(it.sources) &&
    it.sources.every(isValidSource)
  );
}

function isValidRecord(value: unknown): value is ResearchRecord {
  if (!value || typeof value !== 'object') return false;
  const rec = value as Record<string, unknown>;
  if (rec.schemaVersion !== HISTORY_SCHEMA_VERSION) return false;
  if (typeof rec.id !== 'string' || !rec.id) return false;
  if (typeof rec.timestamp !== 'number' || Number.isNaN(rec.timestamp)) return false;
  if (typeof rec.query !== 'string') return false;
  if (typeof rec.final_answer !== 'string') return false;
  if (!Array.isArray(rec.final_cot) || !rec.final_cot.every((s) => typeof s === 'string')) {
    return false;
  }
  if (!Array.isArray(rec.iterations) || !rec.iterations.every(isValidIteration)) {
    return false;
  }
  if (rec.blocked !== null && rec.blocked !== undefined) {
    if (typeof rec.blocked !== 'object') return false;
    const b = rec.blocked as Record<string, unknown>;
    if (typeof b.isBlocked !== 'boolean' || typeof b.reason !== 'string') return false;
  }
  return true;
}

export function loadHistory(): ResearchRecord[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidRecord).slice(0, MAX_HISTORY_ITEMS);
  } catch {
    // Fallback limpo em caso de dados corrompidos ou esquema incompatível
    return [];
  }
}

export function saveHistory(records: ResearchRecord[]): void {
  try {
    const sanitized = records.slice(0, MAX_HISTORY_ITEMS);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitized));
  } catch {
    // Ignora falha silenciosamente caso o armazenamento esteja cheio ou indisponível
  }
}

export function loadSavedTheme(): 'light' | 'dark' {
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved === 'dark') return 'dark';
    return 'light';
  } catch {
    return 'light';
  }
}

export function persistTheme(theme: 'light' | 'dark'): void {
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignora falha silenciosamente
  }
}

export function collectUniqueSources(iterations: ResearchIteration[]): SourceItem[] {
  const seen = new Set<string>();
  const unique: SourceItem[] = [];
  for (const it of iterations) {
    for (const src of it.sources) {
      if (!seen.has(src.url)) {
        seen.add(src.url);
        unique.push(src);
      }
    }
  }
  return unique;
}
