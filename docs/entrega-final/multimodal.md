---
template: presentation.html
hide:
  - toc
---

# Multimodal: texto, voz, foto e PDF

O estudante não precisa digitar tudo. O Coleta aceita **quatro tipos de entrada**, e cada uma segue um caminho próprio até virar informação útil, sempre com a privacidade tratada antes da IA.

<div class="rm-fluxo" data-final="multimodal" data-cenario="2" tabindex="0" aria-label="Entradas multimodais: texto, voz, foto e PDF"></div>

| Entrada | Como funciona | Modelo | Privacidade |
|---|---|---|---|
| **Texto** | Chat do guia → orquestrador → RAGs | Gemini (geração) | Só a pergunta e o histórico curto |
| **Voz** | Microfone pela Web Speech API; a transcrição segue como texto. Com “Respostas por voz”, o app lê a resposta | Reconhecimento e síntese do navegador | O áudio não vai para o servidor |
| **Foto do campus** | Coleta de dados de salas e espaços: a foto é analisada e a pessoa confere antes de salvar | Gemini visão (`/api/analyze`) | **Rostos (YuNet) e placas borrados no servidor antes de salvar e antes da IA**; consentimento obrigatório |
| **PDF ou print da grade** | Comprovante de matrícula do SIGAA vira a semana de aulas no app | OCR local + Gemini visão | Só os recortes das tabelas vão ao Gemini: **sem nome, matrícula nem código do documento**; o arquivo não é gravado |

## A leitura da grade em detalhe

```mermaid
flowchart LR
  A[PDF ou print<br/>até 8 MB] --> B{Tipo pelos bytes<br/>PDF · PNG · JPEG}
  B -- inválido --> E415[415 · mensagem clara]
  B --> C[PyMuPDF rasteriza<br/>Tesseract lê as linhas]
  C --> D[Seleciona só as linhas<br/>de turmas e da grade semanal]
  D --> R[Recorte sem dados pessoais]
  R --> G[Gemini visão<br/>transcreve em JSON]
  G --> V{Esquema válido?}
  V -- não --> E502[Leitura inválida · tentar de novo]
  V -- sim --> M[Liga cada sala ao mapa<br/>prédio · andar · ambiente]
  M --> S[App monta a semana<br/>e salva na conta]
```

- **Tolerância a OCR imperfeito:** o leitor aceita confusões comuns (0 ↔ o em `FGA0083`) e detecta a grade mesmo quando o cabeçalho cinza não é lido.
- **Saída validada:** turmas, dias (seg–sáb), horários `HH:MM`, locais e pendências passam por esquema Pydantic no RAG e de novo no Coleta.
- **Pendências explícitas:** turmas sem horário ou com sala “a definir” aparecem como avisos, não somem.

## Imagens no chat e nos eventos

A busca do mapa tem uma **câmera**. A pessoa diz o que fotografou, e a foto só vai à IA quando ela toca para ler. Antes de sair do aparelho para o Gemini, rostos e placas de carro são borrados; a foto não fica guardada e a localização não vai junto.

| Foto | O que a IA devolve | Quem confirma |
|---|---|---|
| **Cartaz de evento** (`POST /api/eventos/ler-cartaz`) | título, data, horário, local, link `https` e temas da lista do app, com avisos (data passada, fim antes do início, pedido de pagamento) | a pessoa confere no formulário; o evento ainda passa pela moderação antes de aparecer |
| **Placa de sala** (`POST /api/onde-estou`) | o texto das placas, ligado aos ambientes das plantas (prédio, andar, sala) | com um candidato só, o mapa abre na sala; com vários, a pessoa escolhe |
| **Bandeja do RU** (`POST /api/ru/bandeja`) | quais itens **do cardápio do dia** aparecem e o tamanho da porção | vira sugestão de marcas na avaliação, que a pessoa edita |

Em todos os casos a resposta passa por esquema Pydantic e por regras depois do modelo: nome fora do cardápio é descartado, tema fora da lista some, link sem `https` não entra. A sugestão da IA nunca vira fato confirmado sozinha.

As **fotos da coleta**, depois de revisadas por uma pessoa, também alimentam o chat: “onde tem tomada?” responde com os pontos em que a foto revisada mostrava o objeto, e obras ou bloqueios fotografados nos últimos 30 dias geram aviso quando uma rota passa perto deles.

Eventos de extensão também chegam sozinhos do **SIGAA** (lista pública), com link direto para a página do evento.
