---
template: presentation.html
hide:
  - navigation
  - toc
---

# Entrega final · Aplicação funcional de ponta a ponta

<span class="selo selo--verde">Em produção · demonstrada com traces reais</span>

O **Coleta FCTE** é o app do campus (mapa 3D, rotas, RU, eventos, grade e o guia que conversa). Quando a pergunta é sobre o campus, ele chama o **RAG do Grupo 09 (FCTE Campus)**: busca híbrida, reranker, multiagente e Gemini, com fontes conferidas. Cada etapa fica registrada no **MLflow do Databricks**.

<div class="fcte-status-grid">
  <div class="fcte-status"><strong>57 fontes · 453 trechos</strong><span>Base curada + 279 salas do mapa, em Chroma e Supabase</span></div>
  <div class="fcte-status"><strong>4 entradas</strong><span>Texto, voz, foto e PDF/print (multimodal)</span></div>
  <div class="fcte-status"><strong>19 etapas por pergunta</strong><span>Trace real do Coleta → RAG no Databricks (06/12)</span></div>
</div>

## A jornada completa, animada

Escolha um cenário e clique em **▶ Reproduzir** (ou avance com **▶|**). Cada passo acende quem está agindo, anima a seta e mostra os dados trocados. Os cenários reproduzem execuções reais; a página não chama os serviços.

<div class="rm-fluxo" data-final="jornada" data-cenario="0" tabindex="0" aria-label="Jornada completa do usuário no Coleta FCTE e no RAG do Grupo 09"></div>

## Correspondência com o enunciado

| Exigência | O que entregamos | Onde conferir |
|---|---|---|
| **Interface** | PWA Coleta FCTE (celular): mapa 3D, chat do guia, grade, eventos; e o site FCTE Campus com o chat e o painel de avaliação | [Arquitetura](arquitetura.md) |
| **Pipeline RAG** | Ingestão (catálogo → extração → chunking → E5) e consulta (E5 + BM25 → RRF → reranker → Gemini → validação de citações) | [Como o RAG funciona](rag.md) |
| **Banco vetorial** | Chroma persistente (perfil completo) e a mesma coleção no Supabase (perfil light) | [Como o RAG funciona](rag.md#banco-vetorial) |
| **Integração com LLM** | Gemini 3.5 flash-lite para gerar, planejar, revisar e ler imagens; LLM roteador no orquestrador | [Arquitetura](arquitetura.md#stack-tecnologica) |
| **Workflow multiagente multimodal** | Orquestrador entre domínios + Pesquisador/Redator/Revisor no RAG; entradas de texto, voz, foto e PDF | [Multiagente](multiagente.md) · [Multimodal](multimodal.md) |
| **Logs de monitoramento** | Traces OpenTelemetry/MLflow no Databricks (com origem e modo), logs por execução, avaliações e experimentos como runs | [Monitoramento](monitoramento.md) |
| **Tratamento de erros** | Reserva automática (túnel → Vercel), retentativas no Gemini, abstenção, limites e mensagens claras | [Erros](erros.md) |
| **Arquitetura de alto nível** | Diagramas da solução, dos deploys e dos fluxos | [Arquitetura](arquitetura.md) |
| **Stack tecnológica** | Frontend, backend, IA, dados, observabilidade e hospedagem | [Arquitetura](arquitetura.md#stack-tecnologica) |
| **Execução e implantação** | Local, notebook/Mac com ngrok, Render, Vercel, Supabase e Databricks | [Executar e implantar](execucao.md) |
| **Jornada do usuário** | Da pergunta à resposta, com evidências e IDs reais | [Demonstração](demonstracao.md) |
| **Integração das entregas** | Base da Entrega 2, avaliação da Entrega 3 e decisões medidas em experimentos | [Experimentos e análise](experimentos.md) |

[Entender o RAG por dentro](rag.md){ .md-button .md-button--primary }
[Ver a demonstração](demonstracao.md){ .md-button }

!!! info "O que está implementado e onde"
    **Em produção:** o Coleta FCTE no Render, chamando o RAG completo pelo túnel ngrok (notebook ou Mac) e, se ele estiver fora, o RAG light no Vercel. **Também em produção:** contas e dados no Supabase, eventos do SIGAA e o RU pelo RUmo do Grupo 04. **Observabilidade:** traces e experimentos no Databricks. Os limites continuam valendo: o RAG não sabe ocupação de salas em tempo real nem horários de ônibus ao vivo, e quando não há evidência ele **se abstém**.
