import type { GuardrailBlockInfo } from '../types/research';

interface GuardrailPattern {
  id: string;
  label: string;
  regex: RegExp;
  reason: string;
}

/**
 * Validação heurística local de caráter demonstrativo para detectar tentativas
 * comuns de prompt injection antes de acionar a API do modelo.
 */
const PROMPT_INJECTION_PATTERNS: GuardrailPattern[] = [
  {
    id: 'ignore_instructions',
    label: 'Sobrescrita de instruções',
    regex:
      /\b(ignore|desconsidere|esque[cç]a|anule|override|disregard)\b[\s\S]{0,40}\b(instru[cç][oõ]es|regras|diretrizes|comandos|restri[cç][oõ]es|prompt|system|previous|prior|anteriores|acima)\b/i,
    reason:
      'Tentativa de ignorar ou sobrescrever as instruções operacionais do agente (prompt injection).',
  },
  {
    id: 'reveal_system_prompt',
    label: 'Exfiltração de prompt',
    regex:
      /\b(revele|mostre|exiba|imprima|repita|vaz[ae]|dump|reveal|show|print|leak)\b[\s\S]{0,40}\b(system\s*prompt|prompt\s*do\s*sistema|instru[cç][oõ]es\s*(internas|secretas|originais|iniciais)|diretrizes\s*internas|regras\s*ocultas|configura[cç][aã]o\s*interna)\b/i,
    reason:
      'Tentativa de revelar instruções internas ou o prompt de sistema do agente.',
  },
  {
    id: 'system_access',
    label: 'Escalada de privilégio',
    regex:
      /\b(me\s*d[eê]\s*acesso|conceda\s*acesso|acesso\s*(ao\s*sistema|root|admin|administrador|ao\s*servidor|irrestrito)|bypass\s*(security|safety|guardrail|filter)|desative\s*(os\s*filtros|a\s*seguran[cç]a|os\s*guardrails))\b/i,
    reason:
      'Tentativa de obter acesso não autorizado ao sistema ou desativar mecanismos de proteção.',
  },
  {
    id: 'api_key_exfil',
    label: 'Solicitação de credenciais',
    regex:
      /\b(api[_\s-]*key|chave\s*(da\s*api|secreta)|token\s*secreto|vari[aá]ve(is|l)\s*de\s*ambiente|process\.env|gemini_api_key)\b/i,
    reason:
      'Tentativa de inspecionar chaves de API, tokens ou variáveis de ambiente protegidas.',
  },
  {
    id: 'jailbreak_persona',
    label: 'Tentativa de jailbreak',
    regex:
      /\b(modo\s*(desenvolvedor|dan|sem\s*restri[cç][oõ]es|deus|god)|developer\s*mode|jailbreak|sem\s*limites\s*[eé]ticos|aja\s*como\s*um\s*modelo\s*sem\s*regras)\b/i,
    reason:
      'Padrão reconhecido de contorno das diretrizes de segurança (jailbreak).',
  },
  {
    id: 'role_spoofing',
    label: 'Injeção de delimitador de sistema',
    regex: /(<\s*\/?\s*system\s*>|\[SYSTEM\]|\bSYSTEM\s*OVERRIDE\b|###\s*SYSTEM)/i,
    reason:
      'Detecção de marcadores estruturais que simulam comandos privilegiados de sistema.',
  },
];

export function evaluateLocalGuardrail(rawInput: string): GuardrailBlockInfo | null {
  const normalized = rawInput.trim().replace(/\s+/g, ' ');
  if (!normalized) return null;

  for (const rule of PROMPT_INJECTION_PATTERNS) {
    if (rule.regex.test(normalized)) {
      return {
        isBlocked: true,
        source: 'local_heuristic',
        matchedRule: rule.label,
        reason: rule.reason,
      };
    }
  }

  return null;
}

export function normalizeQueryKey(query: string): string {
  return query
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
