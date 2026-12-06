# Tratamento de erros

A regra geral: **falhar de forma visível e útil**, sem inventar resposta e sem derrubar o resto do app. Cada camada tem um plano B.

```mermaid
flowchart TD
  P([Pergunta no Coleta]) --> O[Orquestrador]
  O --> T{Túnel do RAG completo}
  T -- responde --> OK([Resposta com fontes])
  T -- conexão recusada / 5xx --> V{Reserva: RAG light no Vercel}
  T -- 504 lendo documento --> M1[“Demorou demais, tente de novo”]
  V -- responde --> OK2([Resposta · fallback = true])
  V -- também fora --> M2[“Leitor indisponível agora” · outras partes seguem]
  O --> R{RUmo · Grupo 04}
  R -- fora --> M3[Parte do RU indisponível · resto responde]
```

## Por camada

| Situação | Comportamento | Onde |
|---|---|---|
| Túnel do RAG completo desligado | Troca automática para o RAG light no Vercel; a parte volta marcada `fallback: true` | Orquestrador do Coleta |
| RAG completo demorou (504) | **Não** troca para a reserva (outra espera não ajuda); mensagem para tentar de novo | Orquestrador do Coleta |
| Um dos domínios falha (RUmo, transporte) | Só aquela parte fica indisponível; as outras respondem normalmente | Orquestrador do Coleta |
| Gemini sobrecarregado (503) | Retentativas com espera; no light, modo convencional (menos chamadas) | RAG |
| Nenhum trecho relevante | **Abstenção**: o Gemini nem é chamado | RAG |
| Afirmação cita trecho não recuperado | Citação bloqueada; resposta não é publicada como fundamentada | RAG (validação) |
| Revisor recusa duas vezes | Abstenção `nao_aprovado_apos_correcao` | RAG multiagente |
| Muitas perguntas ao mesmo tempo | HTTP 429 com `Retry-After`; vaga de concorrência sempre liberada | RAG e Coleta (limites por IP) |
| Token ausente ou errado | HTTP 401 sem detalhes; tentativas inválidas limitadas por IP | RAG |
| Arquivo inválido na grade | 413 (> 8 MB), 415 (não é PDF/PNG/JPEG), 422 (vazio), 502 (leitura fora do esquema) | Coleta e RAG |
| Databricks fora ou sem credencial | Telemetria se desliga sozinha (fail-open); o RAG segue respondendo | RAG |
| Supabase fora | Histórico `eventos_sigaa` não grava; app segue com a lista em memória | Coleta |
| SIGAA fora ou mudou o layout | Mantém a última leitura boa; tenta de novo em 15 min | Coleta |
| Sem internet no celular | Service worker serve mapa, rotas, grade e último cardápio salvos | PWA |
| Erro na interface do site do RAG | `AppErrorBoundary` mostra mensagem em vez de tela branca | Site FCTE Campus |

## Mensagens para o estudante

As mensagens dizem **o que aconteceu e o que fazer**, sem jargão: “O leitor está ocupado com outro comprovante. Tente de novo em instantes.” ou “Não encontrei essa informação nos documentos do campus.” Detalhes técnicos ficam no log e no trace, nunca na tela.
