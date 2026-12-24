/* Minha Magrela
   comparar.js: até três bikes lado a lado. O que muda entre elas fica em destaque. */
(function (MM) {
  "use strict";
  const { $, html, icone, moeda, config: C, estado: E } = MM;
  const tela = $("#tela-comparar");

  let minha = null; // a comparação que a pessoa tinha antes de abrir um link
  let sairam = 0; // bikes do link que não estão mais no catálogo

  let cortado = false;

  const avisoDoLink = () =>
    (minha || cortado || sairam > 0) &&
    html`<div class="miolo veio-link">
    ${cortado && MM.linkCortado()}
    ${sairam > 0 && html`<p>${MM.sairam(sairam)}</p>`}
    ${minha && html`<p>Comparação aberta por link. <button class="botao-texto" type="button" data-acao="minha-comparacao">Voltar para a minha</button></p>`}</div>`;

  /* Uma linha por característica. Só entra a que pelo menos duas bikes informam. */
  function linhas(bikes) {
    const fichas = bikes.map(
      (b) => new Map([...(b.usada ? [] : [["Estado", "Nova"]]), ...MM.fichaCompleta(b)])
    );
    const l = [...new Set(fichas.flatMap((f) => [...f.keys()]))].map((nome) => ({
      nome,
      valores: fichas.map((f) => f.get(nome)),
    }));
    // com a altura informada, mostra também o quadro de partida de cada uma
    if (E.altura && bikes.every((b) => b.tipo !== "infantil" && !MM.tamanhoUnico(b)))
      l.push({
        nome: `Seu quadro, com ${MM.metros(E.altura)} m`,
        valores: bikes.map(MM.tamanhoSalvo),
      });
    return l.filter((x) => x.valores.filter(Boolean).length > 1 || bikes.length === 1);
  }

  /* destoa: duas dizem uma coisa e uma diz outra */
  const destoa = (valores, v) =>
    v &&
    valores.filter((x) => x === v).length === 1 &&
    valores.some((x, i) => x && valores.indexOf(x) !== i);

  function pintar() {
    const bikes = E.comparar.map(MM.bike);
    if (!bikes.length) {
      MM.pintar(
        tela,
        html`
        <div class="miolo tela-topo">
          <h1 class="titulo titulo-tela">Comparar</h1>
          <p class="tela-frase">Marque “Comparar” em até três bikes do catálogo e elas aparecem aqui, lado a lado.</p>
          <p class="acoes"><a class="botao" href="#bikes">Escolher no catálogo</a></p>
        </div>${avisoDoLink()}`
      );
      return;
    }
    const l = linhas(bikes),
      barata = Math.min(...bikes.map((b) => b.preco));
    const igual = (x) => bikes.length > 1 && new Set(x.valores).size === 1;
    const vaga = bikes.length < 3 && html`<div aria-hidden="true"></div>`;
    MM.pintar(
      tela,
      html`
      <div class="miolo tela-topo"><h1 class="titulo titulo-tela">Comparar</h1></div>
      ${avisoDoLink()}
      <div class="miolo comparar" style="--n:${bikes.length + (bikes.length < 3 ? 1 : 0)}" role="table" aria-label="Comparação de bikes">
        <div class="comparar-linha comparar-cabeca" role="row">
          <span class="comparar-nome" role="columnheader"><span class="oculto">Característica</span></span>
          ${bikes.map(
            (b) => html`<div role="columnheader" class="comparar-bike">
            <button class="comparar-tira" type="button" data-acao="comparar" data-id="${b.id}" data-foco="c-${b.id}" aria-label="Tirar ${b.nome}">${icone("fechar")}</button>
            <a href="#bike-${b.id}"><span class="comparar-chao" style="--real:${MM.escalaReal(b).toFixed(3)}">${MM.palco(b, { alt: "" })}</span><strong>${b.nome}</strong></a></div>`
          )}
          ${bikes.length < 3 && html`<div class="comparar-vaga"><a class="elo" href="#bikes">${icone("mais")}Mais uma</a></div>`}
        </div>
        <div class="comparar-linha" role="row">
          <span class="comparar-nome" role="rowheader">Preço</span>
          ${bikes.map(
            (
              b
            ) => html`<div role="cell" class="${bikes.length > 1 && b.preco === barata && "destoa"}"><span class="preco">${moeda(b.preco)}</span>
            ${C.pagamento.descontoPix > 0 && html`<small>${moeda(MM.pix(b.preco))} no Pix</small>`}<small>${C.pagamento.parcelas}x de ${moeda(MM.parcela(b.preco))}</small>
            ${bikes.length > 1 && html`<small>${b.preco === barata ? "A mais barata" : `${MM.moedaCurta(b.preco - barata)} a mais`}</small>`}</div>`
          )}${vaga}</div>
        ${l
          .filter((x) => !igual(x))
          .map(
            (x) => html`<div class="comparar-linha" role="row">
          <span class="comparar-nome" role="rowheader">${x.nome}</span>
          ${x.valores.map((v) => html`<div role="cell" class="${destoa(x.valores, v) && "destoa"}">${v || "Não informado"}</div>`)}${vaga}</div>`
          )}
        <div class="comparar-linha comparar-pe" role="row">
          <span class="comparar-nome" role="rowheader"><span class="oculto">Comprar</span></span>
          ${bikes.map((b) => html`<div role="cell"><button class="botao botao-baixo" type="button" data-acao="comprar" data-id="${b.id}">Comprar<span class="oculto"> ${b.nome}</span></button></div>`)}
          ${vaga}</div>
      </div>
      ${
        l.some(igual) &&
        html`<section class="miolo iguais" aria-labelledby="t-iguais"><h2 class="titulo titulo-m" id="t-iguais">Igual ${bikes.length === 2 ? "nas duas" : "nas três"}</h2>
        <dl>${l.filter(igual).map((x) => html`<div><dt>${x.nome}</dt><dd>${x.valores[0]}</dd></div>`)}</dl></section>`
      }
      <div class="miolo comparar-limpar">${MM.blocoLink("link-comparar", "Copiar link desta comparação", `#comparar-${E.comparar.join("-")}`)}
        <button class="botao-texto" type="button" data-acao="limpar-comparar">Limpar a comparação</button></div>`
    );
  }

  tela.addEventListener("click", (ev) => {
    if (!ev.target.closest("[data-acao='minha-comparacao']")) return;
    const volta = minha;
    minha = null;
    MM.comparacao.trocar(volta);
  });
  tela.addEventListener("click", (ev) => {
    if (ev.target.closest("[data-acao='limpar-comparar']")) MM.comparacao.limpar();
  });
  MM.quando("comparar", () => {
    if (!tela.hidden) {
      pintar();
      if (!tela.contains(document.activeElement)) $("h1", tela).focus({ preventScroll: true });
    }
  });

  MM.telas.comparar = {
    titulo: () => "Comparar bikes",
    mostrar(rota) {
      minha = null;
      sairam = rota.sairam || 0;
      cortado = !!rota.cortado;
      const ids = [...new Set((rota.link || []).map((i) => i.id))].slice(0, 3);
      if (ids.length && E.linkAberto !== location.hash) {
        E.linkAberto = location.hash;
        if (E.comparar.length && E.comparar.join() !== ids.join()) minha = E.comparar;
        MM.comparacao.trocar(ids);
      }
      pintar();
    },
  };
})(window.MM);
