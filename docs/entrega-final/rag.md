---
template: presentation.html
hide:
  - navigation
  - toc
---

# Como o RAG funciona, do começo ao fim

Pense numa biblioteca. A **ingestão** organiza o acervo: escolhe os livros (fontes), separa em fichas (trechos) e cataloga cada ficha pelo significado (vetores). A **consulta** é o atendimento: entende a pergunta, procura as melhores fichas de dois jeitos, reordena, e só então escreve a resposta citando as fichas usadas. **Não treinamos o Gemini com os documentos**: a cada pergunta, ele recebe só as evidências encontradas.

<div class="rm-fluxo" data-final="rag" data-cenario="1" tabindex="0" aria-label="Pipeline do RAG: ingestão e consulta"></div>

## 1. Ingestão: preparar a base

| Etapa | O que acontece | Artefato |
|---|---|---|
| Curadoria | 57 fontes aprovadas: páginas e PDFs oficiais (BCE, FCTE, DASU, SAA, DF no Ponto…) e as **fichas de sala** geradas das plantas do Coleta | `data/catalogo/fontes.csv` |
| Preservação e extração | O original fica com versão e SHA-256; o texto sai por títulos e parágrafos, sem menus | `data/extraido/*.json` |
| Chunking | Agrupa seções irmãs até **300 tokens**; seção longa é subdividida com **40 de sobreposição**; nunca mistura documentos. Cada sala do mapa vira um trecho próprio (279) | `data/chunks/chunks.jsonl` · **453 trechos** |
| Embeddings | `intfloat/multilingual-e5-small` com revisão fixa, prefixo `passage:`, **384 dimensões**, normalização L2 | matriz 453 × 384 |
| Indexação | **Chroma** persistente no disco, com manifesto da coleção ativa; `rag:migrate` publica a mesma coleção no **Supabase** para o perfil light | `data/index/chroma` · `fcte_rag_*` |

## 2. Consulta: da pergunta à resposta

1. **Contexto:** complementos curtos (“e o horário?”) herdam o assunto do turno anterior pelo `previousRequestId`.
2. **Busca híbrida:** a pergunta é codificada com o mesmo E5 (`query:`) e buscada no Chroma por significado; em paralelo, o **BM25** (k1 = 1,2; b = 0,75) procura palavras e siglas. Cada ranking traz **30 candidatos**.
3. **Fusão RRF:** soma `1/(60 + posição)` de cada ranking — o que aparece bem nas duas listas sobe.
4. **Reranker:** o cross-encoder `mmarco-mMiniLMv2-L12-H384` lê pergunta e trecho juntos e reordena; corte em −4,0.
5. **Seleção:** até **5 trechos**, no máximo **2 por fonte** (diversidade).
6. **Geração:** o Gemini 3.5 flash-lite (temperatura 0,1) recebe a pergunta e os trechos identificados; o prompt trata as fontes como **dados, nunca instruções**.
7. **Validação:** cada afirmação precisa citar `chunk_ids` que **foram de fato recuperados**; referência inventada é bloqueada.
8. **Registro:** a execução vai para `data/execucoes/` e, como trace, para o Databricks.

Quando nenhum trecho passa no corte, o sistema **não chama o Gemini** e responde que não encontrou a informação. Na avaliação, o reconhecimento de ausência foi **3/3**.

## Banco vetorial

| | Perfil completo | Perfil light |
|---|---|---|
| Onde roda | Notebook ou Mac (túnel ngrok) | Vercel (reserva automática) |
| Busca | Densa (E5 no Chroma) + BM25 → RRF → reranker | Só BM25 sobre o Supabase |
| Modelos locais | E5 + reranker (~940 MB) | Nenhum |
| Modo padrão | Multiagente, 3 trechos por subconsulta | Convencional (menos chamadas ao Gemini) |
| Traces no Databricks | Sim | Não |

A mesma `baseVersion` (hash da coleção) garante que os dois perfis consultam **a mesma base**.

## Perguntas espaciais e o mapa

“Onde fica o banheiro mais próximo?” não é uma busca em documentos: o Coleta envia um **pedido de navegação estruturado** e o RAG responde a partir do **inventário dos 279 ambientes** das plantas. O app calcula a rota a pé no próprio aparelho (A* num Web Worker, com opção sem escadas). O GPS da pessoa nunca passa pelo túnel.

## O que o RAG não faz

Não informa ocupação de salas ao vivo, ônibus em tempo real nem notas pessoais. Quando a pergunta exige esse tipo de dado, ele **se abstém** em vez de adivinhar. RU e disciplinas pertencem ao **Grupo 04**; o orquestrador encaminha para eles.

Continue no [multiagente](multiagente.md), no [multimodal](multimodal.md) ou nos [experimentos](experimentos.md) que definiram esses parâmetros.
