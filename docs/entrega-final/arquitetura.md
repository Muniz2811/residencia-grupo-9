# Arquitetura e stack

## Visão de alto nível

São **dois sistemas que conversam por contrato HTTP**: o **Coleta FCTE**, que é a aplicação usada pelo estudante, e o **FCTE Campus**, que é o RAG do Grupo 09. O Coleta também fala com o RAG do **Grupo 04 (RUmo)** para RU e disciplinas, e com serviços de dados.

```mermaid
flowchart LR
  subgraph CEL[Celular do estudante]
    PWA["PWA Coleta FCTE<br/>mapa 3D · chat do guia · grade · eventos"]
  end
  subgraph RENDER[Render]
    ORQ["Orquestrador do Coleta<br/>FastAPI · /api/chat"]
    VER["RAG light (reserva)<br/>BM25 sobre Supabase"]
  end
  subgraph AZ[VM Azure · Grupo 09]
    CAD["Caddy · HTTPS"] --> FULL["RAG completo · systemd<br/>E5 + BM25/RRF + reranker + multiagente"]
  end
  subgraph DADOS[Dados e serviços]
    SUP[(Supabase<br/>contas · grades · avaliações<br/>eventos_sigaa · índice light)]
    GEM[Gemini API]
    DBX[Databricks · MLflow<br/>traces · custo · CI · drift]
    RUMO[RUmo · Grupo 04<br/>VM Azure]
    SIG[SIGAA]
  end
  subgraph GH[GitHub Actions]
    CI["CI · testes, dados,<br/>portão de recuperação"] --> CD["CD · SSH restrito,<br/>rollback"]
    MON["Saúde 30 min ·<br/>avaliação e drift semanais"]
  end
  PWA -->|HTTPS| ORQ
  PWA -->|login Google, RLS| SUP
  ORQ -->|POST /perguntar · Bearer| CAD
  ORQ -.->|se a VM cair| VER
  ORQ --> RUMO
  ORQ -->|eventos a cada 3 h · grade e faltas com login| SIG
  ORQ --> SUP
  FULL --> GEM
  VER --> GEM
  VER --> SUP
  FULL -->|traces com tokens e custo| DBX
  RUMO -->|traces| DBX
  CD -->|deploy| FULL
  MON --> DBX
```

**Por que dois caminhos para o RAG?** O RAG completo usa modelos locais (E5 e reranker, ~940 MB) e precisa de uma máquina com memória: roda numa **VM do Azure** (`Standard_B2als_v2`, 2 vCPU e 4 GB), atrás do Caddy com HTTPS. Se ela cair, o Coleta passa sozinho para a **reserva light** no Render: mesma API e mesmo contrato, só com BM25 sobre o índice no Supabase. O caminho pelo notebook ou Mac com ngrok continua disponível para demonstrações.

## Os componentes e suas responsabilidades

| Componente | Responsabilidade | Onde roda |
|---|---|---|
| **PWA Coleta FCTE** | Interface: mapa 3D (three.js) com rotas a pé, chat do guia, grade da semana, RU, eventos, perfil e pacotinho de pets. Funciona offline (service worker) | Navegador, servido pelo Render |
| **Orquestrador (backend do Coleta)** | Recebe a pergunta, aplica regras (acolhimento, saudação), usa um **LLM roteador** para separar domínios, chama os RAGs, junta as partes e a fala do guia | Render (FastAPI) |
| **RAG completo (FCTE Campus)** | Busca híbrida + reranker + multiagente + Gemini, com citações conferidas; leitura de grade (OCR + visão); traces com tokens e custo | VM Azure (systemd + Caddy), deploy pelo CD |
| **RAG light (FCTE Campus)** | Mesmo código e contrato, perfil leve (BM25 + Supabase), reserva automática | Render (imagem Docker do perfil light) |
| **Supabase** | Login Google, perfis, preferências, grades, avaliações, eventos publicados, histórico `eventos_sigaa` e o índice do perfil light | Nuvem (Postgres + RLS) |
| **Databricks (MLflow)** | Traces de cada pergunta (tempo, tokens, custo), rodadas de avaliação, experimentos, métricas do CI e detecção de drift, inclusive do RUmo | Nuvem |
| **GitHub Actions** | CI com portão de qualidade da busca, CD na VM com rollback, alerta de saúde a cada 30 min, avaliação online e drift semanais | GitHub |
| **RUmo (Grupo 04)** | RU (cardápio, preço, horários) e disciplinas, pelo mesmo contrato `/perguntar` | VM Azure do Grupo 04 (Docker + Caddy) |
| **SIGAA (público)** | Eventos de extensão com inscrição aberta no campus Gama, lidos a cada 3 h | UnB |

