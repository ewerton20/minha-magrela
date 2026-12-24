/* Minha Magrela
   bike.js: a página de cada bike. Foto grande, preço, tamanho pela altura, ficha e parecidas. */
(function (MM) {
  "use strict";
  const { $, html, icone, moeda, config: C, estado: E } = MM;
  const tela = $("#tela-bike");
  let bike = null;
  let escolhido = ""; // tamanho tocado à mão

  /* ficha: campo sem informação não aparece */
  MM.fichaCompleta = (b) =>
    [
      ["Tipo", MM.tipo(b.tipo).nome],
      ["Estado", b.usada ? "Usada, peça única" : null],
      ["Aro", b.aro],
      ["Marchas", b.marchas == null ? null : b.marchas > 1 ? String(b.marchas) : "Uma só"],
      ["Motor", b.motor],
      ["Freio", b.freio],
      [
        "Suspensão",
        { Full: "Nas duas rodas", Dianteira: "Na frente", Rígida: "Não tem" }[b.suspensao] ||
          b.suspensao,
      ],
      ["Quadro", b.quadro],
      ["Dobrável", b.dobravel && "Sim"],
      ["Cor", b.cor],
      ["Ano", b.ano && String(b.ano)],
      ["Boa para", MM.maiuscula(MM.lista(b.uso.map((u) => MM.USOS[u].toLowerCase())))],
      ["Piso", MM.piso(b)],
    ].filter(([, v]) => v);

  /* O chão embaixo da bike mostra os cinco dados que mais se pergunta. A ficha traz os outros. */
  const NO_CHAO = ["Aro", "Marchas", "Motor", "Freio", "Suspensão", "Quadro", "Cor"];
  function dividir(b) {
    const tudo = MM.fichaCompleta(b);
    const chao = NO_CHAO.map((n) => tudo.find(([r]) => r === n))
      .filter(Boolean)
      .slice(0, 5);
    return { chao, resto: tudo.filter((l) => !chao.includes(l)) };
  }

  /* o link de voltar diz para onde volta */
  function volta() {
    const de = MM.anterior();
    if (de && de.tela === "bikes") return de.tipo ? MM.tipo(de.tipo).titulo : "Todas as bikes";
    return MM.tipo(bike.tipo).titulo;
  }

  function pintar() {
    const b = bike,
      { chao, resto } = dividir(b);
    MM.pintar(
      tela,
      html`
      <div class="ficha">
        <div class="ficha-cena miolo">
          <p class="caminho"><a class="botao-texto" href="#bikes-${b.tipo}" data-acao="voltar">${icone("volta")}${volta()}</a></p>
          <div class="ficha-foto">${MM.palco(b, { grande: true, logo: true })}</div>
          <div class="ficha-texto">
            <h1 class="titulo">${b.nome}</h1>
            <p class="ficha-frase">${b.usada && html`<span class="selo">Usada, peça única</span>`}${b.frase}</p>
            <div class="ficha-preco">
              <span class="preco">${moeda(b.preco)}</span>
              ${C.pagamento.descontoPix > 0 && html`<p><strong>${moeda(MM.pix(b.preco))}</strong> no Pix, ${C.pagamento.descontoPix}% a menos</p>`}
              <p><strong>${C.pagamento.parcelas}x de ${moeda(MM.parcela(b.preco))}</strong> no cartão, ${MM.juros()}</p>
            </div>
            <div class="ficha-acoes">
              <button class="botao" type="button" data-acao="por-na-sacola">${icone("sacola")}Colocar na sacola</button>
              <a class="botao botao-contorno perguntar" href="#" target="_blank" rel="noopener"><svg class="ic ic-cheio" aria-hidden="true"><use href="#ic-zap"/></svg>Perguntar no WhatsApp</a>
              <div class="ficha-extras">${MM.botaoComparar(b)}${MM.medidas(b) && html`<a class="botao-texto" href="#bike-${b.id}-cabe">Cabe no elevador?</a>`}</div>
            </div>
          </div>
        </div>
        <div class="ficha-calcada"><dl class="miolo">${chao.map(([r, v]) => html`<div><dt>${r}</dt><dd>${v}</dd></div>`)}</dl></div>
      </div>

      <div class="miolo ficha-meio">
        <section class="medida painel" aria-labelledby="t-medida"></section>
        <section class="dados" aria-labelledby="t-dados">
          <h2 class="titulo titulo-m" id="t-dados">Mais sobre ela</h2>
          <dl>${resto.map(([r, v]) => html`<div><dt>${r}</dt><dd>${v}</dd></div>`)}</dl>
          <p class="pequeno leve credito">${MM.creditoBike(b)}</p>
        </section>
      </div>

      <section class="cabe miolo" aria-labelledby="t-cabe"></section>

      <section class="secao miolo" aria-labelledby="t-parecidas">
        <h2 class="titulo titulo-g titulo-secao" id="t-parecidas">Parecidas com esta</h2>
        <ul class="grade grade-rua grade-4">${MM.cartoes(MM.parecidas(b), () => ({ nivel: "h3", simples: true }))}</ul>
      </section>`
    );
    pintarMedida();
    MM.pintarCabe($(".cabe", tela), b);
  }

  /* tamanho pela altura ------------------------------------------------- */
  const infantil = () => bike.tipo === "infantil";
  const campoAltura = () => (infantil() ? "alturaCrianca" : "altura");
  const informou = () => E[campoAltura()] > 0;
  const LIMITES = { altura: [145, 205], alturaCrianca: [85, 155] };

  /* Antes de a pessoa dizer a altura, a régua de criança nasce no meio da faixa desta bike. */
  function meioDaFaixa() {
    const tabela = C.tamanhos.infantil,
      linha = MM.linhaInfantil(bike),
      antes = tabela[tabela.indexOf(linha) - 1];
    const [min, max] = LIMITES.alturaCrianca;
    return Math.round(((antes ? antes.ate : min) + Math.min(max, linha.ate)) / 2);
  }
  const altura = () => E[campoAltura()] || (infantil() ? meioDaFaixa() : 170);
  const ideal = () => MM.tamanhoIdeal(bike.tipo, altura());

  /* o que vai junto no pedido: só depois que a pessoa disse a altura ou tocou num tamanho */
  const tamanhoDoPedido = () =>
    infantil() || MM.tamanhoUnico(bike) ? "" : escolhido || MM.tamanhoSalvo(bike);

  function pintarMedida() {
    const area = $(".medida", tela);
    if (MM.tamanhoUnico(bike) && !infantil()) {
      MM.pintar(
        area,
        html`
        <h2 class="titulo titulo-m" id="t-medida" tabindex="-1">Tamanho único</h2>
        <p class="medida-unica">${
          bike.usada
            ? html`<strong>Confira na loja.</strong> É uma bike usada e só existe esta, do jeito que está na foto. Suba nela antes de levar: a gente mede com você.`
            : html`<strong>Ela regula em você.</strong> Dobrável tem um quadro só: o selim sobe e desce até a sua altura. Venha dobrar e desdobrar antes de levar.`
        }</p>
        <p><a class="botao botao-contorno perguntar" href="#" target="_blank" rel="noopener"><svg class="ic ic-cheio" aria-hidden="true"><use href="#ic-zap"/></svg>${bike.usada ? "Perguntar o tamanho" : "Perguntar na loja"}</a></p>`
      );
      atualizarLinks();
      return;
    }
    const cm = altura(),
      [min, max] = LIMITES[campoAltura()];
    MM.pintar(
      area,
      html`
      <h2 class="titulo titulo-m" id="t-medida" tabindex="-1">${infantil() ? "Serve na criança?" : "Qual é o seu tamanho?"}</h2>
      <div class="regua">
        <div class="regua-topo"><label for="altura">${infantil() ? "Altura da criança" : "Sua altura"}</label><output class="preco" for="altura">${MM.metros(cm)} m</output></div>
        <input id="altura" type="range" min="${min}" max="${max}" step="1" value="${cm}" data-foco="altura" aria-valuetext="${MM.metros(cm)} metro">
        <div class="regua-marcas" aria-hidden="true">${marcas(min, max)}</div>
      </div>
      <div class="medida-resposta"></div>`
    );
    const campo = $("#altura");
    // a roda do marcador gira na conta certa: distância andada / raio (22 px)
    const rolar = (v) => {
      const parte = (v - min) / (max - min);
      campo.style.setProperty("--ate", `${parte * 100}%`);
      campo.style.setProperty(
        "--giro",
        `${((parte * (campo.offsetWidth - 44)) / 22).toFixed(3)}rad`
      );
    };
    const dizer = () => {
      const v = Number(campo.value);
      escolhido = "";
      MM.informarAltura(campoAltura(), v);
      rolar(v);
      campo.setAttribute("aria-valuetext", `${MM.metros(v)} metro`);
      $(".regua output", tela).textContent = `${MM.metros(v)} m`;
      responder();
    };
    rolar(cm);
    campo.addEventListener("input", dizer);
    // quem tem exatamente a altura do marcador só toca nele, sem arrastar
    campo.addEventListener("click", () => {
      if (!informou()) dizer();
    });
    responder();
  }

  /* um risco a cada 10 cm, com o número a cada 20 */
  function marcas(min, max) {
    const l = [];
    for (let v = Math.ceil(min / 10) * 10; v <= max; v += 10)
      l.push([v, ((v - min) / (max - min)) * 100]);
    return l.map(
      ([v, p]) =>
        html`<i style="left:${p.toFixed(2)}%" class="${v % 20 ? "" : "cheia"}">${v % 20 ? "" : MM.metros(v)}</i>`
    );
  }

  const comDe = (tipo, linha) => {
    const f = MM.faixaDeAltura(tipo, linha);
    return /^\d/.test(f) ? `de ${f}` : f;
  };

  function responder() {
    const area = $(".medida-resposta", tela);
    $(".regua", tela).classList.toggle("regua-muda", !informou());
    if (infantil()) MM.pintar(area, respostaInfantil());
    else MM.pintar(area, respostaAdulto());
    atualizarLinks();
  }

  function respostaInfantil() {
    const desta = MM.linhaInfantil(bike);
    if (!informou()) {
      return html`<p class="medida-numero"><span class="titulo">Aro ${bike.aro}</span></p>
        <p>Costuma servir para criança <strong>${comDe("infantil", desta)}</strong>, de ${desta.idade}. Arraste a roda até a altura da sua e confira.</p>`;
    }
    const t = ideal(),
      serve = t === desta;
    const tem = MM.filtrar({ tipo: "infantil", aro: t.aro }).length;
    const menor = Number(t.aro) < Number(bike.aro);
    return html`<p class="medida-numero"><span class="titulo">${serve ? "Serve" : menor ? "Fica grande" : "Fica pequena"}</span></p>
      <div><p aria-live="polite">${
        serve
          ? html`Com ${MM.metros(altura())} m, o aro ${t.aro} é o ponto de partida${bike.aro === t.aro ? "" : `, e esta é aro ${bike.aro}`}.`
          : html`Com ${MM.metros(altura())} m, o aro ${t.aro} costuma ${menor ? "dar mais pé no chão" : "servir por mais tempo"}. Esta é aro ${bike.aro}.`
      }</p>
        ${!serve && tem > 0 && html`<p><a class="elo" href="#bikes-infantil-aro-${t.aro}">Ver ${MM.plural(tem, "bike", "bikes")} aro ${t.aro}</a></p>`}
        <p class="pequeno leve">${bike.usada && "É usada e só existe esta. "}Traga a criança: na loja a gente confere com o pé dela no chão.</p></div>`;
  }

  function respostaAdulto() {
    const lista = C.tamanhos[bike.tipo],
      atual = tamanhoDoPedido(),
      t = ideal();
    const linha = lista.find((x) => MM.rotuloTamanho(x) === atual);
    const outro = linha && informou() && linha !== t;
    return html`
      <fieldset class="tamanhos"><legend class="oculto">Tamanho do quadro</legend>
        ${lista.map(
          (
            x
          ) => html`<label class="opcao"><input type="radio" name="tamanho" value="${MM.rotuloTamanho(x)}" data-foco="tam-${x.quadro}" ${x === linha && html`checked`}>
          <span><b>${x.quadro}</b><small>${x.letra}</small></span></label>`
        )}
      </fieldset>
      <div><p aria-live="polite">${
        !linha
          ? html`Arraste a roda até a sua altura e veja por qual quadro começar. Já sabe o seu? Toque nele.`
          : outro
            ? html`<strong>Quadro ${linha.quadro}</strong> costuma servir para quem tem ${comDe(bike.tipo, linha)}. Para ${MM.metros(altura())} m, comece pelo ${t.quadro}.`
            : html`<strong>${informou() ? "Comece pelo quadro" : "Quadro"} ${linha.quadro}.</strong> Ele costuma servir para quem tem ${comDe(bike.tipo, linha)}.`
      }</p>
        <p class="pequeno leve">É uma tabela de partida. Na loja a gente confirma com você em cima da bike.</p></div>
      ${linha && html`<button class="botao medida-botao" type="button" data-acao="por-na-sacola" data-foco="medida-botao">Colocar na sacola no ${MM.rotuloTamanho(linha)}</button>`}`;
  }

  tela.addEventListener("change", (ev) => {
    if (ev.target.name !== "tamanho") return;
    escolhido = ev.target.value;
    responder();
  });

  function atualizarLinks() {
    const t = tamanhoDoPedido(),
      m = MM.metros(altura());
    const medida = bike.usada
      ? " Qual é o tamanho do quadro?"
      : infantil()
        ? informou()
          ? ` A criança tem ${m} m.`
          : ""
        : t
          ? ` Pelo site, meu tamanho é ${t}${informou() ? `, tenho ${m} m` : ""}.`
          : "";
    const link = MM.zap(
      C.loja.whatsapp,
      `Oi, ${C.loja.nome}! Vi a ${MM.nomeComAro(bike)}${bike.usada ? ", usada" : ""}, por ${moeda(bike.preco)} no site. Ela está disponível?${medida}`
    );
    MM.$$(".perguntar", tela).forEach((a) => {
      a.href = link;
    });
  }

  tela.addEventListener("click", (ev) => {
    if (ev.target.closest("[data-acao='por-na-sacola']")) MM.sacola.por(bike.id, tamanhoDoPedido());
  });

  MM.quando("altura", (deOnde) => {
    if (deOnde === "outra-aba" && !tela.hidden && bike) pintarMedida();
  });

  MM.telas.bike = {
    titulo: (rota) => {
      const b = MM.bike(rota.id);
      return `${b.nome}, ${MM.moedaCurta(b.preco)}`;
    },
    mostrar(rota, { de }) {
      // link para uma parte da mesma página: só rola, sem perder o tamanho escolhido
      if (!(de && de.tela === "bike" && de.id === rota.id)) {
        bike = MM.bike(rota.id);
        escolhido = "";
        pintar();
      }
      if (rota.ancora === "tamanho") return { ancora: "#t-medida", bloco: ".medida" };
      return rota.ancora === "cabe" && $("#t-cabe") ? { ancora: "#t-cabe", bloco: ".cabe" } : null;
    },
  };
})(window.MM);
