# Acelerador de pesquisa com IA

Este repositório é um acelerador de desenvolvimento para iniciar projetos de pesquisa com IA. Ele oferece uma base reutilizável de frontend e backend, com pesquisa na web, síntese de respostas e estrutura pronta para adaptação. Use-o como template no GitHub e personalize o domínio, a interface e os provedores para cada produto.

## O que já vem pronto

- Frontend em React, TypeScript e Vite, com histórico local, tema claro padrão, barra lateral retrátil e layout responsivo.
- API em Python 3.12+ com FastAPI, Pydantic e Uvicorn.
- Fluxo ReAct de até três rodadas: planejamento, Google Search grounding via Gemini e síntese.
- Chave Gemini lida somente pelo backend, a partir de `GEMINI_API_KEY`.
- Retry com backoff para respostas transitórias 429 e 503, validação de entrada e filtro heurístico de prompt injection.
- Separação por camadas para rotas, casos de uso, domínio e integração com o provedor.
- Testes Python, lint TypeScript e profiling opcional do SDK.

## Requisitos

- Python 3.12 ou superior
- Node.js 20.19+ ou 22.12+
- Chave da API Gemini
- [uv](https://docs.astral.sh/uv/) para gerenciar o ambiente Python

## Usar como template

No GitHub, selecione **Use this template → Create a new repository**. Clone o repositório criado e adapte os nomes, textos, regras de negócio e componentes à sua aplicação.

## Executar localmente

1. Configure a chave do servidor:

   ```powershell
   Copy-Item backend/.env.example backend/.env
   ```

   Edite `backend/.env` e informe sua chave em `GEMINI_API_KEY`.

2. Inicie a API em um terminal:

   ```powershell
   cd backend
   uv sync --extra dev
   uv run uvicorn app.main:app --reload --port 8000
   ```

3. Inicie o frontend em outro terminal, a partir da raiz do projeto:

   ```powershell
   npm install
   npm run dev
   ```

O Vite encaminha `/api` para `http://127.0.0.1:8000`. Se a API estiver em outro endereço, defina `VITE_API_TARGET` no `.env` da raiz. Não coloque chaves de provedor em variáveis `VITE_*`, pois elas são incorporadas ao frontend.

## Verificações

Na pasta `backend/`:

```powershell
uv run pytest
uv run ruff check app tests
```

Na raiz:

```powershell
npm run lint
npm run build
```

O histórico do navegador usa `localStorage` com `schemaVersion: 1`. As chaves de ambiente reais ficam em arquivos `.env`, ignorados pelo Git; os arquivos `.env.example` contêm somente valores de exemplo.
