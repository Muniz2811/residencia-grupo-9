# Referência técnica do FCTE Campus

Conteúdo que ficava nos READMEs do repositório [FCTE-Campus](https://github.com/Muniz2811/FCTE-Campus): comandos, configuração e diagnóstico.

## Visão geral do repositório


Chat sobre a FCTE/UnB Gama que responde com **fontes citadas**: biblioteca, serviços estudantis,
saúde, acessibilidade, infraestrutura e ambientes da UAC/UED. Projeto acadêmico do Grupo 09, sem
vínculo oficial com a UnB. O mapa e a coleta 3D ficam no projeto
[FcteMapping](https://github.com/Muniz2811/FcteMapping) (coleta-fcte), que consome este RAG.

```text
Pergunta → E5 + BM25 → RRF → reranker → trechos (Chroma ou Supabase)
                                            ↓
     Resposta com fontes ← citações conferidas ← Gemini
```

Base atual: **57 fontes, 453 trechos** (174 de documentos e 279 salas e ambientes do mapa). Detalhes técnicos do RAG (busca, multiagente, avaliação,
MLflow, ingestão) estão em [backend/README.md](#rag-backend).

### Rodar localmente

Requisitos: **Node 22.12+** e **Python 3.12 ou 3.13**. Tudo roda no seu computador; só a geração
da resposta usa a API Gemini.

**Mac, um clique:** abra `iniciar.command` (ou `bash iniciar.command`). Ele instala, prepara
modelos e índice, pede a chave Gemini e abre http://127.0.0.1:8001.

**Passo a passo (Windows; no Mac troque `.venv\Scripts\python.exe` por `.venv/bin/python` e `npm.cmd` por `npm`):**

```powershell
npm.cmd ci
python -m venv backend/.venv
.\backend\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
Copy-Item backend/.env.example backend/.env      # preencha GEMINI_API_KEY

## primeira vez: modelos fixados e índice Chroma (sem chamar o Gemini)
npm.cmd run rag:prepare
npm.cmd run rag:index
npm.cmd run rag:check                            # espere 57 fontes, 453 chunks

## sempre: dois terminais
npm.cmd run dev:rag                              # API em http://127.0.0.1:8001
npm.cmd run dev                                  # interface em http://127.0.0.1:5173
```

A chave Gemini fica só em `backend/.env`; nunca em variáveis `VITE_*`, no Git ou no chat.
Para usar um `.env` existente em outro lugar: `npm run dev:rag -- --env-file <caminho>`.

| Endereço | Uso |
|---|---|
| http://127.0.0.1:5173 | Interface: Conversa, Métricas, Comparar ao vivo, Como funciona, Minha grade |
| http://127.0.0.1:8001/api/v1/health | Estado da base e da configuração Gemini |
| http://127.0.0.1:8001/docs | Documentação interativa da API |

Verificação: `npm run build`, `npm test`, `npm run test:rag` (não chamam o Gemini).

**Problemas comuns:** `Crie backend/.venv...` → rode a instalação na raiz; índice ou reranker
ausente → `rag:prepare` e `rag:index`; Gemini sem cota/timeout → confira `backend/.env` e reinicie
a API; porta ocupada → feche o outro terminal com o projeto. No Mac com chip Apple, use Python
nativo `arm64` (sem Rosetta).

### Interface

- **Conversa:** resposta, fontes e trechos recuperados. Modo padrão: **multiagente** no perfil
  `full` (local e Mac + ngrok) e **convencional** no `light` (Render), que faz uma só chamada ao
  Gemini por pergunta. `RAG_MULTIAGENTE=true/false` força a escolha. Complementos usam `previousRequestId`.
- **Métricas do RAG:** resultados históricos preservados em `backend/avaliacao/resultados/`; não chama o Gemini.
- **Comparar ao vivo:** a mesma pergunta para Gemini sem documentos, RAG convencional e RAG multiagente
  (Pesquisador → Redator → Revisor), com tempos, tokens e linha do tempo dos agentes (3 a 7 chamadas Gemini).
- **Como funciona:** o caminho de uma pergunta em cada modo, com números medidos.
- **Minha grade:** lê um print ou PDF da grade do SIGAA com OCR local (Tesseract português em
  `backend/rag/tessdata/`); só as linhas recortadas vão ao Gemini.

### Integração com o coleta-fcte

Contrato comum **v1.0** em `POST /perguntar` (OpenAPI em `/docs`), com o mesmo pipeline do chat.

```json
{ "pergunta": "A biblioteca oferece cabines individuais?",
  "contexto": { "campus": "gama", "previous_request_id": null },
  "max_trechos": 5 }
```

`max_trechos` aceita de 1 a 20 (padrão 5); o aplicado vem em `max_trechos_aplicado`. No modo
multiagente padrão (3 trechos por subconsulta), a resposta pode reunir até oito trechos.

A resposta traz `grupo`, `resposta`, `encontrou_base`, `fontes` (com `[n]`, `doc_id`, `chunk_id`,
URL e trecho), `status` e `request_id`. `status`: `answered` (com fontes), `insufficient` (consultou,
faltou evidência) ou `unavailable` (falha de serviço, Gemini ou cota).

No backend do coleta-fcte:

```dotenv
G09_API_URL=https://ENDERECO-DO-FCTE-CAMPUS     # base, sem /perguntar
G09_API_TOKEN=MESMO_VALOR_DE_RAG_API_TOKEN
G09_TIMEOUT_SECONDS=120
```

Responsabilidades: FCTE-Campus (Grupo 09) responde documentação do campus; RU e disciplinas são do
RUmo (Grupo 04); localização no mapa é da ferramenta do coleta-fcte.

### Servir o RAG

| Modo | Para quê | Recuperação |
|---|---|---|
| **Render** (`Dockerfile`) | Sempre no ar, 512 MB | `light`: BM25 sobre os textos no Supabase, sem modelos locais |
| **Mac + ngrok** | Apresentação: RAG completo para o coleta | `full`: E5 + BM25/RRF + reranker |
| **Local** | Desenvolvimento e avaliação | `full`, Chroma local |

As métricas do perfil `full` não valem para o `light`.

#### Mac + ngrok (RAG completo)

Tutorial em [docs/servir-no-mac.md](servir-no-notebook-ou-mac.md). Resumo:
`bash servir-ngrok.command --url https://SEU-DOMINIO.ngrok-free.app --preparar` na primeira vez e
`bash servir-ngrok.command` nas próximas. Expõe só a API autenticada (`RAG_API_ONLY=true`) e gera
`backend/.env.coleta-ngrok` com as três variáveis `G09_*` para o coleta.

#### Render (Docker)

New → Web Service → `Muniz2811/FCTE-Campus`, branch `main`, runtime **Docker**, Dockerfile `./Dockerfile`,
health check `/api/v1/health`. A imagem instala só `backend/requirements-api.txt` (sem PyTorch nem
Chroma). Variáveis no painel:

```dotenv
RAG_PROFILE=light
RAG_INDEX_BACKEND=supabase
SUPABASE_URL=https://SEU-PROJETO.supabase.co
SUPABASE_SECRET_KEY=...                 # só no backend
GEMINI_API_KEY=...
RAG_REQUIRE_AUTH=true
RAG_API_TOKEN=...                       # 32+ caracteres ASCII; diferente das outras chaves
RAG_ALLOWED_HOSTS=SEU-DOMINIO.onrender.com,localhost,127.0.0.1
RAG_ALLOWED_ORIGINS=https://SEU-DOMINIO.onrender.com
```

Gere o token com `python -c "import secrets; print(secrets.token_urlsafe(32))"`. O health esperado
mostra `status: ready`, `retrievalProfile: light`, `sources: 57`, `chunks: 453`. O chat é público;
só `/perguntar` e `/api/v1/multiagent` exigem `Authorization: Bearer`.

| Sintoma | Causa provável |
|---|---|
| HTTP 400 / `Invalid host header` | Domínio real ausente em `RAG_ALLOWED_HOSTS` (sem `https://`) |
| Não inicia | `RAG_REQUIRE_AUTH=true` sem token de 32+ caracteres |
| Health 503 | Supabase ou versão do corpus; ver logs |
| Integração 401/403 | `G09_API_TOKEN` diferente de `RAG_API_TOKEN` |
| Integração 404 | `/perguntar` incluído na URL base |
| Primeira pergunta lenta | Render Free hiberna após 15 min sem tráfego |

O banco vetorial vem do Supabase ([migração](supabase.md)); logs em `data/execucoes/`
não persistem no Render Free. O `Dockerfile` é o que o Render constrói (perfil light; `--build-arg
RAG_PROFILE=full` para a imagem completa).

### Avaliação e observabilidade

Cada pergunta local pode virar um trace no **MLflow** (agentes, buscas, reranker, chamadas ao
Gemini e tokens), e cada rodada de avaliação ou experimento vira um run com métricas. O histórico
fica no Postgres do Supabase, compartilhado pelo grupo. Como subir e usar:
[backend/README.md](#rag-backend). Metodologia e resultados:
[Relatório da Semana 3](../entrega-3/llm-x-rag.md) e [multiagente](../entrega-3/multiagente.md).

### Organização

| Pasta | Conteúdo |
|---|---|
| `src/` | Site do assistente (React + Vite), servido pelo Vite no dev, pelo FastAPI no Render e pelo Vercel |
| `backend/` | O RAG (Python): API FastAPI, ingestão, busca, multiagente e avaliação |
| `api/` | Só a entrada da função Python do Vercel (`api/index.py` importa `backend/`); o Vercel exige esta pasta na raiz |
| `docs/` | Como servir no Mac/notebook por ngrok e os relatórios de avaliação |
| `scripts/run-rag.mjs` | Ponte dos comandos `npm run rag:*` / `dev:rag` para o Python do `backend/.venv` |
| `src/knowledge/` | Contrato HTTP, conversa, respostas e fontes |
| `src/evaluation/` | Métricas, comparação ao vivo e linha do tempo dos agentes |
| `src/app/`, `src/design/` | Interface e identidade visual |
| `backend/rag/` | Ingestão, armazenamento (Chroma/Supabase), consulta, multiagente, telemetria e API |
| `backend/config/`, `backend/data/` | Configuração, catálogo, chunks curados e mapas importados |
| `backend/avaliacao/` | Perguntas e resultados de todas as avaliações (preservados) |
| `backend/scripts/` | Pipeline de ingestão (`01`–`07`), avaliação, experimentos e servidores |

Não vão para o Git: `backend/.env*`, `.venv`, modelos (`backend/.cache`), índice (`backend/data/index`),
originais privados e logs de execução.

Arquivos de deploy na raiz: `Dockerfile` (Render), `vercel.json` + `requirements.txt` + `.vercelignore`
(Vercel, perfil light), `iniciar.command` e `servir-ngrok.command` (Mac). Configuração local em um
lugar só: `backend/.env` (modelo e descrição de cada arquivo `.env*` em `backend/.env.example`). O
proxy do Vite aponta para `http://127.0.0.1:8001`; para outra porta, `RAG_API_TARGET` no ambiente.


## RAG (backend)


Backend local de consulta a documentos do campus Gama. O FCTE Campus envia perguntas por HTTP; o RAG recupera evidências, reordena com um cross-encoder multilíngue e pede ao Gemini uma resposta com citações.

O armazenamento pode ser Chroma local (padrão) ou Supabase/pgvector. Consulte o
[tutorial de migração](supabase.md) para enviar os vetores existentes sem refazer embeddings.

`RAG_PROFILE=full` mantém o pipeline E5 + BM25/RRF + reranker. O deploy Docker usa
`RAG_PROFILE=light` com Supabase: lê textos, recupera por BM25 e gera via Gemini, sem modelos locais.
As dependências desse perfil estão em `requirements-api.txt`; a documentação de deploy está no README da raiz.

### Iniciar com o aplicativo

Este backend faz parte do repositório [FCTE Campus](#visao-geral-do-repositorio). Na raiz do repositório:

```powershell
npm run rag:prepare
npm run dev:rag
```

O primeiro comando prepara o reranker uma vez e exige internet. E5 e reranker executam na CPU; apenas a geração Gemini usa API. Em ambiente novo, siga o preparo de `backend/.venv`, `backend/.env` e do índice no README da raiz. Os comandos Python abaixo são executados dentro de `backend/`.

Em outro terminal, na raiz do repositório: `npm.cmd run dev`. Abra http://127.0.0.1:5173. A API permanece na porta 8001 e mantém `POST /api/v1/chat` e `GET /api/v1/health`. O proxy do Vite usa `/api/v1`. Nenhuma chave vai ao navegador. Deploy (Render, Mac + ngrok, Docker) no README da raiz.

### Organização das pastas

| Pasta | Conteúdo e finalidade |
|---|---|
| `rag/` | Código Python executado pela aplicação. Substitui a camada dupla `src/unb_gama_rag`. |
| `rag/ingestao/` | Aquisição HTML/PDF, extração, catálogo, normalização de entidades, contagem de tokens e chunking. |
| `rag/consulta/` | Busca E5 + BM25/RRF, reranker, grafo de conhecimento, contexto de conversa, geração Gemini, multiagente e serviço que coordena o chat. |
| `rag/armazenamento/` | Embeddings E5, Chroma, Supabase, indexação e manifesto de integridade. |
| `rag/telemetria.py` | Traces OpenTelemetry/MLflow; no-op sem servidor. |
| `rag/grade*.py` | Leitura da grade do SIGAA (OCR local + Gemini). |
| `rag/api.py` | Contrato HTTP do chat, validação, tratamento de erros e frontend compilado em produção. |
| `rag/config.py` | Leitura da configuração e resolução de caminhos pela raiz do projeto. |
| `config/` | Parâmetros de ingestão, busca, modelos e entidades do campus. |
| `data/catalogo/` | Fontes, aprovação editorial e registro da expansão. |
| `data/originais/` | HTML/PDF preservados, por fonte e versão; fora do Git. |
| `data/extraido/` | Texto preparado com seção/página e hash do original. |
| `data/chunks/` | Chunks e configuração usada para produzi-los. |
| `data/index/` | Chroma persistido, vetores E5 e manifestos. É o banco local; não apagar para limpar arquivos. |
| `data/execucoes/` | Logs privados das consultas, perguntas, rankings, respostas e parâmetros; fora do Git. |
| `avaliacao/` | Gabarito e resultados reais por rodada. Históricos preservados para rastreabilidade. |
| `scripts/` | Comandos finos para executar cada etapa, servir a API e avaliar. |
| `tests/` | Verificações existentes de integridade, API e pipeline; não chamam Gemini. |
| `../docs/relatorio-*.md` | Relatórios: fluxo, diagrama e comparação LLM isolada x RAG (semana 3) e os três modos (multiagente). |
| `.cache/` | Pesos dos modelos baixados, fora do Git; evita repetir downloads. |
| `.venv/` | Ambiente Python local, fora do Git. |

### O que acontece em uma pergunta

1. Recuperar somente documentos aprovados, elegíveis e com validade compatível.
2. E5 busca significado e BM25 busca palavras/siglas. RRF combina os rankings.
3. O reranker lê os pares pergunta–trecho dos trinta melhores candidatos e os reordena.
4. Aplicar o corte de pontuação configurado e selecionar **até** cinco trechos, no máximo dois por fonte. Não preencher vagas com trechos descartados.
5. Gemini responde usando os trechos. Citações precisam corresponder a IDs realmente recuperados.
6. Registrar a execução com origem, versão da base e parâmetros.

A ordenação final combina por RRF (k=60) as posições híbrida e neural. O corte experimental de logit é -4; notas abaixo dele são descartadas, sem completar artificialmente cinco resultados.

O reranker é `cross-encoder/mmarco-mMiniLMv2-L12-H384-v1`, revisão fixa, local. Sua nota é um logit de relevância, **não uma probabilidade de verdade**. Os documentos são limitados a 512 tokens no par com a pergunta. Alterar reranker/busca não exige refazer os embeddings E5 ou o Chroma. Os resultados de corte e comparação ficam em `avaliacao/resultados/reranker-diagnostico/`.

### Preparar ou conferir a base

Execute pela raiz do repositório, sem precisar configurar PYTHONPATH:

```powershell
.\.venv\Scripts\python.exe scripts/03_validar_catalogo.py
.\.venv\Scripts\python.exe scripts/04_chunks.py
.\.venv\Scripts\python.exe scripts/05_indexar.py
.\.venv\Scripts\python.exe scripts/06_conferir.py
.\.venv\Scripts\python.exe scripts/perguntar.py "Onde fica o laboratório COSMOS?"
.\.venv\Scripts\python.exe -m pytest -q
```

Os testes acima não chamam o Gemini. Para validar o fluxo multiagente com o índice local e o Gemini real (cerca de 25 chamadas; o servidor `dev:rag` deve estar parado, porque dois processos não podem abrir o mesmo Chroma no Windows):

```powershell
$env:RAG_TEST_GEMINI='1'; $env:HF_HUB_OFFLINE='1'
.\.venv\Scripts\python.exe -m pytest tests/test_multiagente_gemini.py -v -s
```

Para comparar os três modos, use `scripts/comparar_tres_modos.py --conjunto conferencia` (perguntas formais) ou `--conjunto coloquial` (conjunto de estresse que favorece o multiagente; relate sempre junto da conferência). Detalhes em `../docs/relatorio-multiagente.md`. Para medir as perguntas de localização (fichas de sala no índice), `scripts/avaliar_localizacao.py <rotulo> avaliacao/resultados/localizacao-<data>`.

`01_adquirir.py` baixa fontes; `02_extrair.py` prepara o texto. Não é necessário reexecutar ingestão ao iniciar a API. Chunks: alvo 300 tokens, sobreposição até 40 apenas em subdivisões longas. E5: 384 dimensões, prefixos passage/query e normalização L2.

A base possui 62 fontes aprovadas, 57 fontes indexadas e 453 chunks: 174 de documentos e 279 de ambientes do mapa (um chunk por ambiente). Cinco exclusões estão documentadas no catálogo: quatro downloads indisponíveis e o mapa CEPLAN histórico de 2015. O edital DOC-042 é histórico e não participa das consultas atuais. RU, disciplinas, ocupação ao vivo e cálculo de trajetos de ônibus estão fora do módulo.

### Alimentar o RAG com os mapas da coleta

`scripts/importar_mapas.py` importa os ambientes nomeados de todos os prédios com planta no coleta (`config/plantas/predios.json`): UAC, UED, LDTEA, RU, quadra, praças dos containers, galpões de laboratório e subestação. Não modifica os mapas nem importa objetos puramente visuais (paredes, telhados, jardins, degraus e salas sem nome). A edição no SQLite local da coleta prevalece sobre o GeoJSON inicial. Edições feitas somente no servidor precisam ser exportadas antes; não há sincronização automática com o Render.

O snapshot está em `data/imports/mapas/`: uma fonte por prédio/andar (20 fontes), com 279 ambientes e 24 banheiros. Cada ficha preserva IDs, nomes, andar, pontos aproximados, área, hash do mapa e commit da coleta. A aprovação refere-se ao uso do inventário existente autorizado por Pedro; não afirma uma nova vistoria em campo.

Cada ambiente vira **um chunk** com texto autossuficiente: nome, tipo, andar, prédio, até três ambientes próximos no desenho (até 25 m no mesmo piso; não são distâncias de caminhada nem rotas acessíveis) e área. Assim "onde fica a I10?" encontra a sala pelo nome, nos modos convencional e multiagente. Só UAC e UED têm planta oficial; os demais prédios são **plantas estimadas** no coleta (fotos, satélite, OpenStreetMap e a lista de laboratórios da FCTE). Eles entram com `planta_estimada: true` na ficha, limitações próprias no catálogo e um aviso no texto de cada ambiente, por decisão de Pedro (2026-12-02). Do RU entra só o espaço físico; cardápio e funcionamento são do RUmo.

Medição antes/depois em `avaliacao/resultados/localizacao-*`: 12 perguntas de localização, a sala certa chegou aos trechos em 5/12 antes e 12/12 depois; respostas citando o mapa passaram de 5/12 (convencional) e 4/12 (multiagente) para 12/12 nos dois.

Para atualizar, na **raiz do FCTE-Campus**, com o repositório da coleta ao lado:

```powershell
.\backend\.venv\Scripts\python.exe backend/scripts/importar_mapas.py --coleta ../coleta-fcte
.\backend\.venv\Scripts\python.exe backend/scripts/04_chunks.py
$env:RAG_PROFILE='full'
$env:RAG_INDEX_BACKEND='chroma'
npm.cmd run rag:index
npm.cmd run rag:migrate -- --preparar
Remove-Item Env:RAG_PROFILE, Env:RAG_INDEX_BACKEND
```

No Mac, use `./backend/.venv/bin/python`, `npm` e `RAG_PROFILE=full RAG_INDEX_BACKEND=chroma npm run rag:index` em lugar das variáveis PowerShell. A importação gera fichas e texto extraído; o chunking e o E5 são os mesmos do pipeline existente. O deploy BM25 continua sem baixar esses modelos.

`--preparar` envia uma nova coleção completa sem trocar a coleção ativa usada pelo deploy antigo. A API nova escolhe o snapshot pelos hashes do catálogo e dos chunks do seu próprio código. O manifesto só é disponibilizado após a conferência dos IDs/contagem. Depois de commit/push dos arquivos versionados, faça deploy no Render: o health deve mostrar 41 fontes e 214 chunks. Não é necessário alterar o contrato `/perguntar`, o cliente do Milton ou executar SQL novo. O modo antigo `--enviar` continua disponível, mas troca a coleção ativa e deve ser usado com cuidado durante atualizações de corpus.

Exemplos: “Onde tem banheiro no térreo da UAC?”, “Onde ficam os sanitários do piso superior da UED?”, “Em qual andar fica a I10?” e “Onde fica a S10?”. A pergunta por um banheiro mais próximo de você continua exigindo uma posição de origem e cálculo geográfico separado. As métricas anteriores permanecem históricas; esta expansão não reavalia automaticamente aqueles resultados.

### Navegação do Milton usando o inventário do RAG

O contrato `POST /perguntar` aceita um campo opcional `contexto.navegacao`. As operações `listar`, `contar`, `proximidade` e `rota` consultam exatamente as fichas em `data/imports/mapas`, conferidas contra o hash do catálogo. Os filtros opcionais são `categoria`, `predio_id`, `andar`, `nome` e `acessivel`. Essa consulta estruturada não chama Gemini, E5 ou reranker, nem se limita ao top-5 de chunks. Perguntas documentais continuam no pipeline existente.

O resultado inclui `navegacao.locais`, com `predio_id`, `ambiente_id`, nome, andar, categoria e `fonte_n`, além das referências das fichas. A unidade de citação `map_<fonte>_<hash>` representa o inventário JSON completo; não é um chunk vetorial. O inventário inicial cobre UAC/UED (14 banheiros), não garante cobertura de todos os ambientes do campus.

O coleta-fcte valida o contrato e os IDs contra suas plantas. No navegador, o motor A* existente compara rotas caminháveis; nenhuma posição pessoal é enviada ao RAG, Gemini, Supabase ou histórico do chat. GPS negado, impreciso, antigo ou fora do campus abre escolha manual de origem. Se o GPS estiver dentro de um prédio, o Milton pede um ambiente/andar, pois GPS não identifica pavimento. Nomes ambíguos pedem escolha de destino. Rotas incompletas não sustentam uma afirmação de menor percurso global.

Para publicar: primeiro atualize o FCTE-Campus (o Dockerfile passa a incluir as fichas JSON) e depois o coleta-fcte. Os mesmos `G09_API_URL`, `G09_API_TOKEN` e `RAG_API_TOKEN` continuam válidos. Não há novo SQL, migração de banco ou reindexação de embeddings para essa integração. Perguntas normais e o contrato do RUmo permanecem compatíveis.

### Traces e avaliação no MLflow (local)

Cada pergunta vira um trace: um span por agente (Pesquisador, Redator, Revisor), um por busca
(IDs em cada estágio: candidatos, reranking, limiar, seleção) e um por chamada ao Gemini, com
tokens. As entregas entre agentes têm ID (`plano-1`, `evidencias-1`, `rascunho-N`, `parecer-N`)
e o motivo de cada trecho descartado. O trace leva o `requestId` da API.

```bash
## uma vez: servidor em ambiente próprio (fora do Git: .venv-mlflow e data/mlflow)
python -m venv .venv-mlflow && .venv-mlflow/Scripts/pip install -r requirements-mlflow.txt
## subir (UI em http://127.0.0.1:5001). Com MLFLOW_BACKEND_STORE_URI no .env, guarda no Postgres
## do Supabase (schema `mlflow`, separado das tabelas fcte_rag_*); sem ela, SQLite local.
.venv-mlflow/Scripts/python scripts/servir_mlflow.py
## no RAG
MLFLOW_TRACKING_URI=http://127.0.0.1:5001 npm run dev:rag
## importar uma rodada de avaliação e conferir as contagens com o metricas.json
.venv-mlflow/Scripts/python scripts/exportar_mlflow.py avaliacao/resultados/semana3-llm-rag-20261112-v1
```

Postgres do Supabase: o pooler ignora `search_path` na URL, então o MLflow usa um usuário
próprio preso ao schema `mlflow` (rodar uma vez no SQL Editor; o `servir_mlflow.py` recusa
subir se a conexão não cair nesse schema):

```sql
create schema if not exists mlflow;
create role mlflow_app login password '<senha>';
grant usage, create on schema mlflow to mlflow_app;
alter role mlflow_app set search_path = mlflow;
revoke all on schema mlflow from anon, authenticated;
```

`MLFLOW_BACKEND_STORE_URI=postgresql://mlflow_app.<ref-do-projeto>:<senha>@<host-do-pooler>:5432/postgres`
(caracteres especiais da senha codificados, ex.: `@` → `%40`).

Histórico do time: todos usam a mesma `MLFLOW_BACKEND_STORE_URI` (recebida em privado) e,
opcionalmente, os arquivos dos runs vão para um bucket privado do Storage do Supabase:
`MLFLOW_ARTIFACTS_DESTINATION=s3://mlflow-artifacts`, `MLFLOW_S3_ENDPOINT_URL=https://<ref>.storage.supabase.co/storage/v1/s3`,
`AWS_DEFAULT_REGION`, `AWS_ACCESS_KEY_ID` e `AWS_SECRET_ACCESS_KEY` (Storage → S3 Access Keys).
Todos com `mlflow==3.17.2`: outra versão tentaria migrar as tabelas compartilhadas.

Avaliação e experimentos no mesmo MLflow:

```bash
## rodada oficial (15 perguntas pela API) com métricas técnicas e traces ligados ao run
python scripts/avaliar_rag.py executar --mlflow
python scripts/avaliar_rag.py calcular avaliacao/resultados/<pasta> --mlflow   # após o julgamento humano
## recuperação: braços convencional/multiagente/grafo nas perguntas com evidência anotada
python scripts/experimento_busca.py            # --planos <pasta>/planos.json reusa os planos sem Gemini
```

Experimentos: `fcte-campus-rag` (traces do uso), `fcte-campus-avaliacao` (rodadas) e
`fcte-campus-experimentos` (braços de busca). Em `config/rag.yaml`, `multiagente.padrao` ativa o
multiagente nas perguntas documentais do chat e do Coleta. `multiagente.por_subconsulta: 3`
configura o orçamento testado na busca. O grafo é opcional e está desativado em `busca.grafo.ativo`.

**No Databricks** (MLflow gerenciado, por HTTPS; sem servidor próprio), no `backend/.env`:
`MLFLOW_TRACKING_URI=databricks`, `DATABRICKS_HOST=https://<workspace>.cloud.databricks.com` e
`DATABRICKS_TOKEN=<token pessoal>`. Os experimentos ficam em `/Shared/fcte-campus-*` (ou na pasta
de `RAG_MLFLOW_PASTA`, ex.: `/Users/<email>`). Traces vão sozinhos com `npm run dev:rag`; as
rodadas antigas sobem com `.venv/Scripts/python scripts/reimportar_mlflow.py`.

Sem `MLFLOW_TRACKING_URI`, sem o pacote ou com o servidor desligado, a telemetria vira no-op
e a API responde normalmente (testado). Pergunta, trechos, rascunhos e pareceres só entram no
trace com `RAG_TRACE_CONTEUDO=1`; sem isso ficam IDs, contagens, decisões, tempos e tokens.
Código em `rag/telemetria.py`; atributos nas convenções GenAI do OpenTelemetry (`gen_ai.*`).

### Evidências e limites

As avaliações anteriores são fotografias das configurações de cada rodada. Seus percentuais não devem ser atribuídos automaticamente ao reranker. O diagnóstico novo compara a seleção dos trechos; aprovação dos IDs de citação não substitui revisão semântica da resposta. Nenhum limiar comprova verdade ou atualidade. Perguntas conhecidas usadas no ajuste não são teste independente.

Referências: [retrieve and rerank](https://www.sbert.net/examples/sentence_transformer/applications/retrieve_rerank/README.html) e [modelo multilíngue](https://huggingface.co/cross-encoder/mmarco-mMiniLMv2-L12-H384-v1).

#### Diagnóstico do reranker (rodada histórica)

O diagnóstico nas mesmas quinze perguntas preservou evidência em **12/12 respondíveis** e reduziu os trechos enviados de **75 para 58**. Foram relevantes **16/58 (27,59%)**, contra 17/75 (22,67%) na rodada anterior. A precisão melhorou proporcionalmente, mas o número absoluto de evidências relevantes caiu em um trecho; a meta de 40% ainda não foi atingida. Não é avaliação independente porque essas perguntas participaram do ajuste.

Três consultas reais pela API tiveram HTTP 200: empréstimo para visitantes (agora inclui a restrição específica), correção de biblioteca na UAC e ausência de ocupação da I10 (zero trechos). Os **74 testes existentes passaram** e o Chroma reabriu sem ingestão. Registros em `avaliacao/resultados/reranker-diagnostico/`. Histórico de fundamentação 49/49 pertence à rodada anterior, não foi recalculado para todas as respostas com reranker.
