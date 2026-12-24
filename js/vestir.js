/* Minha Magrela
   vestir.js: o mesmo site com o nome, a cidade, a cor e o horário de outra loja.
   Roda logo depois do config.js e troca os valores antes de a página nascer.

   O link (#vista-bike-do-ze-codigo) leva só o que está em CAMPOS. WhatsApp e endereço
   nunca entram: com eles, alguém poderia usar a página para se passar por uma loja real. */
(function (MM) {
  "use strict";
  const C = window.CONFIG;
  const GUARDADO = "minha-magrela:roupa";
  const LETRAS = "abcdefghijklmnopqrstuvwxyz234567"; // base32: cabe em letras e números

  const original = {
    linha1: C.loja.placa[0],
    linha2: C.loja.placa[1],
    cidade: C.loja.cidade,
    cor: "#073369",
    abre: C.horario.semana[1][0],
    fecha: C.horario.semana[1][1],
    pix: C.pagamento.descontoPix,
  };
  const fabrica = {
    mapa: C.loja.mapa,
    semana: C.horario.semana.map((h) => h && [...h]),
    deixarAte: C.oficina.deixarAte,
    nome: C.loja.nome,
  };
  let roupa = null; // null = o site original

  /* conferência: o que vem de fora só passa se fizer sentido -------------- */
  /* corta por palavra inteira, nunca no meio, e não deixa "e", "do" sobrando no fim */
  function caber(t, max) {
    if (t.length <= max) return t;
    const [primeira, ...resto] = t.split(" ");
    const cabe = resto.reduce(
      (s, p) => (s.fim || `${s.t} ${p}`.length > max ? { ...s, fim: true } : { t: `${s.t} ${p}` }),
      { t: primeira }
    ).t;
    return cabe.slice(0, max + 6).replace(/\s+(?:e|de|do|da|dos|das|em|&)$/i, "");
  }

  function texto(v, max) {
    let t = String(v || "")
      .replace(/[^\p{Script=Latin}\d &'.ºª-]/gu, "")
      .replace(/\.(?=\S)/g, "") // "Cia. do Pedal" pode, "loja.com" não
      .replace(/\s+/g, " ")
      .trim();
    t = caber(t, max);
    if ((t.match(/\d/g) || []).length > 4) t = t.replace(/\d/g, "").replace(/^[ -]+|[ -]+$/g, ""); // "Bike 29" pode, telefone não
    return t;
  }
  const numero = (v, min, max, padrao) => {
    const n = Math.round(Number(v));
    return n >= min && n <= max ? n : padrao;
  };

  function conferir(r) {
    const linha1 = texto(r.linha1, 18),
      linha2 = texto(r.linha2, 18),
      semNome = !linha1 && !linha2;
    return {
      linha1: semNome ? original.linha1 : linha1 || linha2,
      linha2: semNome ? original.linha2 : linha1 ? linha2 : "",
      cidade: texto(r.cidade, 26) || original.cidade,
      cor: /^#[0-9a-f]{6}$/i.test(r.cor) ? r.cor.toLowerCase() : original.cor,
      abre: numero(r.abre, 5, 12, original.abre),
      fecha: numero(r.fecha, 13, 23, original.fecha),
      pix: numero(r.pix, 0, 20, original.pix),
    };
  }

  /* link ------------------------------------------------------------------- */
  const CAMPOS = ["linha1", "linha2", "cidade", "cor", "abre", "fecha", "pix"];

  /* dois números no fim conferem o resto: link cortado no caminho não passa por outro */
  const conta = (t) =>
    String([...new TextEncoder().encode(t)].reduce((s, b) => (s * 31 + b) % 97, 7)).padStart(
      2,
      "0"
    );

  function codificar(r) {
    const dados = CAMPOS.map((k) => r[k]).join("|");
    const bytes = new TextEncoder().encode(`${dados}|${conta(dados)}`);
    let bits = "";
    bytes.forEach((b) => {
      bits += b.toString(2).padStart(8, "0");
    });
    const codigo = bits
      .match(/.{1,5}/g)
      .map((p) => LETRAS[parseInt(p.padEnd(5, "0"), 2)])
      .join("");
    // o começo é só para gente ler; quem vale é o código no fim
    const legivel = `${r.linha1} ${r.linha2}`
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    return `#vista-${legivel ? legivel + "-" : ""}${codigo}`;
  }

  function decodificar(hash) {
    const achou = /^#vista-(?:[a-z0-9-]*-)?([a-z2-7]{12,300})$/.exec(hash || "");
    if (!achou) return null;
    try {
      const bits = [...achou[1]]
        .map((l) => LETRAS.indexOf(l).toString(2).padStart(5, "0"))
        .join("");
      const bytes = (bits.match(/.{8}/g) || []).map((b) => parseInt(b, 2));
      const partes = new TextDecoder("utf-8", { fatal: true })
        .decode(new Uint8Array(bytes))
        .split("|");
      const [prova] = partes.splice(CAMPOS.length, 1);
      const inteiro =
        prova === undefined
          ? partes.every((p, i) => p || i === 1) && partes[6] !== "1"
          : prova === conta(partes.join("|"));
      if (partes.length !== CAMPOS.length || !inteiro) return null;
      return conferir(Object.fromEntries(CAMPOS.map((k, i) => [k, partes[i]])));
    } catch {
      return null;
    }
  }

  /* cor ----------------------------------------------------------------------- */
  const canais = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const hexa = (c) => "#" + c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
  function contrasteComBranco(c) {
    const [r, g, b] = c.map((v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
  }
  function escurecer(hex, alvo) {
    let c = canais(hex);
    while (contrasteComBranco(c) < alvo) c = c.map((v) => v * 0.97);
    return hexa(c);
  }
  const TINTA = "#15181d"; // letra escura, a mesma da borda da placa amarela
  /* chapa = placa e faixas, na cor escolhida; cor clara ganha letra escura. texto = a mesma cor, escura o bastante para ler no branco */
  function tons(hex) {
    const clara = contrasteComBranco(canais(hex)) < 3.95;
    return { clara, chapa: clara ? hex : escurecer(hex, 4.5), texto: escurecer(hex, 6.2) };
  }

  /* aplicar ------------------------------------------------------------------ */
  function aplicar(nova) {
    roupa = nova && conferir(nova);
    if (roupa && CAMPOS.every((k) => roupa[k] === original[k])) roupa = null; // igual ao original não é prévia
    const r = roupa || original;
    C.loja.placa = [r.linha1, r.linha2];
    C.loja.nome = roupa ? `${r.linha1} ${r.linha2}`.trim() : fabrica.nome;
    C.loja.cidade = r.cidade;
    C.loja.mapa = roupa
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(r.cidade)}`
      : fabrica.mapa;
    C.horario.semana = fabrica.semana.map((h) => (h && roupa ? [r.abre, r.fecha] : h));
    C.oficina.deixarAte = roupa ? r.fecha - 1 : fabrica.deixarAte;
    C.pagamento.descontoPix = r.pix;

    const { clara, chapa, texto } = tons(r.cor),
      raiz = document.documentElement;
    const cores = {
      "--azul": texto,
      "--azul-fundo": hexa(canais(texto).map((v) => v * 0.66)),
      "--chapa": chapa,
      "--na-chapa": clara && TINTA,
      "--na-chapa-leve": clara ? TINTA : "#ffffff",
    };
    Object.entries(cores).forEach(([nome, v]) => {
      if (r.cor !== original.cor && v) raiz.style.setProperty(nome, v);
      else raiz.style.removeProperty(nome);
    });
    raiz.classList.toggle("clara", clara);
    const tema = document.querySelector('meta[name="theme-color"]');
    if (tema) tema.content = chapa;
    document.documentElement.classList.toggle("vestida", !!roupa);

    try {
      if (roupa) sessionStorage.setItem(GUARDADO, codificar(roupa));
      else sessionStorage.removeItem(GUARDADO);
    } catch {
      /* segue sem guardar */
    }
    if (MM.avisar) MM.avisar("vestiu");
  }

  /* "Bike do Zé" vira "Bike" e "do Zé": o corte que deixa as duas linhas mais parecidas */
  function dividir(nome) {
    const p = nome.trim().split(/\s+/);
    const cortes = p.map((_, i) => [p.slice(0, i + 1).join(" "), p.slice(i + 1).join(" ")]);
    const maior = ([a, b]) => Math.max(a.length, b.length);
    const [linha1, linha2] = cortes.reduce((a, b) => (maior(b) < maior(a) ? b : a));
    return { linha1, linha2 };
  }

  MM.vestir = {
    dividir,
    atual: () => roupa,
    original,
    aplicar,
    tirar: () => aplicar(null),
    doLink: decodificar,
    link: () => MM.endereco(roupa ? codificar(roupa) : ""),
    escureceu: () => !!roupa && tons(roupa.cor).texto !== roupa.cor,
  };

  let guardada = null;
  try {
    guardada = sessionStorage.getItem(GUARDADO);
  } catch {
    /* navegador sem memória */
  }
  const inicial = decodificar(location.hash) || decodificar(guardada);
  if (inicial) aplicar(inicial);
})((window.MM = window.MM || {}));
