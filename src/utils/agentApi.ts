import type { SourceItem } from '../types/research';

export const STEP_DELAY_MS = 2000;
// Backoff exponencial + jitter (1.5s → 3s → 6s, até 3 tentativas) para HTTP 503 e 429 em TODAS as etapas
export const RETRY_BASE_DELAYS_MS = [1500, 3000, 6000];
export const RETRYABLE_STATUSES = [503, 429];

export interface ThoughtResponse {
  blocked: boolean;
  reason?: string;
  blockSource?: 'api_safety';
  finishReason?: string;
  cot_steps?: string[];
  needs_search?: boolean;
  search_query?: string;
}

export interface SearchResponse {
  blocked: boolean;
  reason?: string;
  blockSource?: 'api_safety';
  finishReason?: string;
  search_query?: string;
  observation_text?: string;
  sources?: SourceItem[];
}

export interface SynthesizeResponse {
  blocked: boolean;
  reason?: string;
  blockSource?: 'api_safety';
  finishReason?: string;
  final_cot?: string[];
  final_answer?: string;
}

export interface ResearchResponse {
  blocked: { isBlocked?: boolean; source?: 'local_heuristic' | 'api_safety'; reason: string; finishReason?: string } | null;
  iterations: Array<{
    round: number;
    cot_steps: string[];
    needs_search: boolean;
    search_query: string;
    observation_text: string;
    sources: SourceItem[];
    skipped_reason?: 'duplicate_query' | 'no_search_needed';
  }>;
  stop_reason: 'no_search_needed' | 'duplicate_query' | 'max_iterations' | 'blocked';
  final_answer: string;
  final_cot: string[];
}

export class AgentApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly stage: string;

  constructor(params: {
    message: string;
    status: number;
    code: string;
    stage: string;
  }) {
    super(params.message);
    this.name = 'AgentApiError';
    this.status = params.status;
    this.code = params.code;
    this.stage = params.stage;
  }
}

export function sleepWithAbort(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Operação cancelada.', 'AbortError'));
      return;
    }

    const timer = window.setTimeout(() => {
      if (signal) signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);

    const onAbort = () => {
      window.clearTimeout(timer);
      reject(new DOMException('Operação cancelada.', 'AbortError'));
    };

    if (signal) {
      signal.addEventListener('abort', onAbort, { once: true });
    }
  });
}

function withJitter(baseMs: number): number {
  const jitter = Math.floor(Math.random() * Math.round(baseMs * 0.25));
  return baseMs + jitter;
}

export interface RetryInfo {
  stage: string;
  status: number;
  waitMs: number;
  attempt: number;
  maxRetries: number;
}

interface CallWithRetryOptions {
  stage: string;
  signal?: AbortSignal;
  baseDelaysMs?: number[];
  retryStatuses?: number[];
  onRetry?: (info: RetryInfo) => void;
}

/**
 * Executa qualquer chamada do loop ReAct com retry e backoff exponencial + jitter
 * (1.5s → 3s → 6s, até 3 tentativas extras) para erros transitórios HTTP 503 e 429.
 */
export async function callWithRetry<T>(
  fn: () => Promise<T>,
  options: CallWithRetryOptions,
): Promise<T> {
  const {
    stage,
    signal,
    baseDelaysMs = RETRY_BASE_DELAYS_MS,
    retryStatuses = RETRYABLE_STATUSES,
    onRetry,
  } = options;
  const maxRetries = baseDelaysMs.length;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw err;
      }

      const status = err instanceof AgentApiError ? err.status : 0;
      const shouldRetry = retryStatuses.includes(status) && attempt < maxRetries;

      if (!shouldRetry) {
        throw err;
      }

      const waitMs = withJitter(baseDelaysMs[attempt]);
      onRetry?.({
        stage,
        status,
        waitMs,
        attempt: attempt + 1,
        maxRetries,
      });
      await sleepWithAbort(waitMs, signal);
    }
  }

  throw new AgentApiError({
    status: 500,
    code: 'UNEXPECTED_RETRY_EXIT',
    stage,
    message: `Não foi possível concluir a etapa ${stage}.`,
  });
}

async function postJson<T>(
  url: string,
  body: unknown,
  stage: string,
  signal?: AbortSignal,
): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });

  let data: Record<string, unknown> = {};
  try {
    data = (await res.json()) as Record<string, unknown>;
  } catch {
    if (!res.ok) {
      throw new AgentApiError({
        status: res.status,
        code: `HTTP_${res.status}`,
        stage,
        message: `Falha na etapa "${stage}" (HTTP ${res.status}): resposta não JSON do servidor.`,
      });
    }
  }

  if (!res.ok) {
    const realStatus = typeof data.status === 'number' ? data.status : res.status;
    const realCode =
      typeof data.code === 'string' && data.code.trim()
        ? data.code.trim()
        : `HTTP_${realStatus}`;
    const realStage =
      typeof data.stage === 'string' && data.stage.trim()
        ? data.stage.trim()
        : stage;
    const rawMessage =
      typeof data.error === 'string' && data.error.trim()
        ? data.error.trim()
        : `Erro HTTP ${realStatus} na etapa ${realStage}.`;

    throw new AgentApiError({
      status: realStatus,
      code: realCode,
      stage: realStage,
      message: rawMessage,
    });
  }

  return data as T;
}

export function requestThought(
  payload: {
    query: string;
    observations: Array<{
      round: number;
      search_query: string;
      observation_text: string;
    }>;
    round: number;
    executedQueries: string[];
  },
  options?: { signal?: AbortSignal; onRetry?: (info: RetryInfo) => void },
): Promise<ThoughtResponse> {
  return callWithRetry(
    () => postJson<ThoughtResponse>('/api/agent/thought', payload, 'Thought', options?.signal),
    { stage: 'Thought', signal: options?.signal, onRetry: options?.onRetry },
  );
}

export function requestResearch(
  query: string,
  options?: { signal?: AbortSignal },
): Promise<ResearchResponse> {
  return postJson<ResearchResponse>('/api/research', { query }, 'Research', options?.signal);
}

export function requestSearch(
  payload: { search_query: string; original_query: string },
  options?: { signal?: AbortSignal; onRetry?: (info: RetryInfo) => void },
): Promise<SearchResponse> {
  return callWithRetry(
    () =>
      postJson<SearchResponse>(
        '/api/agent/search',
        payload,
        'Action / Search',
        options?.signal,
      ),
    { stage: 'Action / Search', signal: options?.signal, onRetry: options?.onRetry },
  );
}

export function requestSynthesize(
  payload: {
    query: string;
    iterations: Array<{
      round: number;
      cot_steps: string[];
      search_query: string;
      observation_text: string;
    }>;
    stop_reason: string;
  },
  options?: { signal?: AbortSignal; onRetry?: (info: RetryInfo) => void },
): Promise<SynthesizeResponse> {
  return callWithRetry(
    () =>
      postJson<SynthesizeResponse>(
        '/api/agent/synthesize',
        payload,
        'Final Synthesis',
        options?.signal,
      ),
    { stage: 'Final Synthesis', signal: options?.signal, onRetry: options?.onRetry },
  );
}