## O contrato entre os sistemas

O Coleta não conhece o funcionamento interno de nenhum RAG. Ele envia e recebe sempre o mesmo formato:

```json
POST /perguntar   (Authorization: Bearer <token>)
{ "pergunta": "...", "contexto": { "previous_request_id": "…", "navegacao": null }, "max_trechos": 5 }

→ { "status": "answered | insufficient", "resposta": "...", "fontes": [...],
    "citacoes": [...], "request_id": "…", "versao_base": "…", "tempo_ms": 16334 }
```

Para perguntas de **onde fica / rota**, o mesmo endpoint recebe `contexto.navegacao` (operação, categoria, prédio, andar, sem coordenadas do usuário) e responde com locais do inventário do mapa. Para a **grade**, `POST /api/v1/grade/consultar` recebe o PDF/print e devolve turmas em JSON validado.

## Stack tecnológica

| Camada | Tecnologia | Uso |
|---|---|---|
| Interface (app) | React 19, TypeScript 7, Vite 8, three.js 0.181, MapLibre 4.7 (motor alternativo), Leaflet (coleta), Workbox/Service Worker | PWA instalável, mapa 3D, rotas, offline |
| Interface (site do RAG) | React 19, Vite 8, Motion, Vitest | Chat do assistente e painel de avaliação |
| Mascote e animação | OpenMascot (pets), Web Speech API | Guia animado, entrada e saída por voz |
| Backend (app) | Python 3.13, FastAPI, httpx, Pydantic, OpenCV (YuNet) | Orquestrador, coleta com censura de rostos, integrações |
| Backend (RAG) | Python 3.12, FastAPI, sentence-transformers (E5-small), cross-encoder mMiniLM, Chroma 1.5, BM25 próprio, PyMuPDF + Tesseract | Ingestão, busca, multiagente, leitura de grade |
| LLMs | Gemini 3.5 flash-lite (geração, planejamento, revisão, visão); LLM roteador via OpenRouter | Respostas com fontes, multiagente, multimodal, roteamento |
| Dados | Supabase (Postgres, Auth Google, RLS, Storage), SQLite local | Contas, grades, avaliações, eventos, índice light |
| Observabilidade | MLflow 3.17 Tracing (OpenTelemetry) no Databricks | Traces, avaliações, experimentos |
| Hospedagem | Render (Coleta), Vercel (RAG light), ngrok (RAG completo), GitHub Pages (esta documentação) | Deploy contínuo a partir da `main` |

## Repositórios

| Repositório | Conteúdo |
|---|---|
| [FCTE-Campus](https://github.com/Muniz2811/FCTE-Campus) | `backend/` (RAG), `src/` (site), `api/` (entrada do Vercel), `Dockerfile` (Render) |
| [FcteMapping (Coleta FCTE)](https://github.com/Muniz2811/FcteMapping) | App (PWA), orquestrador, coleta de dados, plantas, rotas e migrations do Supabase |
| [residencia-grupo-9](https://github.com/Muniz2811/residencia-grupo-9) | Esta documentação |
