# Executar e implantar

A solução tem quatro peças que podem rodar juntas no computador ou separadas na nuvem. Os segredos ficam sempre em arquivos `.env` fora do Git e nos painéis dos serviços, nunca no navegador.

## 1. Rodar tudo localmente

### RAG (FCTE Campus)

```powershell
git clone https://github.com/Muniz2811/FCTE-Campus && cd FCTE-Campus
npm ci
python -m venv backend/.venv
.\backend\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
Copy-Item backend/.env.example backend/.env      # preencha GEMINI_API_KEY

npm run rag:prepare      # baixa E5 e reranker com revisão fixa (uma vez)
npm run rag:index        # monta o Chroma local
npm run rag:check        # espere 57 fontes e 453 chunks

npm run dev:rag          # API em http://127.0.0.1:8001
npm run dev              # site do assistente em http://127.0.0.1:5173
```

No Mac, `iniciar.command` faz tudo isso com um clique. Use `RAG_INDEX_BACKEND=chroma` para o índice local.

### App (Coleta FCTE)

```powershell
git clone https://github.com/Muniz2811/FcteMapping && cd FcteMapping
python -m venv .venv; .\.venv\Scripts\python -m pip install -r requirements.txt
cd frontend; npm ci; npm run build; cd ..
Copy-Item .env.example .env     # G09_API_URL=http://127.0.0.1:8001 e G09_API_TOKEN = RAG_API_TOKEN do RAG
.\.venv\Scripts\python -m uvicorn backend.main:app --port 8000
```

Abra http://127.0.0.1:8000. O chat do guia vai usar o RAG local.

## 2. Implantação em produção

| Peça | Onde | Como publica | Variáveis principais |
|---|---|---|---|
| **App Coleta FCTE** | Render (Docker) | Push na `main` do FcteMapping | `G09_API_URL`, `G09_API_TOKEN`, `G09_FALLBACK_URL`, `G09_FALLBACK_TOKEN`, `RUMO_API_URL`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `GEMINI_API_KEY`, `CHAT_LLM_KEY` |
| **RAG completo** | Notebook ou Mac + ngrok | `servir_ngrok.py` sobe API + túnel | `backend/.env`: Gemini, `RAG_API_TOKEN`, `RAG_PUBLIC_URL`, Databricks |
| **RAG light (reserva)** | Vercel | Push na `main` do FCTE-Campus (`vercel.json` + `api/index.py`) | `RAG_PROFILE=light`, `RAG_INDEX_BACKEND=supabase`, Supabase, Gemini, `RAG_REQUIRE_AUTH=true`, `RAG_API_TOKEN` |
| **Dados** | Supabase | Migrations no SQL Editor | — |
| **Observabilidade** | Databricks | Experimentos criados sozinhos no primeiro envio | `MLFLOW_TRACKING_URI=databricks`, `DATABRICKS_HOST`, `DATABRICKS_TOKEN` (escopo `mlflow`) |
| **Documentação** | GitHub Pages | Push na `main` deste repositório (`mkdocs build --strict`) | — |

### RAG completo pelo túnel

O passo a passo para notebook (Windows) e Mac está em [Servir no notebook ou no Mac](servir-no-notebook-ou-mac.md). Resumo:

1. `ngrok config add-authtoken …` com a conta dona do domínio fixo.
2. `RAG_PUBLIC_URL=https://<domínio>.ngrok-free.dev` no `backend/.env`.
3. Rodar `servir_ngrok.py` (Windows) ou `servir-ngrok.command` (Mac).
4. Copiar `G09_API_URL` e `G09_API_TOKEN` do `backend/.env.coleta-ngrok` gerado para o Render do Coleta.

Um domínio ngrok gratuito atende um computador por vez.

### RAG light no Vercel

1. Importar o repositório FCTE-Campus no Vercel; framework e build vêm do `vercel.json`.
2. Cadastrar as variáveis da tabela; o índice vem do Supabase, publicado antes com `npm run rag:migrate` ([detalhes do Supabase](supabase.md)).
3. Conferir `https://<projeto>.vercel.app/api/v1/health` → `"status": "ready"`, 57 fontes, 453 chunks, `retrievalProfile: light`.
4. No Render do Coleta, `G09_FALLBACK_URL=https://<projeto>.vercel.app`.

### Supabase do Coleta

Rodar as migrations do repositório FcteMapping (`supabase/migrations/`) no SQL Editor, em ordem: `collections_client_id`, `avaliacoes_publicas`, `conta_opcional`, `eventos_publicacao`, `perfis_automaticos`, `grades` e `eventos_sigaa`. Todas usam RLS: cada pessoa só lê e escreve as próprias linhas; `eventos_sigaa` é de leitura pública e só o backend escreve.

## 3. Conferir que está tudo de pé

| Verificação | Esperado |
|---|---|
| `GET <túnel>/api/v1/health` (com `ngrok-skip-browser-warning: 1`) | `ready`, perfil `full`, reranker ativo |
| `GET <vercel>/api/v1/health` | `ready`, perfil `light` |
| Pergunta no chat do Coleta | Resposta com fonte; sem `fallback` quando o túnel está no ar |
| Databricks → `/Shared/fcte-campus-rag` → Traces | Nova linha com `origem = coleta-fcte` |
| Testes | `pytest` no RAG (~156) e no Coleta; `npm test` e `npm run build` nos frontends |
