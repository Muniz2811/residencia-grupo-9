# Entrega 3 · LLM × RAG e RAG multiagente

<span class="selo selo--verde">Avaliado com chamadas reais</span>

Depois de construir o RAG (Entrega 2), medimos **se ele vale a pena**: o mesmo conjunto de perguntas foi respondido pelo Gemini sozinho e pelo nosso RAG, e depois comparamos o RAG convencional com um **fluxo multiagente** (Pesquisador → Redator → Revisor).

<div class="fcte-status-grid">
  <div class="fcte-status"><strong>12/12 × 4/12</strong><span>Perguntas cobertas: RAG × LLM isolada</span></div>
  <div class="fcte-status"><strong>46/46 fatos</strong><span>Corroborados pela base no RAG (LLM: 15/22, com 3 contraditos)</span></div>
  <div class="fcte-status"><strong>83% → 85%</strong><span>Recall do multiagente (+3 por subconsulta) contra 69% do convencional</span></div>
</div>

## O que cada documento mostra

| Documento | Pergunta respondida | Resultado principal |
|---|---|---|
| [LLM × RAG (semana 3)](llm-x-rag.md) | Vale usar RAG em vez de perguntar direto ao Gemini? | RAG cobriu 12/12 respondíveis (LLM 4/12), rastreabilidade 16/16 (LLM 0/9) e corrigiu 2/2 premissas erradas |
| [RAG multiagente](multiagente.md) | Vários agentes melhoram a resposta? | Em perguntas formais, empate de qualidade a ~1,8× o custo; em perguntas coloquiais, respondeu 3 que o RAG simples não respondia |
| [Experimentos de busca](../entrega-final/experimentos.md) | Quantos trechos por subconsulta? E o grafo? | Multiagente + 3 por subconsulta é o melhor braço; o grafo **piorou** e ficou desligado |

!!! info "Como os resultados viraram decisões"
    O multiagente com **3 trechos por subconsulta** virou o modo padrão do RAG completo; o deploy light (Vercel/Render) usa o convencional, que gasta menos chamadas ao Gemini. O grafo de conhecimento ficou implementado, mas **desligado**, porque reduziu o recall em todas as rodadas. Detalhes e tabelas na [Entrega final](../entrega-final/experimentos.md).
