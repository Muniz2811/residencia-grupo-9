# Demonstração da jornada completa

Esta página reúne **execuções reais** da solução integrada, na ordem em que o estudante as vive. Para ver cada uma animada passo a passo, use a [jornada animada](index.md).

## 1. Pergunta sobre o campus, pelo app em produção

**06/12/2026, 15:52 · Coleta FCTE no Render → túnel ngrok → RAG completo no notebook**

> **Estudante:** onde consigo cabines de estudo individual na fcte?
>
> **Guia:** Encontrei isto nos documentos de serviços e infraestrutura da FCTE: A Biblioteca do Campus Gama dispõe de espaço para estudo com cabines individuais. [1]
>
> **Fonte:** Biblioteca Campus Gama – BCE · Base curada FCTE · Grupo 09 · versão 2026-11-11 · `c_c8a0b710c3c50b09`

| Evidência | Valor |
|---|---|
| Caminho | PWA → orquestrador (Render) → `POST /perguntar` com Bearer → túnel → RAG completo |
| Modo | `multiagente` (Pesquisador → busca → Redator → Revisor) |
| Trace no Databricks | 19 spans · 16,3 s · `origem = coleta-fcte` |
| Integração das entregas | Fonte e chunk da **base da Entrega 2**; modo multiagente e parâmetros definidos pela **avaliação da Entrega 3** |

## 2. Localização com rota

**06/12/2026, 15:30 · pedido de navegação pelo contrato do Coleta**

> **Estudante:** banheiro mais próximo

| Evidência | Valor |
|---|---|
| Pedido | `contexto.navegacao = {operacao: listar, categoria: banheiro, predio_id: uac}` (sem GPS) |
| Resposta | Locais do inventário do mapa (prédio, andar, ambiente) em 16 ms |
| Trace | `modo = navegacao` · `origem = coleta-fcte` |
| No app | Botão “Me leva lá” abre a rota a pé no mapa 3D, com opção sem escadas |

## 3. Pergunta documental com várias evidências

**06/12/2026, 15:30**

> **Estudante:** Como faço para pegar livros emprestados na biblioteca?

Trace `modo = multiagente` com 16 spans e 13,4 s, com `origem = coleta-fcte`. No Databricks, a árvore do trace mostra cada etapa: planejamento, buscas, redação e revisão, com tempo e tokens.

## 4. Grade pelo comprovante (multimodal)

O estudante envia o **comprovante de matrícula do SIGAA** em PDF. O RAG recorta só as tabelas (sem nome nem matrícula), o Gemini transcreve as turmas, cada sala é ligada ao mapa, e o app monta a semana e salva na conta (`public.grades`). O comprovante usado no teste tinha cinco disciplinas; a correção do OCR (0 ↔ o em `FGA0083` e o cabeçalho cinza da grade) fez as cinco serem lidas.

## 5. RAG completo fora: a reserva entra

**06/12/2026 · túnel desligado**

> **Estudante:** Como funciona o empréstimo de livros na biblioteca?

O orquestrador não alcançou o túnel e repassou ao **RAG light no Vercel**. A parte voltou com `fallback: true`, `encontrou_base: true`: a pessoa recebeu a resposta normalmente. Health da reserva no mesmo dia:

```json
{"status":"ready","generationConfigured":true,"sources":57,"chunks":453,
 "model":"gemini-3.5-flash-lite","vectorStore":"supabase","retrievalProfile":"light",
 "retrievalMethod":"bm25","rerankerEnabled":false,"defaultAnswerMode":"convencional"}
```

## 6. Eventos do SIGAA no app

Os eventos de extensão com inscrição aberta no campus Gama aparecem sozinhos na aba Eventos, com prazo, vagas, resumo e link direto para a página pública de cada evento no SIGAA, e ganham pino no mapa (o auditório da FCTE fica na UAC). Cada leitura também grava o histórico em `public.eventos_sigaa`: em 02/12/2026, **4 eventos, 1.000 vagas e 302 inscrições aprovadas** no semestre 2026.2.

## Onde conferir

| O quê | Onde |
|---|---|
| Traces das perguntas | Databricks → Experiments → `/Shared/fcte-campus-rag` → Traces |
| Avaliações e experimentos | Databricks → `/Shared/fcte-campus-avaliacao` e `/Shared/fcte-campus-experimentos` |
| Código do RAG | [FCTE-Campus](https://github.com/Muniz2811/FCTE-Campus) |
| Código do app | [FcteMapping](https://github.com/Muniz2811/FcteMapping) |
