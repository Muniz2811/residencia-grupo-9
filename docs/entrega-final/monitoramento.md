---
template: presentation.html
hide:
  - toc
---

# Logs e monitoramento (MLflow no Databricks)

Toda pergunta que passa pelo RAG completo vira um **trace**: uma árvore com cada etapa (busca, reranker, chamadas ao Gemini, decisões dos agentes), com duração, tokens e, quando autorizado, o texto. Avaliações e experimentos viram **runs** comparáveis. Tudo fica no **MLflow gerenciado do Databricks**, acessível pelo navegador.

<div class="rm-fluxo" data-final="monitoramento" data-cenario="0" tabindex="0" aria-label="Logs e monitoramento do RAG no MLflow do Databricks"></div>

## Como funciona o MLflow aqui

| Conceito do MLflow | O que é no nosso projeto | Onde fica |
|---|---|---|
| **Experimento** | Um “caderno” de registros de um assunto | `/Shared/fcte-campus-rag`, `/Shared/fcte-campus-avaliacao`, `/Shared/fcte-campus-experimentos`, `/Shared/fcte-campus-ci`; do RUmo, `/Shared/rumo-rag` e `/Shared/rumo-ci` |
| **Trace** | Uma pergunta respondida, do início ao fim | Experimento `fcte-campus-rag`, aba Traces |
| **Span** | Uma etapa dentro do trace (`busca`, `reranking`, `gemini.redator`, `revisor…`, `navegacao`, `grade.leitura`) | Árvore à esquerda de cada trace |
| **Tags** | Etiquetas para filtrar: `origem` (`site`, `coleta-fcte` ou `avaliacao`) e `modo` (`multiagente`, `convencional`, `navegacao`, `grade`) | Colunas da lista de traces |
| **Run** | Uma rodada de avaliação ou um braço de experimento, com métricas e arquivos | Experimentos de avaliação e de busca |

**Como os dados chegam:** o RAG instrumenta o código com spans OpenTelemetry (`rag/telemetria.py`) e o cliente MLflow envia em uma **fila assíncrona** por HTTPS, sem atrasar a resposta. A telemetria é **fail-open**: se o Databricks estiver fora ou sem credencial, ela se desliga sozinha e o RAG continua respondendo. Os testes automáticos não enviam nada.

**Privacidade:** por padrão o trace guarda tempos, contagens, decisões e tokens; a pergunta aparece como `{"omitido": true, "caracteres": 50}`. O texto só entra com `RAG_TRACE_CONTEUDO=1`, usado quando a equipe vai analisar respostas.

## Como usar o Databricks

1. **Experiments → /Shared/fcte-campus-rag → Traces:** cada linha é uma pergunta.
2. **Filtrar:** `tags.origem = 'coleta-fcte'` mostra só o que veio do app; `tags.modo = 'navegacao'` mostra pedidos de rota.
3. **Abrir um trace:** a linha do tempo mostra o que demorou (em geral, as chamadas ao Gemini); clicando numa etapa aparecem entradas, saídas, atributos `gen_ai.usage.*` e erros em vermelho.
4. **Comparar experimentos:** em `fcte-campus-experimentos`, marcar os braços e clicar em **Compare**.

## Logs que existem além do MLflow

| Registro | Conteúdo | Para quê |
|---|---|---|
| `data/execucoes/chat-<requestId>.json` | Pergunta, recuperação, prompt, versão da base, resposta e `traceId` | Auditoria local de cada execução |
| `data/execucoes/multiagent-*.json` | Plano, buscas, rascunhos, pareceres e estados do multiagente | Reproduzir decisões dos agentes |
| `/api/v1/health` | Fontes, trechos, perfil, modelo e assinatura da busca | Saber se o RAG está pronto e qual base usa |
| Logs do Render / Vercel | Erros, quedas do túnel, uso da reserva | Operação do deploy |
| `avaliacao/resultados/<rodada>/` | Gabarito, execuções, julgamentos e métricas | Fonte da verdade das avaliações (reimportadas como runs) |

## Custo e latência de cada pergunta

Cada chamada ao Gemini leva no span o modelo e o provedor (`mlflow.llm.model` e `mlflow.llm.provider`), e o MLflow calcula o **custo em dólares** pela tabela de preços dele: US$ 0,30 por milhão de tokens de entrada e US$ 2,50 por milhão de saída no `gemini-3.5-flash-lite`. Os tokens de raciocínio contam como saída, como o Google cobra. O custo de cada chamada é somado no trace (`mlflow.trace.cost`), ao lado do tempo e dos tokens.

