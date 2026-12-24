/* Minha Magrela
   pecas.js: pedaços de tela que se repetem. A bike aparece sempre do mesmo jeito:
   no mesmo palco 3:2, com a sombra embaixo de cada pneu. */
(function (MM) {
  "use strict";
  const { html, icone } = MM;

  /* As medidas das rodas vêm da ficha (px num palco de 1200x800). chao = onde o pneu encosta. */
  MM.palco = (b, { grande = false, logo = false, alt, classe = "" } = {}) => {
    const pes = (b.rodas || [])
      .filter(Boolean)
      .map(
        (r) =>
          html`<i style="--x:${(r.x / 12).toFixed(2)}%;--y:${((r.chao || Math.min(r.y + r.r, 744)) / 8).toFixed(2)}%;--r:${(r.r / 12).toFixed(2)}%"></i>`
      );
    const fonte = grande
      ? html`src="${b.img}" srcset="${b.mini} 600w, ${b.img} 1200w" sizes="(max-width: 999px) 96vw, 62vw"`
      : html`src="${b.mini}" srcset="${b.mini} 600w, ${b.img} 1200w" sizes="(max-width: 599px) 200px, (max-width: 999px) 46vw, 30vw"`;
    return html`<span class="palco ${classe}">${pes}<img ${fonte} width="1200" height="800" alt="${alt ?? descrever(b)}" ${
      logo ? html`fetchpriority="high"` : html`loading="lazy" decoding="async"`
    }></span>`;
  };

  const descrever = (b) => `${b.nome}, ${b.cor.toLowerCase()}, vista de lado`;

  /* "Aro 29, 12 marchas, freio a disco": só o que está na ficha */
  const FREIOS = {
    "Disco hidráulico": "disco hidráulico",
    Disco: "freio a disco",
    "V-brake": "freio V\u2011brake",
    Ferradura: "freio ferradura",
    Contrapedal: "freio no pedal",
    Tambor: "freio a tambor",
    "Sem freio": "sem freio nem pedal",
  };
  const SUSPENSOES = { Full: "suspensão nas duas rodas", Dianteira: "suspensão na frente" };
  MM.resumo = (b) =>
    MM.maiuscula(
      [
        `aro ${b.aro}`,
        b.marchas > 1
          ? `${b.marchas} marchas`
          : b.marchas === 1
            ? "sem marcha"
            : SUSPENSOES[b.suspensao],
        b.motor ? "motor elétrico" : FREIOS[b.freio] || b.freio,
      ]
        .filter(Boolean)
        .join(", ")
    );

  /* CC BY e CC BY-SA pedem autor, licença e o que mudou na foto.
     retocada = raio, cabo ou pé de pneu que estava tampado foi refeito a partir da própria foto. */
  MM.creditoBike = (b, curto) => {
    const persp = b.perspectiva !== false;
    return MM.credito(
      b.foto,
      curto
        ? `Alterada: ${MM.lista(["fundo", "cor", persp && "perspectiva", b.retocada && "retoque"].filter(Boolean))}.`
        : `Foto alterada: fundo removido, ${persp ? "cor e perspectiva ajustadas" : "cor ajustada"}${b.retocada ? ", partes tampadas ou apagadas refeitas a partir da própria foto" : ""}.`
    );
  };

  MM.credito = (f, mudou) => {
    if (/^Enviada/.test(f.licenca))
      return html`Foto de divulgação da marca, enviada pelo dono do projeto. ${mudou}`;
    const autor = f.fonte
      ? html`<a class="elo" href="${f.fonte}" target="_blank" rel="noopener">${f.autor}</a>`
      : f.autor;
    const licenca = f.licencaUrl
      ? html`<a class="elo" href="${f.licencaUrl}" target="_blank" rel="noopener license">${f.licenca}</a>`
      : f.licenca;
    return html`Foto: ${autor}, ${licenca}. ${mudou}`;
  };

  /* Foto de ambiente (js/ambiente.js). Se ainda não existir, fica um fundo da paleta no lugar. */
  MM.fotoAmbiente = (chave, { classe = "", logo = false, tamanhos = "100vw" } = {}) => {
    const a = (window.AMBIENTE || {})[chave];
    if (!a) return html`<span class="sem-foto ${classe}"></span>`;
    return html`<img class="${classe}" src="${a.img}" width="${a.w || 1800}" height="${a.h || 1200}" alt="${a.alt || ""}" sizes="${tamanhos}" ${logo ? html`fetchpriority="high"` : html`loading="lazy" decoding="async"`}>`;
  };

  MM.selo = (b) => b.usada && html`<span class="selo">Usada, peça única</span>`;

  MM.botaoComparar = (b) =>
    html`<button class="marca" type="button" data-acao="comparar" data-id="${b.id}" data-foco="comparar-${b.id}" aria-pressed="${
      MM.comparacao.tem(b.id) ? "true" : "false"
    }" aria-label="Comparar ${b.nome}"><span class="marca-caixa">${icone("certo")}</span>Comparar</button>`;

  MM.botaoComprar = (b) =>
    html`<button class="botao botao-baixo" type="button" data-acao="comprar" data-id="${b.id}" data-foco="comprar-${b.id}">Comprar<span class="oculto"> ${b.nome}</span></button>`;

  /* Card: o nome é o link e cobre o card inteiro; Comprar e Comparar ficam por cima.
     simples = só foto, nome e preço (bikes parecidas). destaque = sem a linha de resumo (página inicial). */
  MM.cartao = (
    b,
    { nivel = "h2", simples = false, destaque = false, motivo = "", real = 1 } = {}
  ) => html`
    <li class="cartao" data-id="${b.id}" ${real < 1 && html`style="--real:${real.toFixed(3)}"`}>
      ${MM.palco(b)}
      <div class="cartao-texto">
        ${MM.cru(`<${nivel} class="cartao-nome">`)}<a href="#bike-${b.id}">${b.nome}</a>${MM.cru(`</${nivel}>`)}
        ${!destaque && html`<p class="cartao-resumo">${MM.selo(b)}${motivo || MM.resumo(b)}</p>`}
        <div class="cartao-pe">
          <p><span class="preco">${MM.moeda(b.preco)}</span><small>${MM.config.pagamento.parcelas}x de ${MM.moeda(MM.parcela(b.preco))}</small></p>
          ${!simples && MM.botaoComprar(b)}
        </div>
      </div>
      ${destaque ? MM.selo(b) : !simples && MM.botaoComparar(b)}
    </li>`;

  /* Lista na mesma calçada: todas na mesma escala, e a maior ocupa o card inteiro. */
  MM.cartoes = (bikes, opcoes = () => ({})) => {
    const reais = bikes.map(MM.escalaReal),
      maior = Math.max(...reais);
    return bikes.map((b, i) => MM.cartao(b, { real: reais[i] / maior, ...opcoes(b, i) }));
  };

  /* Embaixo do botão do WhatsApp. No projeto conceito (config.js) diz para quem a mensagem vai. */
  MM.notaDoPedido = (texto, sempre = "") =>
    html`<p class="pequeno leve">${sempre} ${
      MM.config.conceito
        ? "Projeto conceito: esta mensagem chega em quem fez o site. Nada é cobrado."
        : texto
    }</p>`;

  /* link para mandar a outra pessoa: o endereço aparece depois do toque, já selecionado */
  MM.blocoLink = (id, texto, hash) => html`<div class="mandar-link">
    <button class="botao botao-contorno botao-baixo" type="button" data-acao="copiar" data-campo="${id}" data-foco="${id}">${icone("elo")}<span>${texto}</span></button>
    <input class="entrada" id="${id}" readonly aria-label="Link para copiar" value="${MM.endereco(hash)}" hidden></div>`;
  MM.linkCortado = () =>
    html`<p class="erro">${icone("alerta")}Este link veio cortado. Peça de novo para quem mandou.</p>`;
  MM.sairam = (n) =>
    n === 1 ? "Uma bike deste link saiu do catálogo." : `${n} bikes deste link saíram do catálogo.`;

  const iconeZap = html`<svg class="ic ic-cheio" aria-hidden="true"><use href="#ic-zap"/></svg>`;

  /* Botão que manda o pedido. Depois do toque ele dá lugar à hora em que o pedido saiu. */
  MM.mandar = ({ id, texto, link, pronto = true, enviado, limpar }) =>
    enviado
      ? html`<div class="enviado" role="status">
        <p><strong>Pedido montado às ${enviado.hora}</strong>Se o WhatsApp não abriu, mande de novo.</p>
        <div class="enviado-botoes">
          <a class="botao botao-contorno botao-baixo" id="${id}" data-foco="${id}" href="${link}" target="_blank" rel="noopener">${iconeZap}Mandar de novo</a>
          <button class="botao-texto" type="button" data-acao="${limpar.acao}">${limpar.texto}</button>
        </div>
        <a class="botao-texto" href="#balcao">Ver como chega na loja</a>
      </div>`
      : html`<a class="botao botao-largo" id="${id}" data-foco="${id}" href="${link}" ${pronto && html`target="_blank" rel="noopener"`}>${iconeZap}${texto}</a>`;
})(window.MM);
