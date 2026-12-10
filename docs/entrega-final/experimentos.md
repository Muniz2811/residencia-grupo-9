# Experimentos e análise

Cada mudança no RAG passou por medição antes de virar padrão. São três famílias de experimentos, todas com resultados guardados em `avaliacao/resultados/` e reimportados como runs no Databricks.

## 1. LLM isolada × RAG (Entrega 3)

O Gemini sozinho e o nosso RAG responderam as mesmas **15 perguntas** (12 respondíveis, 2 com premissa errada embutida, 3 sem dado disponível), em 12/11/2026.

| Critério | LLM isolada | RAG |
|---|---:|---:|
| Perguntas respondíveis cobertas | 4/12 (33%) | **12/12 (100%)** |
| Fatos corroborados pela base | 15/22 (68%) | **46/46 (100%)** |
| Fatos contraditos pela base | 3 | **0** |
| Correção de premissas erradas | 1/2 | **2/2** |
| Reconhecimento de ausência | 3/3 | 3/3 |
| Rastreabilidade das citações | 0/9 | **16/16** |
| Hit@5 · MRR@5 | — | 12/12 · 0,93 |
| Precisão dos trechos selecionados | — | 16/58 (28%) |

**Leitura:** o RAG elimina invenção (LEMA, UAC e serviços com nomes errados na LLM) e torna cada afirmação rastreável. O ponto fraco é a **precisão do contexto**: muitos trechos são só “do tema”. Isso motivou o reranker e os experimentos de busca. [Relatório completo](../entrega-3/llm-x-rag.md).

## 2. Gemini isolado × RAG × multiagente

Duas rodadas de 8 perguntas cada (18/11/2026): uma de **perguntas formais** e uma **coloquial** (vocabulário diferente do dos documentos, de propósito).

| Medida | Gemini isolado | RAG | Multiagente |
|---|---:|---:|---:|
| Latência mediana (formais) | 10,7 s | 9,3 s | 16,3 s |
| Tokens (8 respostas formais) | 2.502 | 18.743 | 34.054 |
| Latência mediana (coloquiais) | 8,5 s | 9,4 s | 30,9 s |
| Coloquiais respondidas a mais | — | — | +3 (passar mal, ansiedade, CAPES) |

**Leitura:** nas formais, empate de qualidade entre RAG e multiagente; nas coloquiais, o multiagente acha o que o RAG simples não acha, porque o Pesquisador **reformula** a pergunta. O Gemini isolado inventou serviços nos dois conjuntos. [Relatório completo](../entrega-3/multiagente.md).

## 3. Experimentos de busca (braços)

**26 perguntas** com o trecho certo anotado (32 evidências). Relevância automática: mesma fonte e ≥ 60% das palavras do trecho esperado. Rodada mais recente, já com a base atual (57 fontes, 453 trechos), em 02/12/2026:

| Braço | Hit (≥ 1 evidência) | Recall | Evidências | Trechos | Tempo médio |
|---|---:|---:|---:|---:|---:|
| Convencional | 73% | 69% | 20/32 | 3,7 | 3,5 s |
| Convencional + grafo | 73% | 67% | 20/32 | 3,7 | 4,9 s |
| Multiagente | 88% | 83% | 24/32 | 5,0 | 7,5 s |
| **Multiagente + 3 por subconsulta** | **88%** | **85%** | **25/32** | 6,0 | 10,5 s |
| Multiagente + 3/sub + grafo | 85% | 81% | 24/32 | 6,1 | 25,1 s |

As três rodadas apontam na mesma direção:

| Rodada | Convencional | Multiagente | Multi + 3/sub | Multi + 3/sub + grafo |
|---|---:|---:|---:|---:|
| 01/12 22:14 (base anterior) | 67% | 79% | 81% | 79% |
| 02/12 12:31 | 65% | 73%¹ | 79% | 79% |
| 02/12 13:22 (base atual) | 69% | 83% | **85%** | 81% |

¹ O Gemini estava sobrecarregado nessa rodada (52 s de média no braço multiagente simples).

**Leitura:**

- **O multiagente ganha do convencional:** +14 a +16 pontos de recall, à custa de ~2× o tempo.
- **3 trechos por subconsulta é o melhor braço.**
- **O grafo de conhecimento piora** o recall nos dois modos e deixa mais lento. Por isso ficou implementado, mas **desligado** (`busca.grafo.ativo: false`).
- **Perguntas de localização** ficam em até 50% na busca documental. Faz sentido: elas são respondidas pelo **inventário do mapa**, não pela busca nos documentos.

## Resultados × metas de sucesso

As metas foram registradas no gabarito **antes** das chamadas (`avaliacao/gabarito.json`, `metas_piloto`). Os números de produção vêm do acompanhamento automático (`fcte-campus-ci`).

| Meta | Alvo | Resultado | Situação |
|---|---:|---|:---:|
| Hit@5 (evidência entre os 5 trechos) | ≥ 0,80 | 12/12 (Entrega 3); 88% no multiagente com a base atual | ✅ |
| Fundamentação (fatos corroborados pela base) | ≥ 0,95 | 46/46 (100%) | ✅ |
| Rastreabilidade das citações | 1,0 | 16/16 na avaliação; 1,0 na avaliação online em produção | ✅ |
| Reconhecimento de ausência | 1,0 | 3/3 | ✅ |
| Precisão dos trechos (respondíveis) | ≥ 0,50 | 28% antes do reranker | ❌ motivou o reranker e os experimentos de busca |

**Limitações em produção:** a latência das perguntas com Gemini tem **p95 de ~30 s** (multiagente com várias chamadas e reranker na CPU), e perguntas coloquiais ainda recuperam menos que as formais (hit de 38% no conjunto coloquial do portão BM25). O custo ficou em US$ 0,0012 por pergunta.

## Decisões tomadas a partir dos números

| Decisão | Evidência |
|---|---|
| Usar RAG, nunca a LLM isolada | Experimento 1: 0 fatos contraditos e 16/16 rastreáveis |
| Reranker no perfil completo | Precisão de contexto baixa no experimento 1 |
| Multiagente com 3 por subconsulta como padrão do completo | Experimento 3: melhor recall (85%) |
| Convencional como padrão do light | Experimento 2: multiagente ~1,8–3,3× mais tempo e tokens, mais exposto a 503 do Gemini |
| Grafo desligado | Experimento 3: piora em todas as rodadas |
| Salas do mapa como trechos próprios (279 fichas) | Perguntas “onde fica a I10” sem resposta antes da inclusão |

## Como reproduzir

```bash
cd backend
python scripts/avaliar_rag.py executar --mlflow         # rodada com gabarito (15 perguntas)
python scripts/experimento_busca.py                     # braços de busca (26 perguntas)
python scripts/comparar_tres_modos.py --conjunto conferencia
python scripts/reimportar_mlflow.py                     # sobe rodadas antigas para o MLflow
```

Com `MLFLOW_TRACKING_URI=databricks` no `backend/.env`, os resultados vão direto para os experimentos do Databricks.
