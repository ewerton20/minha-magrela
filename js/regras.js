/* Minha Magrela
   regras.js: as contas da loja. Nada aqui mexe na tela:
   preço, horário, agenda da oficina, tamanho, filtro do catálogo e as 3 perguntas. */
(function (MM) {
  "use strict";
  const C = MM.config;

  /* dinheiro ------------------------------------------------------- */
  const centavos = (v) => Math.round(v * 100) / 100;

  MM.pix = (valor) => centavos(valor * (1 - C.pagamento.descontoPix / 100));

  MM.parcela = (valor, vezes = C.pagamento.parcelas) => {
    const i = C.pagamento.jurosMes / 100;
    return centavos(i && vezes > 1 ? (valor * i) / (1 - Math.pow(1 + i, -vezes)) : valor / vezes);
  };

  MM.juros = () =>
    C.pagamento.jurosMes
      ? `com juros de ${C.pagamento.jurosMes.toLocaleString("pt-BR")}% ao mês`
      : "sem juros";

  /* relógio da loja ------------------------------------------------
     O horário vale em Maringá, não no lugar de onde a pessoa acessa. */
  const DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
  const dois = (n) => String(n).padStart(2, "0");
  const somarDias = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);
  const mesDia = (d) => `${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;

  MM.chaveDia = (d) => `${d.getFullYear()}-${mesDia(d)}`;
  MM.diaDaChave = (chave) => {
    const [a, m, d] = chave.split("-").map(Number);
    return new Date(a, m - 1, d, 12);
  };
  MM.hora = (h) => {
    const m = Math.round((h % 1) * 60);
    return Math.floor(h) + "h" + (m ? dois(m) : "");
  };
  MM.horaExata = () => {
    const { minutos } = MM.agora();
    return `${Math.floor(minutos / 60)}h${dois(minutos % 60)}`;
  };
  MM.textoDia = (d) => `${DIAS[d.getDay()]}, ${dois(d.getDate())}/${dois(d.getMonth() + 1)}`;

  MM.relogio = () => new Date();
  MM.agora = () => {
    const partes = new Intl.DateTimeFormat("en-US", {
      timeZone: C.horario.fuso,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
    }).formatToParts(MM.relogio());
    const p = Object.fromEntries(partes.map((x) => [x.type, Number(x.value)]));
    return { dia: new Date(p.year, p.month - 1, p.day, 12), minutos: p.hour * 60 + p.minute };
  };

  /* Sexta-feira Santa: dois dias antes da Páscoa (algoritmo de Meeus) */
  function sextaSanta(ano) {
    const a = ano % 19,
      b = Math.floor(ano / 100),
      c = ano % 100;
    const g = Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3);
    const h = (19 * a + b - Math.floor(b / 4) - g + 15) % 30;
    const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
    const n = h + l - 7 * Math.floor((a + 11 * h + 22 * l) / 451) + 114;
    return new Date(ano, Math.floor(n / 31) - 1, (n % 31) + 1 - 2, 12);
  }

  MM.expediente = (d) => {
    const feriado =
      C.horario.feriados.includes(mesDia(d)) || mesDia(sextaSanta(d.getFullYear())) === mesDia(d);
    return { feriado, horas: feriado ? null : C.horario.semana[d.getDay()] };
  };

  /* "Aberta agora, fecha às 18h" ou quando abre de novo */
  MM.situacao = () => {
    const { dia, minutos } = MM.agora();
    const hoje = MM.expediente(dia);
    if (hoje.horas && minutos >= hoje.horas[0] * 60 && minutos < hoje.horas[1] * 60) {
      const fim = MM.hora(hoje.horas[1]);
      return {
        aberta: true,
        curta: `Aberta até as ${fim}`,
        longa: `Aberta agora, fecha às ${fim}`,
        porta: `fecha às ${fim}`,
      };
    }
    for (let i = 0; i < 12; i++) {
      const d = somarDias(dia, i);
      const { horas } = MM.expediente(d);
      if (!horas || (i === 0 && minutos >= horas[0] * 60)) continue;
      const quando =
        i === 0 ? "hoje" : i === 1 ? "amanhã" : i < 7 ? DIAS[d.getDay()] : MM.textoDia(d);
      const abre = `abre ${quando} às ${MM.hora(horas[0])}`;
      return {
        aberta: false,
        curta: MM.maiuscula(abre),
        porta: abre,
        longa: `${hoje.feriado ? "Fechada hoje, é feriado:" : "Fechada agora,"} ${abre}`,
      };
    }
    return { aberta: false, curta: "Fechada", longa: "Fechada agora" };
  };

  /* "Segunda a sábado, das 8h às 18h", montado a partir do config */
  MM.horarioPorExtenso = () => {
    const blocos = [];
    [1, 2, 3, 4, 5, 6, 0].forEach((d) => {
      const h = C.horario.semana[d],
        texto = h ? `das ${MM.hora(h[0])} às ${MM.hora(h[1])}` : null,
        u = blocos[blocos.length - 1];
      if (u && u.texto === texto) u.ate = d;
      else blocos.push({ de: d, ate: d, texto });
    });
    return blocos.map((b) => ({
      dias: MM.maiuscula(b.de === b.ate ? DIAS[b.de] : `${DIAS[b.de]} a ${DIAS[b.ate]}`),
      horas: b.texto || "fechada",
    }));
  };

  MM.ultimoDiaAberto = () => {
    const { dia } = MM.agora();
    return (
      [1, 2, 3, 4, 5, 6, 7].map((n) => somarDias(dia, -n)).find((d) => MM.expediente(d).horas) ||
      somarDias(dia, -1)
    );
  };

  /* agenda da oficina ---------------------------------------------- */
  /* minutos = trabalho que a pessoa marcou: o dia só aparece se ele couber no que sobra da bancada.
     Serviço maior que um dia inteiro precisa de um dia vazio e termina no seguinte. */
  MM.agenda = (minutos = 0) => {
    const cabe = C.oficina.capacidade,
      precisa = Math.max(30, Math.min(minutos, cabe));
    const { dia, minutos: agora } = MM.agora();
    return Array.from({ length: C.oficina.diasNaAgenda }, (_, i) => {
      const data = somarDias(dia, i);
      const { feriado, horas } = MM.expediente(data);
      const livres = [];
      const resta = cabe - MM.ocupacao(MM.chaveDia(data)),
        cheio = resta < precisa;
      if (horas && !cheio) {
        for (let h = Math.ceil(horas[0]); h <= Math.min(C.oficina.deixarAte, horas[1] - 1); h++) {
          if (i > 0 || h * 60 >= agora + 30) livres.push(h);
        }
      }
      return {
        data,
        chave: MM.chaveDia(data),
        horas: livres,
        semana: i === 0 ? "hoje" : i === 1 ? "amanhã" : DIAS[data.getDay()],
        motivo: livres.length
          ? ""
          : feriado
            ? "feriado"
            : !horas
              ? "fechada"
              : cheio
                ? resta < 30
                  ? "cheio"
                  : "não cabe"
                : "sem hora",
      };
    });
  };

  MM.servicos = (ids) => C.oficina.servicos.filter((s) => ids.includes(s.id));
  /* serviço marcado que outro já inclui: a revisão já traz o ajuste de câmbio */
  MM.repetidos = (ids) =>
    MM.servicos(ids).flatMap((s) =>
      (s.jaInclui || [])
        .filter((x) => ids.includes(x))
        .map((x) => ({ dono: s, extra: MM.servicos([x])[0] }))
    );
  MM.soma = (itens, campo) => itens.reduce((t, i) => t + i[campo], 0);
  MM.duracao = (min) => (min < 60 ? `${min} min` : MM.hora(min / 60).replace(/h(\d+)$/, "h $1"));

  /* onde dói? Cada sintoma sabe a parte da bike e o serviço que costuma resolver (ou null) */
  const SINTOMAS = C.oficina.sintomas.flatMap((p) =>
    p.itens.map((s) => ({ ...s, parte: p.parte }))
  );
  MM.sintomas = (ids) => SINTOMAS.filter((s) => ids.includes(s.id));
  MM.verAoVivo = (ids) => [
    ...new Set(
      MM.sintomas(ids)
        .filter((s) => !s.servico)
        .map((s) => s.parte.toLowerCase())
    ),
  ];
  /* ["Câmbio: pula marcha sozinho e entortou numa pancada", ...] */
  MM.contarSintomas = (ids) =>
    C.oficina.sintomas
      .map((p) => [
        p.parte,
        p.itens
          .filter((s) => ids.includes(s.id))
          .map((s) => s.texto.charAt(0).toLowerCase() + s.texto.slice(1)),
      ])
      .filter(([, textos]) => textos.length)
      .map(([parte, textos]) => `${parte}: ${MM.lista(textos)}`);

  /* gasta os minutos de trabalho só com a loja aberta, a partir de um dia e de um minuto */
  function avancar({ data, min }, minutos) {
    let d = data,
      t = min,
      falta = minutos;
    for (let i = 0; i < 60; i++) {
      const { horas } = MM.expediente(d);
      if (horas) {
        const inicio = Math.max(t, horas[0] * 60),
          fim = horas[1] * 60;
        if (inicio + falta <= fim) return { data: d, min: inicio + falta };
        falta -= Math.max(0, fim - inicio);
      }
      d = somarDias(d, 1);
      t = 0;
    }
    return null;
  }

  /* Quando fica pronta: uma bancada só, por ordem de chegada. Quem chega antes, ou junto, já está na frente.
     Arredonda para a meia hora de cima. */
  MM.previsao = (chave, hora, minutos, fila = MM.pedidos.naFila()) => {
    const chega = (dia, h) => ({ data: MM.diaDaChave(dia), min: Number(h) * 60 });
    const compara = (a, b) => a.data - b.data || a.min - b.min;
    const nova = chega(chave, hora);
    const livre = fila
      .map((p) => ({ ...chega(p.dia, p.hora), minutos: p.minutos }))
      .filter((p) => compara(p, nova) <= 0)
      .sort(compara)
      .reduce((ate, p) => avancar(ate && compara(ate, p) > 0 ? ate : p, p.minutos) || ate, null);
    const fim = avancar(livre && compara(livre, nova) > 0 ? livre : nova, minutos);
    return fim && { data: fim.data, hora: Math.ceil(fim.min / 30) / 2 };
  };

  /* tamanho -------------------------------------------------------- */
  MM.tamanhoIdeal = (tipo, altura) => (C.tamanhos[tipo] || []).find((t) => altura <= t.ate);

  /* usada é peça única; dobrável regula no selim e no guidão. Nenhuma das duas tem quadro para escolher. */
  MM.tamanhoUnico = (b) => !!(b.usada || b.dobravel);
  MM.rotuloTamanho = (linha) => `${linha.quadro} (${linha.letra})`;

  /* na criança a altura decide o aro: esta é a linha da tabela que esta bike atende */
  MM.linhaInfantil = (b) => {
    const t = C.tamanhos.infantil;
    return t.reduce((a, x) => (Math.abs(x.aro - b.aro) < Math.abs(a.aro - b.aro) ? x : a), t[0]);
  };

  /* "Ultra Bikes aro 26" já diz o aro; "Orbea Occam" vira "Orbea Occam, aro 29" */
  MM.nomeComAro = (b) =>
    new RegExp(`(^|\\D)${b.aro.replace(".", "\\.")}(\\D|$)`).test(b.nome)
      ? b.nome
      : `${b.nome}, aro ${b.aro}`;

  /* "de 1,60 a 1,70 m" */
  MM.faixaDeAltura = (tipo, linha) => {
    const tabela = C.tamanhos[tipo],
      i = tabela.indexOf(linha),
      antes = tabela[i - 1];
    if (!antes) return `até ${MM.metros(linha.ate)} m`;
    if (linha.ate >= 999) return `acima de ${MM.metros(antes.ate)} m`;
    return `${MM.metros(antes.ate)} a ${MM.metros(linha.ate)} m`;
  };

  /* catálogo ------------------------------------------------------- */
  MM.USOS = {
    cidade: "Cidade",
    trabalho: "Trabalho",
    passeio: "Passeio",
    trilha: "Trilha",
    treino: "Treino",
    crianca: "Criança",
    carga: "Carga",
    viagem: "Viagem",
  };
  MM.TERRENOS = { asfalto: "Asfalto", terra: "Terra", misto: "Asfalto e terra" };

  /* busca ------------------------------------------------------------
     "bicicletas vermelhas", "27,5", "18 marchas" e "pinarelo" acham o que a pessoa quis dizer. */
  const APELIDOS = {
    mtb: "mountain bike montanha",
    urbana: "cidade city passeio",
    speed: "estrada road corrida",
    infantil: "kids criança menino menina filho filha",
    eletrica: "e-bike ebike motor bateria",
  };
  const OUTRAS_CORES = [
    [/grafite|prata/i, "cinza"],
    [/turquesa|água/i, "verde azul"],
    [/magenta|vinho/i, "roxo rosa"],
    [/creme|bege/i, "branco"],
  ];
  const TEM_SUSPENSAO = {
    Full: "suspensão full nas duas rodas",
    Dianteira: "suspensão dianteira na frente",
    Rígida: "rígida",
  };
  const VAZIAS = new Set(
    (
      "bicicleta bicicletas bike bikes bici magrela magrelas de da do das dos com para pra pro em no na um uma por que ou " +
      "quero tem cor tipo modelo reais"
    ).split(" ")
  );

  const limpar = (t) =>
    MM.semAcento(t)
      .replace(/\be[- ]?bikes?\b/g, "ebike")
      .replace(/(\d)\.(\d{3})(?!\d)/g, "$1$2")
      .replace(/(\d),00\b/g, "$1") // 1.299,00 vira 1299
      .replace(/(\d),(\d)/g, "$1.$2") // 27,5 vira 27.5
      .replace(/\baro(?=\d)/g, "aro ")
      .replace(/\b700c\b/g, "700")
      .replace(/[^a-z0-9.]+/g, " ")
      .replace(/\.(?!\d)/g, " ")
      .trim();

  /* tira plural e gênero: vermelha, vermelhos e vermelhas viram "vermelh" */
  function raiz(p) {
    if (/\d/.test(p) || p.length < 4) return p;
    const um = p
      .replace(/oes$/, "ao")
      .replace(/([aeou])is$/, "$1l")
      .replace(/is$/, "il")
      .replace(/ns$/, "m")
      .replace(/s$/, "");
    return um.length > 4 ? um.replace(/[aeo]$/, "") : um.replace(/a$/, "o");
  }

  /* diferença de uma letra: trocada, a mais, a menos ou fora de ordem */
  function umaLetra(a, b) {
    if (a === b) return true;
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    const x = a.slice(i),
      y = b.slice(i);
    return (
      x.slice(1) === y.slice(1) ||
      x === y.slice(1) ||
      x.slice(1) === y ||
      (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2))
    );
  }

  /* frases que valem como filtro e saem da busca antes de olhar palavra por palavra */
  const FRASES = [
    [
      /\b(?:ate|abaixo de|menos de)(?: r)? (\d+)( mil)?\b/,
      (b, n, mil) => b.preco <= n * (mil ? 1000 : 1),
    ],
    [/\baros? (\d+(?:\.\d)?)\b/, (b, n) => b.aro.startsWith(n)],
    [/\b(\d+) (?:marchas?|velocidades?)\b/, (b, n) => b.marchas === Number(n)],
    [/\bsem marchas?\b/, (b) => b.marchas === 1],
    [/\bsem suspensao\b/, (b) => b.suspensao === "Rígida"],
    [/\bbarat[ao]s?\b/, (b) => b.preco <= C.faixas[0]],
  ];

  const indice = new Map(
    MM.bikes.map((b) => [
      b.id,
      new Set(
        limpar(
          [
            b.nome,
            MM.tipo(b.tipo).nome,
            APELIDOS[b.tipo],
            "aro",
            b.aro,
            b.cor,
            OUTRAS_CORES.map(([er, nome]) => (er.test(b.cor) ? nome : "")).join(" "),
            b.quadro,
            "freio",
            b.freio,
            TEM_SUSPENSAO[b.suspensao],
            b.marchas && `${b.marchas} marchas`,
            b.motor && `motor ${b.motor}`,
            b.ano,
            b.preco,
            b.frase,
            b.uso.map((u) => MM.USOS[u]).join(" "),
            b.terreno.map((t) => MM.TERRENOS[t]).join(" "),
            b.usada ? "usada seminova" : "nova",
            b.dobravel && "dobrável",
          ]
            .filter(Boolean)
            .join(" ")
        ).split(" ")
      ),
    ])
  );
  const vocabulario = [...new Set([...indice.values()].flatMap((p) => [...p]))];

  function palavrasQueServem(p) {
    if (/\d/.test(p)) return vocabulario.filter((v) => v === p || v.startsWith(p + "."));
    const r = raiz(p);
    const certas = vocabulario.filter((v) => v.startsWith(p) || raiz(v).startsWith(r));
    if (certas.length || r.length < 5) return certas;
    return vocabulario.filter(
      (v) => v[0] === r[0] && [-1, 0, 1].some((d) => umaLetra(raiz(v).slice(0, r.length + d), r))
    );
  }

  /* devolve um teste: esta bike atende o que foi escrito? */
  function entender(busca) {
    const testes = [];
    let t = limpar(busca);
    FRASES.forEach(([er, fn]) => {
      t = t.replace(er, (_, ...g) => {
        testes.push((b) => fn(b, ...g));
        return " ";
      });
    });
    t.split(" ")
      .filter(
        (p) => (p.length > 1 || /\d/.test(p)) && !VAZIAS.has(p) && !umaLetra(raiz(p), "biciclet")
      )
      .forEach((p) => {
        const servem = palavrasQueServem(p);
        testes.push((b) => servem.some((v) => indice.get(b.id).has(v)));
      });
    return (b) => testes.every((f) => f(b));
  }
  let ultima = { texto: null, teste: null }; // a mesma busca é usada para contar cada filtro
  const atendeBusca = (b, texto) => {
    if (ultima.texto !== texto) ultima = { texto, teste: entender(texto) };
    return ultima.teste(b);
  };

  MM.faixas = () => {
    const f = C.faixas;
    return [
      { id: `0-${f[0]}`, de: 0, ate: f[0], nome: `Até ${MM.moedaCurta(f[0])}` },
      ...f.slice(1).map((ate, i) => ({
        id: `${f[i]}-${ate}`,
        de: f[i],
        ate,
        nome: `${MM.moedaCurta(f[i])} a ${MM.moedaCurta(ate)}`,
      })),
      {
        id: `${f[f.length - 1]}-mais`,
        de: f[f.length - 1],
        ate: Infinity,
        nome: `Acima de ${MM.moedaCurta(f[f.length - 1])}`,
      },
    ];
  };

  const TESTES = {
    tipo: (b, v) => b.tipo === v,
    aro: (b, v) => b.aro === v,
    uso: (b, v) => b.uso.includes(v),
    preco: (b, v) => {
      const f = MM.faixas().find((x) => x.id === v);
      return !f || (b.preco > f.de && b.preco <= f.ate);
    },
    busca: atendeBusca,
  };

  /* ignorar serve para contar quantas bikes cada opção de um filtro teria */
  MM.filtrar = (filtros, ignorar) =>
    MM.bikes.filter((b) =>
      Object.keys(TESTES).every((k) => k === ignorar || !filtros[k] || TESTES[k](b, filtros[k]))
    );

  MM.ordenar = (lista, ordem) => {
    const l = [...lista];
    if (ordem === "menor") return l.sort((a, b) => a.preco - b.preco);
    if (ordem === "maior") return l.sort((a, b) => b.preco - a.preco);
    if (ordem === "nome") return l.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
    // ordem da vitrine: uma de cada tipo por vez. Primeiro as capas, depois da mais barata para a mais cara.
    const capas = Object.values(C.capas);
    const filas = C.tipos.map((t) =>
      l
        .filter((b) => b.tipo === t.id)
        .sort((a, b) => capas.includes(b.id) - capas.includes(a.id) || a.preco - b.preco)
    );
    const saida = [];
    for (let i = 0; saida.length < l.length; i++) {
      filas.forEach((f) => {
        if (f[i]) saida.push(f[i]);
      });
      if (i > l.length) break;
    }
    return saida;
  };

  MM.maisBarata = (lista) => lista.reduce((a, b) => (b.preco < a.preco ? b : a));

  /* bike de preço mais próximo do alvo, sem repetir as que já saíram */
  MM.destaques = () => {
    const usadas = new Set();
    return C.destaques
      .map((r) => {
        let b = typeof r === "string" ? MM.bike(r) : null;
        if (!b && typeof r === "object") {
          const serve = MM.bikes.filter(
            (x) =>
              !usadas.has(x.id) && (!r.tipo || x.tipo === r.tipo) && (!r.aro || x.aro === r.aro)
          );
          b = serve.sort((x, y) => Math.abs(x.preco - r.preco) - Math.abs(y.preco - r.preco))[0];
        }
        if (b) usadas.add(b.id);
        return b;
      })
      .filter(Boolean);
  };

  MM.misto = (b) =>
    b.terreno.includes("misto") || (b.terreno.includes("terra") && b.terreno.includes("asfalto"));
  MM.piso = (b) => (MM.misto(b) ? "Asfalto e terra" : MM.TERRENOS[b.terreno[0]]);

  /* parecidas: mesmo tipo e preço próximo valem mais; mesmo aro e uso desempatam. Criança só com criança. */
  MM.parecidas = (bike, quantas = 4) =>
    MM.bikes
      .filter((b) => b.id !== bike.id && (b.tipo === "infantil") === (bike.tipo === "infantil"))
      .map((b) => ({
        b,
        nota:
          (b.tipo === bike.tipo ? 4 : 0) +
          (b.aro === bike.aro ? 1 : 0) +
          b.uso.filter((u) => bike.uso.includes(u)).length -
          Math.abs(Math.log(b.preco / bike.preco)) * 1.6,
      }))
      .sort((x, y) => y.nota - x.nota)
      .slice(0, quantas)
      .map((x) => x.b);

  /* qual é a sua? --------------------------------------------------
     Cada pergunta é um teste. "Servem" passa nos três; "quase" falha em um só, e o site diz em qual. */
  const SERVE = {
    trabalho: ["trabalho", "cidade"],
    passeio: ["passeio", "cidade"],
    trilha: ["trilha"],
    treino: ["treino"],
    crianca: ["crianca"],
  };

  const servePara = (b, objetivo) =>
    (b.tipo === "infantil") === (objetivo === "crianca") &&
    b.uso.some((u) => SERVE[objetivo].includes(u));
  const andaEm = (b, terreno) => MM.misto(b) || b.terreno.includes(terreno);
  const teto = (limite) => Number(limite) || Infinity; // "livre" não tem teto

  /* quantas ainda servem com o que já foi respondido */
  MM.combinam = ({ objetivo, terreno, limite }) =>
    MM.bikes.filter(
      (b) =>
        (!objetivo || servePara(b, objetivo)) &&
        (!terreno || andaEm(b, terreno)) &&
        b.preco <= teto(limite)
    ).length;

  MM.escolher = ({ objetivo, terreno, limite }) => {
    const max = teto(limite);
    const candidatas = MM.bikes.filter((b) => servePara(b, objetivo));
    const servem = candidatas.filter((b) => andaEm(b, terreno) && b.preco <= max);
    const nota = (b) =>
      (b.uso.includes(SERVE[objetivo][0]) ? 2 : 0) + (b.terreno.includes(terreno) ? 1 : 0);
    const porPreco = (l) => [...l].sort((a, b) => a.preco - b.preco);

    let tres = porPreco(servem);
    if (tres.length > 3) {
      const melhores = tres.filter((b) => nota(b) === Math.max(...tres.map(nota)));
      // entre as mais indicadas: uma barata, uma do meio e uma perto do limite
      tres =
        melhores.length >= 3
          ? [
              melhores[0],
              melhores[Math.floor((melhores.length - 1) / 2)],
              melhores[melhores.length - 1],
            ]
          : porPreco([...tres].sort((a, b) => nota(b) - nota(a) || a.preco - b.preco).slice(0, 3));
    }
    // quase é quase: até 70% acima do limite. Se nenhuma chega nisso, mostra só a mais perto.
    const falham =
      servem.length > 2
        ? []
        : porPreco(candidatas.filter((b) => andaEm(b, terreno) !== b.preco <= max));
    const perto = falham.filter((b) => b.preco <= max * 1.7).slice(0, 3);
    const quase = perto.length || servem.length ? perto : falham.slice(0, 1);
    return {
      total: servem.length,
      servem: tres.map((bike) => ({ bike, motivo: motivo(bike, objetivo, max) })),
      quase: quase.map((bike) => ({
        bike,
        falta:
          bike.preco > max
            ? `Passa ${MM.moedaCurta(bike.preco - max)} do seu limite.`
            : `É de ${MM.piso(bike).toLowerCase()}.`,
      })),
    };
  };

  /* A razão da escolha usa só o que está na ficha da bike. */
  function motivo(b, objetivo, max) {
    const tem = [];
    if (b.motor) tem.push("motor para ajudar na subida");
    if (objetivo === "crianca") {
      const linha = C.tamanhos.infantil.find((t) => t.aro === b.aro);
      const faixa = linha && MM.faixaDeAltura("infantil", linha);
      tem.push(
        linha
          ? `aro ${b.aro}, para criança ${/^\d/.test(faixa) ? "de " : ""}${faixa}`
          : `aro ${b.aro}`
      );
      if (b.marchas === 1) tem.push("sem marcha para atrapalhar");
    } else if (objetivo === "trilha") {
      if (b.suspensao === "Full") tem.push("suspensão nas duas rodas");
      if (b.suspensao === "Dianteira") tem.push("suspensão na frente");
      if (/^Disco/.test(b.freio))
        tem.push(b.freio === "Disco" ? "freio a disco" : "freio a disco hidráulico");
    } else {
      if (b.tipo === "speed") tem.push("pneu fino, que rola fácil no asfalto");
      if (b.marchas > 1) tem.push(`${b.marchas} marchas`);
      if (b.marchas === 1) tem.push("uma marcha só, sem câmbio para regular");
      if (objetivo === "treino" && b.quadro) tem.push(`quadro de ${b.quadro.toLowerCase()}`);
      if (b.suspensao !== "Rígida") tem.push("suspensão na frente para segurar os buracos");
      if (/^Disco/.test(b.freio)) tem.push("freio a disco");
      if (b.freio === "V-brake") tem.push("freio V\u2011brake, fácil de regular");
      if (b.freio === "Contrapedal") tem.push("freio no pedal, sem cabo na mão");
    }
    if (tem.length < 2 && objetivo !== "crianca") tem.push(`aro ${b.aro}`);
    const sobra = max - b.preco;
    const conta =
      max === Infinity
        ? ""
        : sobra === 0
          ? " Bate certinho com o seu limite."
          : ` Fica ${MM.moedaCurta(sobra)} abaixo do seu limite.`;
    return `${MM.maiuscula(MM.lista(tem.slice(0, 2)))}.${conta}`;
  }

  /* medidas tiradas da foto ----------------------------------------
     A roda diz a escala: um aro 29 tem 73,6 cm de altura com pneu. Dividindo pelos px dela na foto,
     cada px da bike vira milímetro. */
  const RODA = {
    29: 736,
    28: 700,
    700: 682,
    27.5: 698,
    26: 662,
    24: 608,
    20: 506,
    18: 455,
    16: 405,
    14: 355,
    12: 312,
  };
  const rodaCerta = (b) =>
    (b.rodas || []).filter(Boolean).sort((x, y) => (y.conf || 0) - (x.conf || 0))[0]; // a medida com mais certeza

  /* tamanho entre as bikes: 1 = uma aro 29 num palco de 1200 */
  const PADRAO = 736 / 424;
  MM.escalaReal = (b) => {
    const r = rodaCerta(b);
    if (!r || !RODA[b.aro]) return 1;
    return Math.min(1.12, Math.max(0.45, RODA[b.aro] / (2 * r.r) / PADRAO));
  };

  /* em cm. Devolve null quando a foto não dá certeza: roda mal medida ou bike fotografada de lado e de frente ao mesmo tempo. */
  MM.medidas = (b) => {
    const r = rodaCerta(b);
    if (!r || r.conf < 0.65 || b.perfil === false || !b.caixa || b.caixa.length < 4 || !RODA[b.aro])
      return null;
    const cm = RODA[b.aro] / (2 * r.r) / 10,
      [x0, topo, x1, xSem] = b.caixa;
    const chao = Math.max(...b.rodas.filter(Boolean).map((x) => x.chao));
    return {
      cm,
      chao,
      comp: Math.round((x1 - x0) * cm),
      alt: Math.round((chao - topo) * cm),
      semRoda: Math.round((xSem - x0) * cm),
    };
  };

  /* cabe aí? ---------------------------------------------------------
     Testa a bike nas duas rodas, empinada, inclinada e, por fim, sem a roda da frente. */
  MM.FOLGA = 5; // cm
  MM.caber = (m, { id, l, a }) => {
    const L = l - MM.FOLGA,
      A = a - MM.FOLGA;
    const girada = (comp, graus) => {
      const r = (graus * Math.PI) / 180,
        sen = Math.abs(Math.sin(r)),
        cos = Math.abs(Math.cos(r));
      return { graus, w: comp * cos + m.alt * sen, h: comp * sen + m.alt * cos };
    };
    const angulos = [
      0,
      90,
      ...(id === "parede" ? [] : Array.from({ length: 17 }, (_, i) => (i + 1) * 5)),
    ];
    const tentar = (comp) => angulos.map((g) => girada(comp, g)).find((t) => t.w <= L && t.h <= A);
    const inteira = tentar(m.comp),
      sem = !inteira && id !== "parede" && tentar(m.semRoda);
    const jeito = inteira || sem;
    if (jeito)
      return {
        cabe: true,
        semRoda: !inteira,
        ...jeito,
        sobraL: Math.round(l - jeito.w),
        sobraA: Math.round(a - jeito.h),
      };
    // não coube de jeito nenhum: mostra a posição em que falta menos
    const semRoda = id !== "parede";
    const falta = [0, 90]
      .map((g) => girada(semRoda ? m.semRoda : m.comp, g))
      .map((t) => ({
        ...t,
        faltaL: Math.max(0, Math.ceil(t.w - L)),
        faltaA: Math.max(0, Math.ceil(t.h - A)),
      }))
      .sort((x, y) => x.faltaL + x.faltaA - y.faltaL - y.faltaA)[0];
    return { cabe: false, semRoda, ...falta };
  };
})(window.MM);
