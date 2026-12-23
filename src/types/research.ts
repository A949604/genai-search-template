export const HISTORY_SCHEMA_VERSION = 1 as const;

export interface SourceItem {
  url: string;
  title: string;
  domain: string;
}

export interface ResearchIteration {
  round: number;
  cot_steps: string[];
  needs_search: boolean;
  search_query: string;
  observation_text: string;
  sources: SourceItem[];
  skipped_reason?: 'duplicate_query' | 'no_search_needed';
}

export interface GuardrailBlockInfo {
  isBlocked: boolean;
  source: 'local_heuristic' | 'api_safety';
  reason: string;
  matchedRule?: string;
}

export interface ResearchRecord {
  schemaVersion: typeof HISTORY_SCHEMA_VERSION;
  id: string;
  timestamp: number;
  query: string;
  blocked: GuardrailBlockInfo | null;
  iterations: ResearchIteration[];
  final_answer: string;
  final_cot: string[];
  stop_reason?:
    | 'no_search_needed'
    | 'duplicate_query'
    | 'max_iterations'
    | 'blocked'
    | 'synthesis_failed'
    | 'error';
  failed_stage?: 'Thought' | 'Action / Search' | 'Final Synthesis';
  failed_round?: number;
}

export type ActivePhase =
  | 'idle'
  | 'guardrail_check'
  | 'thought'
  | 'search'
  | 'synthesize'
  | 'done'
  | 'blocked'
  | 'error';
