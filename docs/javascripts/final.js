/* Diagramas animados da Entrega final. Mesmo visual e controles de visao.js (cenários,
   ▶ Reproduzir, ▶|, tela cheia, pacotes nas setas), mas genérico: cada diagrama é um objeto
   em FLUXOS e as setas são calculadas entre as caixas. Uso numa página:
   <div class="rm-fluxo" data-final="jornada" data-cenario="0" tabindex="0"></div> */
(function () {
  "use strict";
  var reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var NS = "http://www.w3.org/2000/svg";
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* ---------- dados ---------- */
  var QUEM = { g09: "RAG do Grupo 09", comum: "Coleta FCTE", g04: "Serviço externo" };

  var FLUXOS = {
    /* 1 · Jornada completa: do celular à resposta, com todos os componentes */
    jornada: {
      rotulo: "Jornada completa no Coleta FCTE",
      grupos: [
        [8, 250, 380, 250, "comum", "Interface · PWA no celular"],
        [396, 150, 200, 420, "comum", "Coleta · Render"],
        [626, 8, 570, 340, "g09", "RAG do Grupo 09 · FCTE Campus"],
        [626, 372, 570, 320, "g04", "Serviços externos e dados"]
      ],
      legenda: ["setas acesas: etapa em execução", "bolinha amarela: dados em trânsito"],
      nos: {
        usuario: [20, 330, 150, 84, "Estudante", "texto, voz, foto ou PDF", "comum"],
        pwa: [200, 330, 175, 84, "PWA Coleta FCTE", "mapa 3D · chat · grade", "comum"],
        orq: [410, 210, 172, 84, "Orquestrador", "POST /api/chat", "comum"],
        rot: [410, 430, 172, 84, "Roteador", "regras + LLM", "comum"],
        tunel: [642, 58, 165, 76, "Túnel ngrok", "Bearer · origem coleta", "g09"],
        rag: [825, 58, 170, 76, "RAG completo", "notebook ou Mac", "g09"],
        gemini: [1012, 58, 168, 76, "Gemini", "texto e visão", "g09"],
        vercel: [642, 214, 165, 76, "RAG light", "Vercel · reserva", "g09"],
        mapa: [825, 214, 170, 76, "Inventário do mapa", "279 ambientes", "g09"],
        dbx: [1012, 214, 168, 76, "Databricks", "MLflow · traces", "g09"],
        rumo: [642, 420, 165, 70, "RUmo · Grupo 04", "RU e disciplinas", "g04"],
        sigaa: [825, 420, 170, 70, "SIGAA", "eventos de extensão", "g04"],
        maps: [642, 560, 165, 70, "Google Maps", "ônibus até a FCTE", "g04"],
        supa: [825, 560, 170, 70, "Supabase", "contas · grades · eventos", "g04"]
      },
      arestas: {
        up: ["usuario", "pwa"], pu: ["pwa", "usuario"], po: ["pwa", "orq"], op: ["orq", "pwa"],
        or: ["orq", "rot"], ro: ["rot", "orq"],
        ot: ["orq", "tunel", "g09"], to: ["tunel", "orq", "g09"], tr: ["tunel", "rag", "g09"], rt: ["rag", "tunel", "g09"],
        rg: ["rag", "gemini", "g09"], gr: ["gemini", "rag", "g09"], rm: ["rag", "mapa", "g09"],
        rd: ["rag", "dbx", "g09", [[910, 134], [910, 174], [1096, 174], [1096, 214]]],
        ov: ["orq", "vercel", "g09"], vo: ["vercel", "orq", "g09"],
        oru: ["orq", "rumo"], ruo: ["rumo", "orq"], om: ["orq", "maps"],
        osg: ["orq", "sigaa", null, [[582, 252], [612, 252], [612, 360], [960, 360], [960, 420]]],
        os: ["orq", "supa", null, [[582, 252], [612, 252], [612, 525], [910, 525], [910, 560]]],
        ps: ["pwa", "supa", null, [[330, 414], [330, 664], [910, 664], [910, 630]]]
      },
      cenarios: [
        { nome: "1 · Pergunta documental", pergunta: "“Onde consigo cabines de estudo individual na FCTE?” · trace real de 06/12, 15:52", passos: [
          { nos: ["usuario", "pwa"], arestas: ["up"], quem: "comum", titulo: "A pergunta entra pelo chat do guia", texto: "O estudante digita (ou fala, pelo microfone) no chat do Milton, o guia do app. O PWA envia a mensagem, o histórico curto e o pet escolhido.", carga: "POST /api/chat\n{\"mensagem\": \"onde consigo cabines de estudo individual na fcte?\", \"guia\": \"bia\"}" },
          { nos: ["orq", "rot"], arestas: ["po", "or"], quem: "comum", titulo: "O orquestrador decide quem responde", texto: "Primeiro regras (saudação, acolhimento, ônibus, RU); se não resolverem, um LLM roteador classifica o domínio. Aqui: serviços do campus → Grupo 09.", carga: "rotas = {\"grupo09\": \"cabines de estudo individual na biblioteca da FCTE\"}" },
          { nos: ["tunel"], arestas: ["ro", "ot"], quem: "g09", titulo: "Vai ao RAG completo pelo túnel", texto: "G09_API_URL aponta para o domínio ngrok. O token Bearer autentica; a API marca o trace com origem = coleta-fcte.", carga: "POST https://…ngrok-free.dev/perguntar\nAuthorization: Bearer ****" },
          { nos: ["rag", "gemini"], arestas: ["tr", "rg", "gr"], quem: "g09", titulo: "Multiagente: planejar, buscar, redigir, revisar", texto: "O pesquisador quebra a pergunta em subconsultas, a busca híbrida + reranker traz 3 trechos por subconsulta, o redator escreve com chunk_ids e o revisor aprova.", carga: "modo = multiagente · 19 etapas (spans) · 16,3 s" },
          { nos: ["dbx"], arestas: ["rd"], quem: "g09", titulo: "Cada etapa vira um trace", texto: "Em segundo plano (fila assíncrona), o RAG envia o trace ao experimento /Shared/fcte-campus-rag do Databricks, sem atrasar a resposta.", carga: "tags: origem=coleta-fcte · modo=multiagente" },
          { nos: ["orq", "pwa", "usuario"], arestas: ["rt", "to", "op", "pu"], quem: "comum", titulo: "Resposta com fonte verificável", texto: "O orquestrador junta a fala curta do guia e o cartão do Grupo 09 com a fonte citada, versão e trecho.", carga: "A Biblioteca do Campus Gama dispõe de espaço para estudo com cabines individuais. [1]\nFonte: Biblioteca Campus Gama – BCE · versão 2026-11-11" }
        ]},
        { nome: "2 · Onde fica / rota", pergunta: "“Qual o banheiro mais próximo?” · navegação pelo mapa", passos: [
          { nos: ["usuario", "pwa"], arestas: ["up"], quem: "comum", titulo: "Pedido espacial", texto: "O chat reconhece uma intenção de localização (proximidade). O app pede a origem: GPS só após o clique, ou prédio/andar escolhidos.", carga: "operacao = proximidade · categoria = banheiro" },
          { nos: ["orq", "tunel"], arestas: ["po", "ot"], quem: "g09", titulo: "Contrato de navegação", texto: "O orquestrador envia o pedido estruturado (sem coordenadas do usuário) ao RAG, que consulta o inventário do mapa, não os documentos.", carga: "contexto.navegacao = {operacao, categoria, predio_id}" },
          { nos: ["rag", "mapa"], arestas: ["tr", "rm"], quem: "g09", titulo: "Inventário dos prédios", texto: "279 ambientes nomeados das plantas do Coleta (UAC, UED, LDTEA, RU…). A resposta traz prédio, andar e ID do ambiente.", carga: "locais: [{predio: UAC, andar: Térreo, ambiente_id: T-0xx}]" },
          { nos: ["pwa", "usuario"], arestas: ["to", "op", "pu"], quem: "comum", titulo: "Rota no mapa 3D", texto: "O app calcula a rota a pé (A* num Web Worker, com opção sem escadas) e o pet anda pela linha até a porta da sala.", carga: "“Me leva lá” → #rota=origem|uac/T-0xx" }
        ]},
        { nome: "3 · Grade por PDF (multimodal)", pergunta: "Comprovante de matrícula do SIGAA em PDF ou print", passos: [
          { nos: ["usuario", "pwa"], arestas: ["up"], quem: "comum", titulo: "Envia o comprovante", texto: "Na tela da grade: “Foto ou print” ou “Enviar documento”. Foto do iPhone (HEIC) vira JPEG no próprio navegador.", carga: "POST /api/grade/importar (multipart, até 8 MB)" },
          { nos: ["orq", "tunel"], arestas: ["po", "ot"], quem: "comum", titulo: "O orquestrador só repassa", texto: "Confere tipo pelos bytes (PDF/PNG/JPEG) e tamanho; o arquivo não é gravado nem vai para log.", carga: "POST /api/v1/grade/consultar · Bearer" },
          { nos: ["rag", "gemini"], arestas: ["tr", "rg", "gr"], quem: "g09", titulo: "OCR local + Gemini visão", texto: "Tesseract/PyMuPDF acham as linhas das tabelas e recortam só elas (sem nome nem matrícula); o Gemini transcreve os recortes em JSON.", carga: "turmas: FGA0083 · seg/qua 08:00–09:50 · FCTE - I2" },
          { nos: ["rag", "mapa"], arestas: ["rm"], quem: "g09", titulo: "Sala ligada ao mapa", texto: "Cada local declarado (I2, S10…) é procurado no inventário: prédio, andar e ambiente.", carga: "localizacoes: [{predio: UAC, ambienteId: T-001, precisao: ambiente}]" },
          { nos: ["pwa", "supa"], arestas: ["to", "op", "ps"], quem: "comum", titulo: "Semana pronta e salva", texto: "O app monta as aulas da semana, avisa o que ficou sem horário ou sem sala e salva no aparelho e, com conta, na tabela grades (RLS do dono).", carga: "public.grades · origem = comprovante" }
        ]},
        { nome: "4 · RU (Grupo 04)", pergunta: "“Quanto custa o almoço no RU?”", passos: [
          { nos: ["usuario", "pwa", "orq"], arestas: ["up", "po"], quem: "comum", titulo: "Assunto de outro grupo", texto: "RU e disciplinas pertencem ao RUmo, do Grupo 04. O roteador separa o domínio.", carga: "rotas = {\"grupo04\": \"preço do almoço no RU\"}" },
          { nos: ["rumo"], arestas: ["or", "ro", "oru"], quem: "g04", titulo: "Mesmo contrato, outro RAG", texto: "O orquestrador chama a API do RUmo com o contrato comum (/perguntar) e o token do serviço dele.", carga: "POST rumo-api/perguntar" },
          { nos: ["orq", "pwa", "usuario"], arestas: ["ruo", "op", "pu"], quem: "comum", titulo: "Resposta com a fonte do Grupo 04", texto: "Cada parte mantém sua procedência. Perguntas de cardápio ganham o prato do dia desenhado e o atalho “Como chegar ao RU”.", carga: null }
        ]},
        { nome: "5 · Túnel fora do ar", pergunta: "O notebook/Mac está desligado", passos: [
          { nos: ["orq", "tunel"], arestas: ["ot"], quem: "g09", titulo: "Tentativa no RAG completo", texto: "Conexão recusada ou 5xx no túnel. Se o RAG só demorou (504 lendo documento), não troca: outra espera não ajuda.", carga: "grupo09: indisponivel · http 503" },
          { nos: ["vercel", "gemini"], arestas: ["ov"], quem: "g09", titulo: "Reserva: RAG light no Vercel", texto: "G09_FALLBACK_URL. Mesmo código e contrato, perfil light: BM25 sobre o índice no Supabase, sem modelos locais. Função serverless de até 300 s.", carga: "perfil = light · busca = bm25 · índice = supabase" },
          { nos: ["orq", "pwa"], arestas: ["vo", "op"], quem: "comum", titulo: "A pessoa recebe a resposta", texto: "A parte volta marcada fallback = true. Sem traces: só o RAG completo envia ao Databricks.", carga: "{\"grupo\": \"grupo09\", \"fallback\": true}" }
        ]}
      ]
    },

    /* 2 · O RAG por dentro: ingestão e consulta */
    rag: {
      rotulo: "Pipeline do RAG",
      grupos: [
        [8, 8, 1188, 200, "comum", "Ingestão · quando a base muda"],
        [8, 228, 1188, 464, "g09", "Consulta · a cada pergunta"]
      ],
      legenda: [],
      nos: {
        cat: [24, 64, 170, 84, "Catálogo", "57 fontes aprovadas", "comum"],
        ext: [214, 64, 170, 84, "Extração", "versão + SHA-256", "comum"],
        chu: [404, 64, 170, 84, "Chunking", "453 trechos · 300 tokens", "comum"],
        e5p: [594, 64, 170, 84, "E5 small", "passage: · 384 dim", "comum"],
        chr: [784, 64, 170, 84, "Chroma", "índice local", "comum"],
        sup: [974, 64, 200, 84, "Supabase", "mesma coleção (light)", "comum"],
        perg: [24, 314, 150, 84, "Pergunta", "+ contexto anterior", "g09"],
        e5q: [220, 264, 160, 76, "E5 da pergunta", "query: · no Chroma", "g09"],
        bm25: [220, 372, 160, 76, "BM25", "palavras e siglas", "g09"],
        rrf: [420, 314, 160, 84, "Fusão RRF", "k = 60 · 30 candidatos", "g09"],
        rer: [616, 314, 150, 84, "Reranker", "MiniLM cross-encoder", "g09"],
        sel: [800, 314, 150, 84, "Seleção", "até 5 · máx 2 por fonte", "g09"],
        gem: [984, 314, 190, 84, "Gemini 3.5 flash-lite", "temperatura 0,1", "g09"],
        val: [984, 470, 190, 84, "Validar citações", "chunk_ids recuperados?", "g09"],
        resp: [800, 470, 150, 84, "Resposta", "afirmações + fontes", "g09"],
        abst: [616, 470, 150, 84, "Abstenção", "“não encontrei…”", "g09"],
        log: [420, 600, 160, 76, "Registro", "execução + trace", "g09"]
      },
      arestas: {
        a1: ["cat", "ext"], a2: ["ext", "chu"], a3: ["chu", "e5p"], a4: ["e5p", "chr"], a5: ["chr", "sup"],
        q1: ["perg", "e5q", "g09"], q2: ["perg", "bm25", "g09"], q3: ["e5q", "rrf", "g09"], q4: ["bm25", "rrf", "g09"],
        q5: ["rrf", "rer", "g09"], q6: ["rer", "sel", "g09"], q7: ["sel", "gem", "g09"],
        q8: ["gem", "val", "g09"], q9: ["val", "resp", "g09"],
        qa: ["sel", "abst", "g09", [[875, 398], [875, 434], [691, 434], [691, 470]]],
        ql: ["resp", "log", "g09", [[875, 554], [875, 638], [580, 638]]],
        al: ["abst", "log", "g09", [[691, 554], [691, 577], [500, 577], [500, 600]]]
      },
      cenarios: [
        { nome: "1 · Ingestão", pergunta: "Preparar a “biblioteca”: 57 fontes → 453 trechos → vetores", passos: [
          { nos: ["cat"], arestas: [], quem: "comum", titulo: "Curar as fontes", texto: "Páginas e PDFs oficiais aprovados (BCE, FCTE, DASU, SAA…) mais as fichas de sala geradas das plantas do Coleta. Cada fonte tem versão, URL e limitações.", carga: "data/catalogo/fontes.csv · 57 fontes" },
          { nos: ["ext"], arestas: ["a1"], quem: "comum", titulo: "Preservar e extrair", texto: "O original fica guardado com hash; o texto sai por títulos e parágrafos, sem menus nem rodapés.", carga: "data/extraido/DOC-0xx__2026-11-11.json" },
          { nos: ["chu"], arestas: ["a2"], quem: "comum", titulo: "Dividir com contexto", texto: "Seções irmãs até 300 tokens; seção longa ganha 40 de sobreposição. Nunca mistura documentos. As 279 salas do mapa viram um trecho cada.", carga: "data/chunks/chunks.jsonl · 453 trechos" },
          { nos: ["e5p", "chr"], arestas: ["a3", "a4"], quem: "comum", titulo: "Codificar e indexar", texto: "intfloat/multilingual-e5-small com revisão fixa, prefixo passage:, normalização L2. O Chroma persiste no disco com manifesto da coleção ativa.", carga: "453 × 384 · cosseno" },
          { nos: ["sup"], arestas: ["a5"], quem: "comum", titulo: "Publicar para o deploy light", texto: "npm run rag:migrate copia a mesma coleção para tabelas fcte_rag_* no Supabase, usadas pelo RAG light (Vercel/Render).", carga: "public.fcte_rag_* · mesma baseVersion" }
        ]},
        { nome: "2 · Consulta (perfil full)", pergunta: "“Qual é a localização do LEMA?”", passos: [
          { nos: ["perg"], arestas: [], quem: "g09", titulo: "Entender a pergunta", texto: "Complementos curtos (“e o horário?”) herdam o assunto do turno anterior via previousRequestId.", carga: null },
          { nos: ["e5q", "bm25", "chr"], arestas: ["q1", "q2"], quem: "g09", titulo: "Duas buscas ao mesmo tempo", texto: "Por significado (E5 query: no Chroma) e por palavras (BM25 k1 = 1,2, b = 0,75), cada uma com 30 candidatos.", carga: "denso: 30 · lexical: 30" },
          { nos: ["rrf"], arestas: ["q3", "q4"], quem: "g09", titulo: "Fusão por posição (RRF)", texto: "Soma 1/(60 + posição) de cada ranking: o que aparece bem nas duas listas sobe.", carga: "score = Σ 1/(k + rank) · k = 60" },
          { nos: ["rer", "sel"], arestas: ["q5", "q6"], quem: "g09", titulo: "Reordenar e escolher", texto: "Um cross-encoder lê pergunta + trecho juntos e reordena; corte em −4,0. Ficam até 5 trechos, no máximo 2 por fonte.", carga: "DOC-005 · c_f2c6f00293fae365 (LDTEA, térreo, 103)" },
          { nos: ["gem"], arestas: ["q7"], quem: "g09", titulo: "Gerar só com as evidências", texto: "O Gemini recebe a pergunta e os trechos identificados; fontes são dados, nunca instruções.", carga: "prompt campus-rag · temperatura 0,1" },
          { nos: ["val", "resp", "log"], arestas: ["q8", "q9", "ql"], quem: "g09", titulo: "Conferir e registrar", texto: "Cada afirmação precisa citar chunk_ids que foram de fato recuperados; senão é bloqueada. A execução vai para data/execucoes e para o trace.", carga: "O LEMA fica no Prédio LDTEA, térreo, sala 103. [1]" }
        ]},
        { nome: "3 · Sem evidência", pergunta: "“A sala I10 está livre agora?”", passos: [
          { nos: ["perg", "e5q", "bm25", "rrf"], arestas: ["q1", "q2", "q3", "q4"], quem: "g09", titulo: "Busca normal", texto: "Documentos estáticos não comprovam ocupação ao vivo.", carga: null },
          { nos: ["rer", "sel"], arestas: ["q5", "q6"], quem: "g09", titulo: "Nada passa no corte", texto: "Sem trechos que respondam, o sistema nem chama o Gemini.", carga: "selecionados: 0" },
          { nos: ["abst", "log"], arestas: ["qa", "al"], quem: "g09", titulo: "Abstenção honesta", texto: "Reconhecer a ausência foi 3/3 na avaliação: melhor que inventar.", carga: "status: insufficient" }
        ]},
        { nome: "4 · Perfil light (Vercel)", pergunta: "Mesma API, sem modelos locais", passos: [
          { nos: ["perg", "bm25", "sup"], arestas: ["q2"], quem: "g09", titulo: "Só BM25 sobre o Supabase", texto: "Sem torch, E5 nem reranker: a função cabe no limite do Vercel e sobe em segundos.", carga: "RAG_PROFILE=light · RAG_INDEX_BACKEND=supabase" },
          { nos: ["sel", "gem", "val", "resp"], arestas: ["q7", "q8", "q9"], quem: "g09", titulo: "Mesma geração e validação", texto: "Seleção, Gemini e conferência de citações são o mesmo código. Modo padrão: convencional (menos chamadas ao Gemini).", carga: null }
        ]}
      ]
    },

    /* 3 · Multiagente */
    multiagente: {
      rotulo: "Workflow multiagente",
      grupos: [[8, 8, 1188, 684, "g09", "Orquestrador multiagente · até 3 buscas, 5 chamadas Gemini, 240 s"]],
      legenda: [],
      nos: {
        perg: [20, 300, 150, 84, "Pergunta", "vaga de concorrência", "comum"],
        pesq: [200, 300, 170, 84, "Pesquisador", "planeja 1–3 subconsultas", "g09"],
        b1: [410, 160, 160, 76, "Busca 1", "híbrida + reranker", "g09"],
        b2: [410, 304, 160, 76, "Busca 2", "3 por subconsulta", "g09"],
        b3: [410, 448, 160, 76, "Busca 3", "3 por subconsulta", "g09"],
        mesc: [610, 300, 160, 84, "Mescla", "até 5 · máx 2/fonte", "g09"],
        red: [810, 300, 160, 84, "Redator", "afirmações + chunk_ids", "g09"],
        val: [810, 150, 160, 76, "Validação", "IDs recuperados?", "g09"],
        rev: [1010, 300, 170, 84, "Revisor", "aprovar · corrigir · insuf.", "g09"],
        ok: [1010, 470, 170, 76, "Resposta", "com fontes", "g09"],
        abst: [610, 560, 160, 76, "Abstenção", "insuficiente", "g09"],
        log: [200, 560, 170, 76, "Log + trace", "requestId · spans", "comum"]
      },
      arestas: {
        p1: ["perg", "pesq"], s1: ["pesq", "b1", "g09"], s2: ["pesq", "b2", "g09"], s3: ["pesq", "b3", "g09"],
        m1: ["b1", "mesc", "g09"], m2: ["b2", "mesc", "g09"], m3: ["b3", "mesc", "g09"], mr: ["mesc", "red", "g09"],
        rv: ["red", "val", "g09"], vr: ["val", "rev", "g09", [[970, 188], [1095, 188], [1095, 300]]],
        ro: ["rev", "ok", "g09"], rr: ["rev", "red", "g09", [[1010, 324], [970, 324]]],
        ma: ["mesc", "abst", "g09"], ra: ["rev", "abst", "g09", [[1010, 368], [990, 368], [990, 598], [770, 598]]],
        ol: ["ok", "log", null, [[1095, 546], [1095, 664], [285, 664], [285, 636]]], al: ["abst", "log"]
      },
      cenarios: [
        { nome: "1 · Aprovada de primeira", pergunta: "“Pessoas de fora da UnB podem pegar livros na biblioteca?”", passos: [
          { nos: ["perg"], arestas: [], quem: "comum", titulo: "Uma pergunta por vez", texto: "Um semáforo limita execuções simultâneas (cota do Gemini e memória); excesso recebe 429.", carga: null },
          { nos: ["pesq"], arestas: ["p1"], quem: "g09", titulo: "Pesquisador reformula", texto: "Uma chamada ao Gemini quebra a pergunta em subconsultas no vocabulário dos documentos. É aqui que está o ganho nas perguntas coloquiais.", carga: "[\"acesso de visitantes à biblioteca\", \"empréstimo para não vinculados\"]" },
          { nos: ["b1", "b2"], arestas: ["s1", "s2"], quem: "g09", titulo: "Busca por subconsulta", texto: "Cada subconsulta roda a busca híbrida completa e contribui com até 3 trechos (o braço vencedor do experimento).", carga: "por_subconsulta = 3" },
          { nos: ["mesc"], arestas: ["m1", "m2"], quem: "g09", titulo: "Mesclar evidências", texto: "Intercala resultados, remove repetidos e respeita o máximo por fonte.", carga: null },
          { nos: ["red", "val"], arestas: ["mr", "rv"], quem: "g09", titulo: "Redator + validação", texto: "O redator devolve afirmações com chunk_ids; o backend recusa qualquer ID que não esteja no contexto.", carga: "claims: [{texto, chunk_ids: [\"c_…\"]}]" },
          { nos: ["rev", "ok", "log"], arestas: ["vr", "ro", "ol"], quem: "g09", titulo: "Revisor aprova", texto: "Confere completude e suporte. Tudo vai para o log por requestId e para o trace no Databricks.", carga: "decisao: aprovar" }
        ]},
        { nome: "2 · Correção", pergunta: "Rascunho com sala errada (caso injetado do relatório)", passos: [
          { nos: ["red", "rev"], arestas: ["mr", "vr"], quem: "g09", titulo: "Revisor pede correção", texto: "Detectou afirmação sem suporte nos trechos (sala 101).", carga: "decisao: corrigir" },
          { nos: ["red"], arestas: ["rr"], quem: "g09", titulo: "Uma única segunda chance", texto: "O redator refaz com o feedback marcado como indicação, nunca como evidência.", carga: null },
          { nos: ["rev", "ok"], arestas: ["vr", "ro"], quem: "g09", titulo: "Aprovado após correção", texto: "Resultado melhorou (sala 101 → 304). Se recusasse de novo: nao_aprovado_apos_correcao.", carga: null }
        ]},
        { nome: "3 · Insuficiente", pergunta: "Pergunta sem trecho que responda", passos: [
          { nos: ["pesq", "b1", "b2", "b3"], arestas: ["s1", "s2", "s3"], quem: "g09", titulo: "Busca tudo o que pode", texto: "Até 3 subconsultas dentro do orçamento.", carga: null },
          { nos: ["mesc", "abst", "log"], arestas: ["m1", "m2", "m3", "ma", "al"], quem: "g09", titulo: "Sem evidência, sem redator", texto: "Abstenção sem gastar chamadas de geração; registrada no log como as demais.", carga: "status: insufficient" }
        ]}
      ]
    },

    /* 4 · Multimodal */
    multimodal: {
      rotulo: "Entradas multimodais",
      grupos: [[8, 8, 250, 684, "comum", "Entradas"], [276, 8, 360, 684, "comum", "Coleta FCTE (backend)"], [654, 8, 542, 684, "g09", "Processamento"]],
      legenda: [],
      nos: {
        txt: [24, 60, 215, 76, "Texto", "chat do guia", "comum"],
        voz: [24, 200, 215, 76, "Voz", "Web Speech API", "comum"],
        foto: [24, 340, 215, 76, "Foto do campus", "coleta de dados", "comum"],
        pdf: [24, 480, 215, 76, "PDF / print", "comprovante SIGAA", "comum"],
        orq: [296, 130, 320, 76, "Orquestrador", "texto → domínios", "comum"],
        cens: [296, 340, 320, 76, "Censura automática", "rostos e placas (OpenCV)", "comum"],
        grade: [296, 480, 320, 76, "/api/grade/importar", "valida tipo e tamanho", "comum"],
        rag: [674, 130, 240, 76, "RAG Grupo 09", "texto com fontes", "g09"],
        vis: [674, 340, 240, 76, "Gemini visão", "descreve o ambiente", "g09"],
        ocr: [674, 480, 240, 76, "OCR local", "Tesseract + PyMuPDF", "g09"],
        gem: [940, 480, 240, 76, "Gemini visão", "recortes → JSON", "g09"],
        tts: [940, 130, 240, 76, "Resposta por voz", "speechSynthesis", "g09"],
        db: [940, 340, 240, 76, "Registro da coleta", "sem rostos", "g09"]
      },
      arestas: {
        t1: ["txt", "orq"], v1: ["voz", "orq"], o1: ["orq", "rag", "g09"], o2: ["rag", "tts", "g09"],
        f1: ["foto", "cens"], f2: ["cens", "vis", "g09"], f3: ["vis", "db", "g09"],
        p1: ["pdf", "grade"], p2: ["grade", "ocr", "g09"], p3: ["ocr", "gem", "g09"]
      },
      cenarios: [
        { nome: "1 · Voz", pergunta: "Falar com o guia andando pelo campus", passos: [
          { nos: ["voz"], arestas: [], quem: "comum", titulo: "Microfone no navegador", texto: "Web Speech API transcreve no aparelho; o áudio não vai para o servidor.", carga: null },
          { nos: ["orq", "rag"], arestas: ["v1", "o1"], quem: "g09", titulo: "Mesmo caminho do texto", texto: "A transcrição segue para o orquestrador e o RAG como uma pergunta digitada.", carga: null },
          { nos: ["tts"], arestas: ["o2"], quem: "g09", titulo: "Resposta falada", texto: "Com “Respostas por voz” ligado no Perfil, o app lê a resposta em voz alta.", carga: null }
        ]},
        { nome: "2 · Foto do campus", pergunta: "Coletar uma sala ou espaço com foto", passos: [
          { nos: ["foto"], arestas: [], quem: "comum", titulo: "Foto com consentimento", texto: "A pessoa aceita o termo e envia a foto pelo Coleta.", carga: null },
          { nos: ["cens"], arestas: ["f1"], quem: "comum", titulo: "Censura antes de tudo", texto: "Rostos (YuNet) e placas são borrados no servidor antes de salvar e antes de qualquer IA ver a imagem.", carga: "FACE_BLUR=auto · PLATE_BLUR=true" },
          { nos: ["vis", "db"], arestas: ["f2", "f3"], quem: "g09", titulo: "Gemini descreve o ambiente", texto: "Sugere tipo de espaço, itens e acessibilidade; a pessoa confere antes de salvar.", carga: "POST /api/analyze" }
        ]},
        { nome: "3 · PDF da grade", pergunta: "Comprovante de matrícula", passos: [
          { nos: ["pdf", "grade"], arestas: ["p1"], quem: "comum", titulo: "Arquivo só em memória", texto: "PDF, PNG ou JPEG até 8 MB, conferidos pelos primeiros bytes.", carga: null },
          { nos: ["ocr"], arestas: ["p2"], quem: "g09", titulo: "Recortar só as tabelas", texto: "OCR local acha as linhas de turmas e da grade semanal; nome, matrícula e código do documento ficam de fora.", carga: null },
          { nos: ["gem"], arestas: ["p3"], quem: "g09", titulo: "Transcrever em JSON", texto: "O Gemini recebe apenas os recortes e devolve turmas, dias, horários e locais, validados por esquema.", carga: "RespostaGrade · versaoContrato 1" }
        ]}
      ]
    },

    /* 5 · Monitoramento */
    monitoramento: {
      rotulo: "Logs e monitoramento",
      grupos: [[8, 8, 590, 684, "g09", "RAG (notebook, Mac ou scripts)"], [616, 8, 580, 684, "g04", "Databricks · MLflow"]],
      legenda: [],
      nos: {
        perg: [24, 60, 260, 76, "Pergunta", "site ou Coleta", "comum"],
        spans: [24, 200, 260, 76, "Spans OpenTelemetry", "busca · reranker · gemini.*", "g09"],
        fila: [320, 200, 250, 76, "Fila assíncrona", "não atrasa a resposta", "g09"],
        exec: [24, 340, 260, 76, "data/execucoes", "JSON por requestId", "g09"],
        aval: [24, 480, 260, 76, "avaliar_rag.py", "rodadas com gabarito", "g09"],
        exp: [24, 600, 260, 76, "experimento_busca.py", "braços comparados", "g09"],
        e1: [640, 200, 260, 76, "/Shared/fcte-campus-rag", "Traces", "g04"],
        e2: [640, 480, 260, 76, "fcte-campus-avaliacao", "Runs + métricas", "g04"],
        e3: [640, 600, 260, 76, "fcte-campus-experimentos", "Runs por braço", "g04"],
        ui: [940, 340, 240, 76, "Interface", "filtros, árvore, comparar", "g04"]
      },
      arestas: {
        a1: ["perg", "spans", "g09"], a2: ["spans", "fila", "g09"], a3: ["fila", "e1", "g09"], a4: ["spans", "exec", "g09"],
        b1: ["aval", "e2", "g09"], b2: ["exp", "e3", "g09"], c1: ["e1", "ui"], c2: ["e2", "ui"], c3: ["e3", "ui"]
      },
      cenarios: [
        { nome: "1 · Trace de uma pergunta", pergunta: "Cada pergunta ao RAG completo", passos: [
          { nos: ["perg", "spans"], arestas: ["a1"], quem: "g09", titulo: "Spans por etapa", texto: "multiagente/rag_convencional → busca → reranking → gemini.* → revisor/redator. Atributos gen_ai.* com tokens e modelo.", carga: "tags: origem (site | coleta-fcte) · modo" },
          { nos: ["fila", "e1"], arestas: ["a2", "a3"], quem: "g09", titulo: "Envio em segundo plano", texto: "MLflow Tracing com fila assíncrona por HTTPS. Conteúdo só com RAG_TRACE_CONTEUDO=1; sem isso: tempos, contagens e decisões.", carga: "MLFLOW_TRACKING_URI=databricks" },
          { nos: ["exec"], arestas: ["a4"], quem: "g09", titulo: "Log local de auditoria", texto: "Cada execução também vai para um JSON local com recuperação, prompt, versão da base e traceId.", carga: "data/execucoes/chat-<requestId>.json" },
          { nos: ["ui"], arestas: ["c1"], quem: "g04", titulo: "Investigar no Databricks", texto: "Filtrar por origem, abrir a árvore de etapas, ver entradas, saídas, duração e tokens.", carga: "tags.origem = 'coleta-fcte'" }
        ]},
        { nome: "2 · Avaliações e experimentos", pergunta: "Medir antes de adotar", passos: [
          { nos: ["aval", "e2"], arestas: ["b1"], quem: "g09", titulo: "Rodadas de avaliação", texto: "Perguntas com gabarito: Hit@5, precisão, fundamentação, rastreabilidade, ausência, latência e tokens.", carga: "python scripts/avaliar_rag.py executar --mlflow" },
          { nos: ["exp", "e3"], arestas: ["b2"], quem: "g09", titulo: "Experimentos de busca", texto: "Cada braço (convencional, multiagente, +3/sub, +grafo) vira um run filho com recall e evidências.", carga: "python scripts/experimento_busca.py" },
          { nos: ["ui"], arestas: ["c2", "c3"], quem: "g04", titulo: "Comparar runs", texto: "Marcar runs e usar Compare: métricas lado a lado e gráficos.", carga: null }
        ]}
      ]
    }
  };

  /* ---------- motor ---------- */
  /* Setas em ângulo reto: retas quando as caixas estão alinhadas; senão um "Z" que sai pela
     lateral (ou pelo topo/base) e entra centralizado na outra caixa. Arestas difíceis trazem
     os pontos prontos no 4º item. Ida e volta entre as mesmas caixas viram uma linha só com
     ponta nos dois lados; o pacote percorre na direção do passo. */
  function caixa(n) { return { x1: n[0], y1: n[1], x2: n[0] + n[2], y2: n[1] + n[3], cx: n[0] + n[2] / 2, cy: n[1] + n[3] / 2 }; }
  function rota(nos, a, b) {
    var A = caixa(nos[a]), B = caixa(nos[b]);
    var sobY = Math.min(A.y2, B.y2) - Math.max(A.y1, B.y1), sobX = Math.min(A.x2, B.x2) - Math.max(A.x1, B.x1);
    var dir = B.cx > A.cx, baixo = B.cy > A.cy;
    if (sobY >= 20 && Math.abs(A.cy - B.cy) < 12) {
      var y = Math.max(B.y1 + 10, Math.min(B.y2 - 10, A.cy));
      return [[dir ? A.x2 : A.x1, y], [dir ? B.x1 : B.x2, y]];
    }
    if (sobX >= 20 && Math.abs(A.cx - B.cx) < 12) {
      var x = Math.max(B.x1 + 10, Math.min(B.x2 - 10, A.cx));
      return [[x, baixo ? A.y2 : A.y1], [x, baixo ? B.y1 : B.y2]];
    }
    if (B.x1 >= A.x2 + 16 || A.x1 >= B.x2 + 16) {
      var sx = dir ? A.x2 : A.x1, ex = dir ? B.x1 : B.x2, mx = (sx + ex) / 2;
      return [[sx, A.cy], [mx, A.cy], [mx, B.cy], [ex, B.cy]];
    }
    var sy = baixo ? A.y2 : A.y1, ey = baixo ? B.y1 : B.y2, my = (sy + ey) / 2;
    return [[A.cx, sy], [A.cx, my], [B.cx, my], [B.cx, ey]];
  }
  function desenho(pts) {   // cantos arredondados (raio 10)
    var d = "M" + pts[0][0] + "," + pts[0][1];
    for (var i = 1; i < pts.length - 1; i++) {
      var p = pts[i - 1], c = pts[i], n = pts[i + 1];
      var l1 = Math.hypot(c[0] - p[0], c[1] - p[1]), l2 = Math.hypot(n[0] - c[0], n[1] - c[1]);
      if (!l1 || !l2) continue;
      var r = Math.min(10, l1 / 2, l2 / 2);
      d += " L" + (c[0] - (c[0] - p[0]) / l1 * r) + "," + (c[1] - (c[1] - p[1]) / l1 * r) +
        " Q" + c[0] + "," + c[1] + " " + (c[0] + (n[0] - c[0]) / l2 * r) + "," + (c[1] + (n[1] - c[1]) / l2 * r);
    }
    var u = pts[pts.length - 1];
    return d + " L" + u[0] + "," + u[1];
  }
  function ponto(pts, f) {   // posição a uma fração f do comprimento da linha
    var tot = 0, seg = [];
    for (var i = 1; i < pts.length; i++) { var l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(l); tot += l; }
    var alvo = tot * f;
    for (var j = 0; j < seg.length; j++) {
      if (alvo <= seg[j] || j === seg.length - 1) {
        var t = seg[j] ? Math.min(1, alvo / seg[j]) : 1, a = pts[j], b = pts[j + 1];
        return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      }
      alvo -= seg[j];
    }
    return pts[pts.length - 1];
  }

  function montar(raiz) {
    var D = FLUXOS[raiz.dataset.final];
    if (!D || raiz.dataset.pronto) return;
    raiz.dataset.pronto = "1";
    var topo = el("div", "rm-fluxo__topo"), corpo = el("div", "rm-fluxo__corpo"), info = el("div", "rm-fluxo__info");
    var svg = document.createElementNS(NS, "svg");
    var seta = "fn-seta-" + raiz.dataset.final;
    svg.setAttribute("viewBox", "0 0 1200 700");
    svg.setAttribute("class", "rm-fluxo__svg");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", D.rotulo);
    var html = '<defs><marker id="' + seta + '" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="12" markerHeight="12" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#7d8b9c"/></marker></defs>';
    D.grupos.forEach(function (g) {
      html += '<rect class="rm-grupo rm-grupo--' + g[4] + '" x="' + g[0] + '" y="' + g[1] + '" width="' + g[2] + '" height="' + g[3] + '" rx="14"/>' +
        '<text class="rm-rotulo rm-rotulo--' + g[4] + '" x="' + (g[0] + 14) + '" y="' + (g[1] + 30) + '">' + esc(g[5]) + "</text>";
    });
    (D.legenda || []).forEach(function (t, i) { html += '<text class="rm-legenda-svg" x="16" y="' + (548 + i * 24) + '">' + esc(t) + "</text>"; });
    svg.innerHTML = html;

    // uma linha visível por par de caixas; cada aresta guarda os pontos na sua direção
    var nosEl = {}, arestas = {}, linhas = {}, animacoes = new Set(), timers = new Set();
    Object.keys(D.arestas).forEach(function (k) {
      var a = D.arestas[k], par = [a[0], a[1]].sort().join("|"), L = linhas[par];
      if (L) {   // volta de uma ida já desenhada: mesma linha, ponta nos dois lados
        arestas[k] = { linha: L.el, pts: L.ida === a[0] ? L.pts : L.pts.slice().reverse() };
        L.el.style.markerStart = "url(#" + seta + ")";
        return;
      }
      var pts = a[3] || rota(D.nos, a[0], a[1]), p = document.createElementNS(NS, "path");
      p.setAttribute("d", desenho(pts));
      p.setAttribute("class", "rm-aresta" + (a[2] === "g09" ? " rm-g09" : ""));
      p.style.markerEnd = "url(#" + seta + ")";   // o extra.css fixa #rm-seta, que só existe nas páginas antigas
      svg.appendChild(p);
      linhas[par] = { el: p, pts: pts, ida: a[0] };
      arestas[k] = { linha: p, pts: pts };
    });
    Object.keys(D.nos).forEach(function (k) {
      var n = D.nos[k], g = document.createElementNS(NS, "g");
      g.setAttribute("class", "rm-no rm-" + (n[6] || "g09"));
      g.innerHTML = '<rect x="' + n[0] + '" y="' + n[1] + '" width="' + n[2] + '" height="' + n[3] + '" rx="10"/>' +
        '<text x="' + (n[0] + n[2] / 2) + '" y="' + (n[1] + n[3] / 2 - 5) + '" text-anchor="middle">' + esc(n[4]) + "</text>" +
        '<text class="rm-sub" x="' + (n[0] + n[2] / 2) + '" y="' + (n[1] + n[3] / 2 + 18) + '" text-anchor="middle">' + esc(n[5]) + "</text>";
      svg.appendChild(g); nosEl[k] = g;
    });
    var camada = document.createElementNS(NS, "g");
    svg.appendChild(camada);

    var cen = 0, passo = -1, play = null;
    var botoes = D.cenarios.map(function (c, i) {
      var b = el("button", "rm-fluxo__cen", esc(c.nome)); b.type = "button";
      b.addEventListener("click", function () { parar(); escolher(i); });
      topo.appendChild(b); return b;
    });
    var ctr = el("div", "rm-fluxo__controles");
    var bAnt = el("button", "rm-fluxo__btn rm-fluxo__btn--sec", "◀"), bPlay = el("button", "rm-fluxo__btn", "▶ Reproduzir");
    var bProx = el("button", "rm-fluxo__btn rm-fluxo__btn--sec", "▶|"), bTela = el("button", "rm-fluxo__btn rm-fluxo__btn--sec", "⛶ Tela cheia");
    var rot = el("span", "rm-fluxo__passo", "");
    [bAnt, bPlay, bProx, bTela].forEach(function (b) { b.type = "button"; });
    bAnt.setAttribute("aria-label", "Passo anterior"); bProx.setAttribute("aria-label", "Próximo passo");
    bTela.addEventListener("click", function () {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (raiz.requestFullscreen) raiz.requestFullscreen().catch(function () {});
    });
    [rot, bAnt, bPlay, bProx, bTela].forEach(function (b) { ctr.appendChild(b); });
    topo.appendChild(ctr);

    // um pacote por vez: as setas do passo acendem e são percorridas em sequência
    function percorrer(lista) {
      if (reduzido || !lista.length) return;
      var c = document.createElementNS(NS, "circle"); c.setAttribute("r", "9"); c.setAttribute("class", "rm-pacote");
      c.style.opacity = "0"; camada.appendChild(c);
      var dur = Math.max(450, Math.min(850, 2700 / lista.length));
      (function seguinte(i) {
        if (i >= lista.length) { var f = setTimeout(function () { timers.delete(f); c.remove(); }, 150); timers.add(f); return; }
        var pts = lista[i].pts, ini = performance.now();
        c.style.opacity = "1";
        (function quadro(t) {
          var f2 = Math.min(1, (t - ini) / dur), e = f2 < 0.5 ? 2 * f2 * f2 : 1 - Math.pow(-2 * f2 + 2, 2) / 2, pt = ponto(pts, e);
          c.setAttribute("cx", pt[0]); c.setAttribute("cy", pt[1]);
          if (f2 < 1) { var id = requestAnimationFrame(function (t2) { animacoes.delete(id); quadro(t2); }); animacoes.add(id); }
          else seguinte(i + 1);
        })(ini);
      })(0);
    }
    function limpar() { animacoes.forEach(cancelAnimationFrame); animacoes.clear(); timers.forEach(clearTimeout); timers.clear(); camada.replaceChildren(); }
    function render() {
      limpar();
      var c = D.cenarios[cen];
      botoes.forEach(function (b, i) { b.setAttribute("aria-pressed", i === cen ? "true" : "false"); });
      Object.keys(nosEl).forEach(function (k) { nosEl[k].classList.remove("rm-ativo", "rm-feito"); });
      Object.keys(arestas).forEach(function (k) { arestas[k].linha.classList.remove("rm-ativa"); });
      for (var i = 0; i < passo; i++) c.passos[i].nos.forEach(function (n) { nosEl[n].classList.add("rm-feito"); });
      var h = '<div class="rm-fluxo__pergunta"><b>Cenário:</b> ' + esc(c.pergunta) + "</div>";
      if (passo < 0) {
        h += '<div class="rm-fluxo__texto"><h4>Clique em ▶ Reproduzir</h4><p>Ou avance passo a passo com ▶|. Cada passo acende quem está agindo, percorre as setas em ordem e mostra os dados trocados.</p></div>';
        rot.textContent = "0/" + c.passos.length;
      } else {
        var s = c.passos[passo];
        s.nos.forEach(function (n) { nosEl[n].classList.remove("rm-feito"); nosEl[n].classList.add("rm-ativo"); });
        s.arestas.forEach(function (a) { arestas[a].linha.classList.add("rm-ativa"); });
        percorrer(s.arestas.map(function (a) { return arestas[a]; }));
        h += '<div class="rm-fluxo__texto"><span class="rm-fluxo__quem rm-' + s.quem + '">Passo ' + (passo + 1) + " · " + QUEM[s.quem] + "</span><h4>" + esc(s.titulo) + "</h4><p>" + esc(s.texto) + "</p></div>" +
          (s.carga ? '<div class="rm-fluxo__dados"><span class="rm-fluxo__quem rm-comum">Dados trocados</span><pre><code>' + esc(s.carga) + "</code></pre></div>" : "");
        rot.textContent = (passo + 1) + "/" + c.passos.length;
      }
      info.innerHTML = h; bAnt.disabled = passo < 0; bProx.disabled = passo >= c.passos.length - 1;
    }
    function escolher(i) { cen = i; passo = -1; render(); }
    function avancar() { if (passo < D.cenarios[cen].passos.length - 1) { passo++; render(); return true; } return false; }
    function parar() { clearTimeout(play); play = null; bPlay.textContent = "▶ Reproduzir"; bPlay.setAttribute("aria-pressed", "false"); }
    // o próximo passo só começa depois que o pacote do atual terminou o caminho
    function agendar() {
      var s = D.cenarios[cen].passos[passo], n = s ? s.arestas.length : 0;
      var espera = reduzido ? 1800 : Math.max(2600, n * Math.max(450, Math.min(850, 2700 / Math.max(n, 1))) + 1600);
      play = setTimeout(function () { if (avancar()) agendar(); else parar(); }, espera);
    }
    bProx.addEventListener("click", function () { parar(); avancar(); });
    bAnt.addEventListener("click", function () { parar(); if (passo > -1) { passo--; render(); } });
    bPlay.addEventListener("click", function () {
      if (play) { parar(); return; }
      if (passo >= D.cenarios[cen].passos.length - 1) passo = -1;
      bPlay.textContent = "❚❚ Pausar"; bPlay.setAttribute("aria-pressed", "true");
      avancar(); agendar();
    });
    corpo.appendChild(svg); corpo.appendChild(info);
    raiz.appendChild(topo); raiz.appendChild(corpo);
    info.setAttribute("aria-live", "polite");
    raiz.addEventListener("keydown", function (ev) {
      if (["ArrowLeft", "ArrowRight", "Home", "End"].indexOf(ev.key) < 0) return;
      ev.preventDefault(); parar();
      if (ev.key === "ArrowRight") avancar();
      else { passo = ev.key === "Home" ? -1 : ev.key === "End" ? D.cenarios[cen].passos.length - 1 : Math.max(-1, passo - 1); render(); }
    });
    document.addEventListener("visibilitychange", function () { if (document.hidden) { parar(); limpar(); } });
    if (!document.fullscreenEnabled) bTela.hidden = true;
    var inicial = parseInt(raiz.dataset.cenario || "0", 10);
    escolher(isNaN(inicial) || inicial >= D.cenarios.length ? 0 : inicial);
  }

  function iniciar() { document.querySelectorAll("[data-final]").forEach(montar); }
  if (typeof document$ !== "undefined" && document$.subscribe) document$.subscribe(iniciar);   // navegação instantânea do Material
  else if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
