# Produção, CI/CD e custos

## Estratégia de deploy

| Componente | Onde roda | Como é publicado |
|---|---|---|
| **RAG completo** (FCTE Campus) | VM Azure `Standard_B2als_v2` (2 vCPU, 4 GB), Ubuntu 24.04, serviço systemd `fcte-rag` atrás do Caddy (HTTPS automático) | **CD:** depois do CI verde no `main`, o GitHub Actions entra por SSH e publica o commit testado |
| **RAG light** (reserva) | Render, imagem Docker do perfil light (BM25 sobre o Supabase) | build da imagem a partir do `Dockerfile` |
| **Coleta FCTE** (app e orquestrador) | Render (FastAPI + PWA) | deploy automático do `main`, com o CI do Coleta mostrando se o commit está bom |
| **Banco e contas** | Supabase (Postgres com RLS, Storage) | migrations SQL versionadas |
| **Observabilidade** | Databricks (MLflow gerenciado) | os serviços enviam traces; o GitHub Actions grava as métricas |

## Containers

O repositório tem um `Dockerfile` em dois estágios: o build do PWA em Node e a API em Python 3.12. Ele aceita os perfis `light` e `full`. O CI faz o build da imagem `light` a cada push, o que garante que ela continua montável. O próprio Dockerfile confere que o perfil abre.

**Por que o RAG completo roda no systemd, e não num container gerenciado?**

- **Memória e modelos:** o perfil completo carrega o E5 e o reranker (~940 MB) e o índice Chroma. Numa VM de 4 GB, o processo direto evita a camada extra de memória e mantém o índice num disco persistente, sem rebaixar os modelos a cada nova versão.
- **Custo previsível:** um container gerenciado sempre ligado cobra por vCPU e memória o mês inteiro. Desligado, cada partida a frio recarrega os modelos (dezenas de segundos).
- **Deploy em segundos:** o CD troca só o código e o serviço reinicia em cerca de 10 s. Imagem nova só é necessária quando mudam as dependências.
- **Comparação real:** o Grupo 04 publica o RUmo com Docker + Watchtower numa VM. Funciona bem, mas exige reconstruir uma imagem-base pesada (PyTorch, modelos e índice) a cada mudança de dependência.

## Pipeline de CI/CD

```mermaid
flowchart LR
  P[push / PR] --> CI
  subgraph CI[CI · todo push]
    T["testes 3.12 e 3.13 + lint"]
    D["catálogo × chunks × gabarito"]
    R["portão de recuperação<br/>hit@5 · recall · MRR"]
    F["PWA: typecheck, testes, build"]
    I["imagem Docker light"]
    S["segredos e dependências"]
  end
  CI -->|verde no main| CD
  subgraph CD[CD · VM Azure]
    K["SSH com chave restrita<br/>ao script de deploy"] --> V["checkout do commit ·<br/>pip e índice só se mudarem"]
    V --> H{"/health com<br/>o commit novo?"}
    H -->|sim| SM["smoke test<br/>5 perguntas"]
    H -->|não| RB["rollback automático"]
  end
```

- **CI** (`ci.yml`): não gasta cota do Gemini. O **portão de recuperação** roda a busca real (BM25) nas perguntas anotadas e reprova se piorar em relação à linha de base (`avaliacao/limiares_ci.json`).
- **CD** (`cd.yml`): a chave do GitHub só consegue rodar o script de deploy na VM (`command=`, `restrict`). O script refaz o índice só se o `06_conferir.py` reprovar, espera o `/api/v1/health` informar o commit (`codeVersion`) e volta ao estado anterior se algo falhar.
- **Avaliação e drift** (`avaliacao-online.yml`): toda segunda. Mais detalhes em [Logs e monitoramento](monitoramento.md).
- **Saúde** (`saude.yml`): a cada 30 min, abre uma issue de alerta quando um serviço cai.
- **Coleta:** CI próprio com build do frontend, testes, auditoria de dependências e busca de segredos.

## Custos

Preços oficiais da [API de preços do Azure](https://prices.azure.com/api/retail/prices) (Linux, sob demanda) e custo do Gemini medido nos traces reais.

| Item | Custo | Observação |
|---|---|---|
| VM do RAG (`B2als_v2`, North Central US) | US$ 0,0376/h ≈ **US$ 27/mês** | ligada o mês inteiro |
| Gemini (`gemini-3.5-flash-lite`) | **US$ 0,0012 por pergunta** ≈ US$ 1,18 por mil | medido: US$ 0,067 em 57 perguntas na semana |
| Render (Coleta e reserva light) | US$ 0 | plano gratuito; dorme sem uso |
| Supabase | US$ 0 | plano gratuito |
| Databricks (MLflow) | US$ 0 | edição gratuita |
| GitHub Actions | US$ 0 | repositórios públicos |
| **Total** | **≈ US$ 27/mês + US$ 1,18 por mil perguntas** | |

Para comparar, o RUmo (Grupo 04) roda numa `B2s_v2` em Chile Central (US$ 0,116/h ≈ US$ 85/mês) e gasta cerca de US$ 0,0004 por pergunta com o `gpt-oss-20b` na Groq.

## Construir ou comprar

| Peça | Decisão | Alternativa considerada | Por quê |
|---|---|---|---|
| **LLM** | **comprar** (Gemini por API) | hospedar um modelo aberto | uma VM com GPU custa muito mais que a cota usada; a API cobra só o uso (US$ 0,0012 por pergunta) |
| **Busca e índice** | **construir** (Chroma + BM25 + reranker na VM) | Azure AI Search Basic, US$ 0,101/h ≈ **US$ 74/mês** só para a busca | a VM inteira (busca, reranker e API) custa US$ 27/mês; o corpus tem 453 trechos e cabe com folga |
| **Embeddings** | **construir** (E5 local, revisão fixa) | embeddings por API | sem custo por consulta, sem mandar o texto para fora e com resultado reprodutível |
| **Observabilidade** | **comprar** (MLflow gerenciado no Databricks, gratuito) | MLflow próprio na VM | sem servidor nem banco para manter; a equipe acessa pelo navegador |
| **Banco e login** | **comprar** (Supabase) | Postgres e autenticação próprios | RLS e login Google prontos, no plano gratuito |
| **Hospedagem do RAG** | **construir** (VM + systemd + CD próprio) | container gerenciado | custo previsível e modelos sempre carregados (ver Containers) |
