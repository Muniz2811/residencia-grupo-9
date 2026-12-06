---
template: presentation.html
hide:
  - navigation
  - toc
---

# Workflow multiagente

Há **dois níveis de agentes** trabalhando juntos:

1. **No Coleta (entre domínios):** o orquestrador decide *quem* responde — o RAG do Grupo 09 (campus), o RUmo do Grupo 04 (RU e disciplinas), o Google Maps (ônibus) ou uma conversa local (saudação, acolhimento). Uma pergunta pode ir para mais de um ao mesmo tempo.
2. **No RAG (dentro de uma resposta):** Pesquisador, Redator e Revisor dividem o trabalho de encontrar evidências, escrever e conferir.

<div class="rm-fluxo" data-final="multiagente" data-cenario="0" tabindex="0" aria-label="Workflow multiagente do RAG: Pesquisador, Redator e Revisor"></div>

## Nível 1 · Orquestrador do Coleta

```mermaid
flowchart LR
  P([Mensagem]) --> C{Conversa local?<br/>saudação, acolhimento, nome}
  C -- sim --> L[Resposta local do guia]
  C -- não --> R{Regras de domínio}
  R -->|ambíguo| LLM[LLM roteador<br/>classifica e reescreve]
  R --> D[Domínios escolhidos]
  LLM --> D
  D --> G09[RAG Grupo 09<br/>túnel → Vercel]
  D --> G04[RUmo · Grupo 04]
  D --> T[Ônibus · Google Maps]
  G09 & G04 & T --> J[Juntar partes<br/>+ fala curta do guia]
  J --> F([Resposta com fontes por domínio])
```

- **Regras primeiro, LLM depois:** perguntas óbvias não gastam chamada de modelo; o roteador só entra quando as regras não resolvem.
- **Acolhimento prioritário:** mensagens com sinais de risco recebem resposta de acolhimento (CVV 188) antes de qualquer outra rota.
- **Procedência preservada:** cada parte da resposta mantém a fonte do seu domínio; um grupo nunca completa a lacuna do outro.
- **O guia tem nome:** o pet escolhido no app (o Milton por padrão) se apresenta com o próprio nome; o orquestrador ajusta as frases prontas.

## Nível 2 · Pesquisador, Redator e Revisor

| Agente | O que faz | Saída |
|---|---|---|
| **Pesquisador** | Uma chamada ao Gemini reescreve a pergunta em **1 a 3 subconsultas** no vocabulário dos documentos; cada uma roda a busca híbrida completa e traz até **3 trechos** | Evidências mescladas (até 5, máx. 2 por fonte) |
| **Redator** | Escreve a resposta como afirmações, cada uma com os `chunk_ids` que a sustentam | Rascunho com citações |
| **Validação (código, sem LLM)** | Recusa qualquer `chunk_id` que não esteja no contexto recuperado | Bloqueio de citação inventada |
| **Revisor** | Confere completude e suporte: `aprovar`, `corrigir` (uma única vez) ou `insuficiente` | Resposta final ou abstenção |

**Orçamento por pergunta:** até 3 buscas, 5 chamadas ao Gemini e 240 s. Um semáforo limita execuções simultâneas (cota do Gemini e memória); o excedente recebe HTTP 429. Toda decisão vai para o log por `requestId` e para o trace no Databricks.

## O que a medição mostrou

| Comparação | Resultado | Fonte |
|---|---|---|
| Recall da busca (26 perguntas) | Convencional **69%** · Multiagente **83%** · Multiagente + 3 por subconsulta **85%** | [Experimentos](experimentos.md) |
| Perguntas formais | Mesma qualidade do RAG convencional, ~1,8× tempo e tokens | [Relatório multiagente](../entrega-3/multiagente.md) |
| Perguntas coloquiais | Respondeu 3 que o convencional não respondia (passar mal, ansiedade, CAPES) | [Relatório multiagente](../entrega-3/multiagente.md) |
| Onde está o ganho | Na **reformulação das subconsultas** do Pesquisador; o Revisor não fez correções em 16 perguntas reais | [Relatório multiagente](../entrega-3/multiagente.md) |

**Decisão:** multiagente com 3 trechos por subconsulta é o **padrão do RAG completo**. No perfil light, o padrão é o convencional, que gasta menos chamadas quando o Gemini está sobrecarregado.