## Acompanhamento automático (`fcte-campus-ci`)

Um trace mostra uma pergunta. As medidas agregadas ficam em runs gravados pelo GitHub Actions:

| Run | Quando | Métricas |
|---|---|---|
| `ci-recuperacao-<commit>` | a cada push no `main` | hit@5, recall e MRR da busca BM25 nas 26 perguntas com evidência anotada |
| `monitor-traces-<data>` | toda segunda | latência p50, p95 e p99 (geral, com Gemini e por modo), tokens e custo total e por pergunta do uso real, sem a avaliação |
| `online-<commit>` | toda segunda e depois de cada deploy | disponibilidade, rastreabilidade, fonte correta, recusa sem evidência e latência na API publicada |

Na semana de 3 a 10/12/2026: 57 perguntas com Gemini, latência **p50 15 s, p95 29,6 s e p99 32,9 s**, cerca de 2.500 tokens e **US$ 0,0012 por pergunta**, e **US$ 0,067 no total**. O mesmo acompanhamento roda para o RUmo em `rumo-ci`, com o preço do `gpt-oss-20b` na Groq.

## Alertas

| Alerta | Gatilho | Ação |
|---|---|---|
| **Saúde** (`saude.yml`, a cada 30 min) | RAG da VM, RUmo ou Coleta sem HTTP 200 em duas tentativas | abre uma issue `alerta` no GitHub, que notifica a equipe; fecha sozinha quando o serviço volta |
| **Drift** (avaliação semanal) | desvio acima dos limites na comparação com as semanas anteriores | abre ou comenta a issue “Drift detectado na avaliação semanal”, com o relatório |
| **Portão de recuperação** (CI) | hit@5, recall ou MRR abaixo da linha de base | o CI fica vermelho e o CD não publica |
| **Deploy** (CD) | `/api/v1/health` não sobe com o commit novo | a VM volta sozinha ao commit anterior e o workflow falha |

## Detecção de drift

Um RAG não tem modelo próprio treinado, mas o comportamento muda por três causas: o Gemini muda (o fornecedor atualiza o modelo), a base muda (fontes novas ou vencidas) e as perguntas mudam (o uso real). O `scripts/detectar_drift.py` compara a rodada da semana com a média das até 4 anteriores:

| Tipo de drift | Sinal | Limite |
|---|---|---|
| **Qualidade** (modelo ou base) | rastreabilidade, fonte correta, disponibilidade e recusa da avaliação online; hit@5, recall e MRR da busca | queda maior que 0,10 |
| **Desempenho** | latência p95 das perguntas com Gemini | alta maior que 50% |
| **Uso e custo** (perguntas diferentes) | tokens e custo por pergunta | alta maior que 50% |

A avaliação online usa um conjunto fixo de perguntas, então uma queda nela isola o drift do modelo ou da base, e não do tipo de pergunta. O drift das perguntas aparece em tokens por pergunta e na mistura de modos do resumo semanal.

## Atualização da base (o “retreino” de um RAG)

O RAG não é retreinado: a parte que envelhece é a **base**. A atualização é feita assim:

1. **Fontes:** o catálogo guarda data de coleta, revisão e validade de cada fonte. Trechos vencidos saem da busca sozinhos (`validade_ord`).
2. **Reindexar:** uma fonte nova ou atualizada passa por aquisição, extração e chunks (`01` a `04`); o deploy refaz o índice Chroma **só se** o `06_conferir.py` mostrar que ele não bate mais com os chunks.
3. **Segurança da mudança:** antes de publicar, o CI confere catálogo × chunks × gabarito (`conferir_dados_ci.py`) e o portão de recuperação barra a piora. Depois, a avaliação online confere a API no ar.
4. **Modelos:** o E5 e o reranker ficam com revisão fixa. Trocar o Gemini ou o E5 passa por `experimento_busca.py` e `avaliar_rag.py` antes de mudar o `rag.yaml`.

## Evidência real

Pergunta feita no Coleta em produção em **06/12/2026, 15:52**: “onde consigo cabines de estudo individual na fcte?” → trace com **19 spans**, **16,3 s**, `origem = coleta-fcte`, `modo = multiagente`. As 16 rodadas históricas de avaliação e experimento estão no Databricks como runs.
