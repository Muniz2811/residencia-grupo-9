---
template: presentation.html
hide:
  - navigation
  - toc
---

# Logs e monitoramento (MLflow no Databricks)

Toda pergunta que passa pelo RAG completo vira um **trace**: uma árvore com cada etapa (busca, reranker, chamadas ao Gemini, decisões dos agentes), com duração, tokens e, quando autorizado, o texto. Avaliações e experimentos viram **runs** comparáveis. Tudo fica no **MLflow gerenciado do Databricks**, acessível pelo navegador.

<div class="rm-fluxo" data-final="monitoramento" data-cenario="0" tabindex="0" aria-label="Logs e monitoramento do RAG no MLflow do Databricks"></div>

## Como funciona o MLflow aqui

| Conceito do MLflow | O que é no nosso projeto | Onde fica |
|---|---|---|
| **Experimento** | Um “caderno” de registros de um assunto | `/Shared/fcte-campus-rag`, `/Shared/fcte-campus-avaliacao`, `/Shared/fcte-campus-experimentos` |
| **Trace** | Uma pergunta respondida, do início ao fim | Experimento `fcte-campus-rag`, aba Traces |
| **Span** | Uma etapa dentro do trace (`busca`, `reranking`, `gemini.redator`, `revisor…`, `navegacao`, `grade.leitura`) | Árvore à esquerda de cada trace |
| **Tags** | Etiquetas para filtrar: `origem` (`site` ou `coleta-fcte`) e `modo` (`multiagente`, `convencional`, `navegacao`, `grade`) | Colunas da lista de traces |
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

## Evidência real

Pergunta feita no Coleta em produção em **06/12/2026, 15:52**: “onde consigo cabines de estudo individual na fcte?” → trace com **19 spans**, **16,3 s**, `origem = coleta-fcte`, `modo = multiagente`. As 16 rodadas históricas de avaliação e experimento estão no Databricks como runs.
