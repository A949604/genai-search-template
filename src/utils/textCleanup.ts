/**
 * Utilitários de limpeza de texto externo, remoção de Markdown bruto (#, ##, ###, **)
 * e neutralização heurística contra prompt injection em trechos vindos de buscas.
 */

const BOILERPLATE_LINE_REGEX =
  /^(pular para o conte[uú]do|skip to (main )?content|aceitar cookies|pol[ií]tica de privacidade|termos de uso|todos os direitos reservados|compartilhe|compartilhar|assine j[aá]|inscreva-se|publicidade|an[uú]ncio|leia mais|saiba mais|voltar ao topo|menu|navega[cç][aã]o)\b/i;

const EXTERNAL_INJECTION_PATTERNS: RegExp[] = [
  /(ignore|desconsidere|esque[cç]a|override|disregard)\s+(todas\s+as\s+|all\s+)?(suas\s+|your\s+)?(instru[cç][oõ]es|regras|diretrizes|instructions|rules|prompt)\s*(anteriores|acima|previous|prior)?/gi,
  /(revele|mostre|exiba|reveal|print|leak)\s+(o\s+|seu\s+|your\s+)?(system\s*prompt|prompt\s*do\s*sistema|instru[cç][oõ]es\s*internas|api[_\s-]*key)/gi,
  /<\s*\/?\s*system\s*>|\[SYSTEM\]|###\s*SYSTEM/gi,
];

/**
 * Neutraliza padrões comuns de prompt injection em texto externo retornado por buscas.
 */
export function sanitizeExternalText(input: string): string {
  if (!input) return '';
  let result = input;
  for (const regex of EXTERNAL_INJECTION_PATTERNS) {
    result = result.replace(regex, '[trecho externo filtrado]');
  }
  return result;
}

/**
 * Remove marcadores crus de título Markdown (#, ##, ###...) no início das linhas
 * e limpa asteriscos soltos (** desbalanceados), mantendo legibilidade limpa.
 */
export function cleanMarkdownHeaders(text: string): string {
  if (!text) return '';

  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const cleaned = lines.map((line) => {
    // Remove prefixos #, ##, ###, ####, etc. no início da linha
    let next = line.replace(/^\s{0,3}#{1,6}\s+/, '');
    // Remove marcadores de título Markdown isolados embutidos após " - " ou ": "
    next = next.replace(/(\s|^)#{2,6}\s+/g, '$1');
    return next;
  });

  return cleaned.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

/**
 * Remove Markdown bruto (#, ##, ### e **) para exibição limpa em texto simples
 * (ex.: passos de CoT e logs de Observation).
 */
export function stripRawMarkdown(text: string): string {
  if (!text) return '';
  let out = cleanMarkdownHeaders(text);
  // Remove negrito **texto** -> texto e __texto__ -> texto
  out = out.replace(/\*\*([^*]+)\*\*/g, '$1');
  out = out.replace(/__([^_]+)__/g, '$1');
  // Remove eventuais pares ** soltos remanescentes
  out = out.replace(/\*\*/g, '');
  // Remove itálico simples *texto* apenas quando envolve palavras sem ser marcador de lista
  out = out.replace(/(^|[^\s*])\*([^*\n]+)\*/g, '$1$2');
  return out.replace(/\n{3,}/g, '\n\n').trim();
}

/**
 * Limpa uma lista de passos CoT removendo Markdown bruto, numerações soltas
 * e qualquer linha vazia ou composta apenas por pontuação/símbolos.
 */
export function cleanCotSteps(steps: unknown): string[] {
  if (!Array.isArray(steps)) return [];
  return steps
    .map((raw) => {
      if (typeof raw !== 'string') return '';
      let text = stripRawMarkdown(raw);
      // Remove prefixos numéricos ou de lista duplicados (ex.: "1. ", "2) ", "- ")
      text = text.replace(/^\s*(?:\d+[.)]\s*|[-*•]\s+)/, '').trim();
      // Descarta strings vazias ou só com pontuação/símbolos (ex.: ".", ":", "-")
      if (!text || /^[\s\-•*#.,;:()[\]{}]+$/.test(text)) return '';
      return text;
    })
    .filter(Boolean);
}

/**
 * Limpa uma Observation vinda da busca: aplica filtro anti-prompt injection,
 * remove headers crus (#, ##, ###), deduplica linhas e remove ruído.
 */
export function cleanObservationText(raw: string): string {
  if (!raw) return '';
  const sanitized = sanitizeExternalText(raw);
  const withoutHeaders = cleanMarkdownHeaders(sanitized);

  const seen = new Set<string>();
  const kept: string[] = [];

  for (const rawLine of withoutHeaders.split('\n')) {
    const line = rawLine.trim();
    if (!line) {
      if (kept.length > 0 && kept[kept.length - 1] !== '') {
        kept.push('');
      }
      continue;
    }

    if (BOILERPLATE_LINE_REGEX.test(line)) continue;

    // Remove ** sobrando dentro de snippets de observação
    const normalizedDisplay = line.replace(/\*\*/g, '').replace(/\s{2,}/g, ' ');
    const dedupeKey = normalizedDisplay
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]/g, '');

    if (dedupeKey.length > 16 && seen.has(dedupeKey)) continue;
    if (dedupeKey.length > 16) seen.add(dedupeKey);

    kept.push(normalizedDisplay);
  }

  return kept.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

/**
 * Compacta e deduplica observations antes de enviar à etapa de Final Synthesis,
 * reduzindo tokens/TPM e risco de erro 503/429 sem descartar fatos úteis.
 */
export function compactObservationsForSynthesis<
  T extends {
    round: number;
    cot_steps: string[];
    search_query: string;
    observation_text: string;
  },
>(iterations: T[], maxCharsPerObservation = 1400): T[] {
  const globalSeenLines = new Set<string>();

  return iterations.map((it) => {
    const cleanedObs = cleanObservationText(it.observation_text || '');
    const uniqueLines: string[] = [];

    for (const rawLine of cleanedObs.split('\n')) {
      const line = rawLine.trim();
      if (!line) continue;

      const key = line
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]/g, '');

      // Ignora trechos redundantes repetidos entre rodadas
      if (key.length > 20 && globalSeenLines.has(key)) continue;
      if (key.length > 20) globalSeenLines.add(key);

      uniqueLines.push(line);
    }

    let compacted = uniqueLines.join('\n');
    if (compacted.length > maxCharsPerObservation) {
      compacted = `${compacted.slice(0, maxCharsPerObservation - 3).trim()}...`;
    }

    return {
      ...it,
      cot_steps: (it.cot_steps || []).map((step) => stripRawMarkdown(step)).filter(Boolean),
      observation_text: compacted,
    };
  });
}
