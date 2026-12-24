/* Minha Magrela
   sacola.js: quantidade, forma de pagamento, total e o pedido pronto para o WhatsApp. */
(function (MM) {
  "use strict";
  const { $, html, icone, moeda, config: C, estado: E } = MM;
  const tela = $("#tela-sacola");

  const noPix = () => E.pedido.pagamento === "pix";
  const conta = () => {
    const bruto = MM.sacola.total();
    const total = noPix() ? MM.pix(bruto) : bruto;
    return { bruto, total, desconto: bruto - total, parcela: MM.parcela(bruto, E.pedido.parcelas) };
  };
  const detalhe = (i) =>
    i.bike.usada
      ? "Usada, tamanho único"
      : i.bike.dobravel
        ? "Dobrável, tamanho único"
        : i.bike.tipo === "infantil"
          ? `Aro ${i.bike.aro}`
          : i.tamanho
            ? `Quadro ${i.tamanho}`
            : "";

  /* sacola que chegou por link. Vazia, entra direto; se a pessoa já tem a dela, o site pergunta. */
  let doLink = null;
  function abrirLink(rota) {
    doLink = rota.link
      ? { itens: MM.sacola.doLink(rota.link), sairam: rota.sairam, cortado: rota.cortado }
      : null;
    if (!doLink || !doLink.itens.length) return;
    if (MM.sacola.igual(doLink.itens)) {
      MM.sacola.usarLink();
      return;
    }
    if (MM.sacola.linkUsado()) {
      doLink.usado = true;
      return;
    }
    if (E.sacola.length) {
      doLink.escolher = true;
      return;
    }
    MM.sacola.usarLink();
    doLink.veio = true;
    MM.sacola.trocar(doLink.itens);
  }
  const avisoDoLink = () =>
    doLink &&
    html`
    ${
      (doLink.veio || doLink.usado || doLink.cortado || doLink.sairam > 0) &&
      html`<div class="miolo veio-link">
      ${doLink.cortado && MM.linkCortado()}
      ${doLink.usado && html`<p>Você já usou este link. <button class="botao-texto" type="button" data-link="abrir">Abrir de novo</button></p>`}
      ${doLink.veio && html`<p>Esta sacola veio por link. Os preços são os do catálogo de hoje.</p>`}
      ${doLink.sairam > 0 && html`<p>${MM.sairam(doLink.sairam)}</p>`}</div>`
    }
    ${
      doLink.escolher &&
      html`<section class="miolo do-link" aria-labelledby="t-do-link">
      <h2 class="titulo titulo-m" id="t-do-link">O link traz outra sacola</h2>
      <ul>${doLink.itens.map((i) => {
        const bike = MM.bike(i.id);
        return html`<li><span>${i.qtd}x ${descrita({ ...i, bike })}</span><span class="numeros">${moeda(bike.preco * i.qtd)}</span></li>`;
      })}</ul>
      <div class="enviado-botoes"><button class="botao botao-baixo" type="button" data-link="trocar">Trocar a minha por esta</button>
        <button class="botao botao-contorno botao-baixo" type="button" data-link="juntar">Juntar com a minha</button>
        <button class="botao-texto" type="button" data-link="ficar">Ficar com a minha</button></div>
    </section>`
    }`;

  function pintar() {
    const itens = MM.sacola.itens();
    if (!itens.length) {
      MM.pintar(
        tela,
        html`
        <div class="miolo tela-topo">
          <h1 class="titulo titulo-tela">Sacola</h1>
          <p class="tela-frase">Sua sacola está vazia. Escolha uma bike no catálogo ou responda três perguntas e veja quais combinam com você.</p>
          <p class="acoes"><a class="botao" href="#bikes">Ver bikes</a><a class="botao botao-contorno" href="#qual-e-a-sua">Responder as perguntas</a></p>
        </div>${avisoDoLink()}`
      );
      return;
    }
    MM.pintar(
      tela,
      html`
      <div class="miolo tela-topo"><h1 class="titulo titulo-tela">Sacola</h1></div>
      ${avisoDoLink()}
      <div class="miolo sacola-grade">
        <ul>${itens.map((i) => {
          const chave = `${i.id}|${i.tamanho}`;
          return html`
          <li class="sacola-item">
            <a href="#bike-${i.id}" tabindex="-1" aria-hidden="true">${MM.palco(i.bike, { alt: "" })}</a>
            <div class="sacola-nome">
              <h2><a href="#bike-${i.id}">${i.bike.nome}</a></h2>
              <p class="leve">${detalhe(i) || html`Tamanho a confirmar. <a class="elo" href="#bike-${i.id}-tamanho">Ver o meu</a>`}</p>
            </div>
            <div class="quantidade" role="group" aria-label="Quantidade de ${i.bike.nome}">
              <button type="button" data-linha="${chave}" data-qtd="${i.qtd - 1}" data-foco="menos-${chave}" aria-label="${i.qtd === 1 ? "Tirar da sacola" : "Uma a menos"}">${icone(i.qtd === 1 ? "lixo" : "menos")}</button>
              <span class="numeros" aria-live="polite">${i.qtd}</span>
              <button type="button" data-linha="${chave}" data-qtd="${i.qtd + 1}" data-foco="mais-${chave}" aria-label="Uma a mais" ${i.qtd >= MM.sacola.maximo(i.id) && html`disabled`}>${icone("mais")}</button>
            </div>
            <p class="preco">${moeda(i.bike.preco * i.qtd)}</p>
          </li>`;
        })}
          <li class="sacola-mais"><a class="botao-texto" href="#bikes">${icone("mais")}Colocar mais uma bike</a>${MM.blocoLink("link-sacola", "Copiar link desta sacola", MM.sacola.codigo())}</li>
        </ul>
        <aside class="ordem" id="fechar-pedido" aria-labelledby="t-pedido"></aside>
      </div>`
    );
    pintarPedido();
  }

  function pintarPedido() {
    const c = conta(),
      max = C.pagamento.parcelas;
    MM.pintar(
      $("#fechar-pedido"),
      html`
      <h2 class="titulo titulo-m" id="t-pedido">Fechar pedido</h2>
      <fieldset class="pagar"><legend class="rotulo">Como quer pagar</legend>
        <label class="opcao"><input type="radio" name="pagamento" value="pix" data-foco="pix" ${noPix() && html`checked`}><span><b>Pix</b><small>${C.pagamento.descontoPix ? `${C.pagamento.descontoPix}% a menos` : "à vista"}</small></span></label>
        <label class="opcao"><input type="radio" name="pagamento" value="cartao" data-foco="cartao" ${!noPix() && html`checked`}><span><b>Cartão</b><small>até ${max}x ${MM.juros()}</small></span></label>
      </fieldset>
      ${
        !noPix() &&
        html`<div class="campo"><label for="parcelas">Em quantas vezes</label>
        <select class="entrada" id="parcelas" name="parcelas" data-foco="parcelas">${Array.from(
          { length: max },
          (_, i) => i + 1
        ).map(
          (n) => html`
          <option value="${n}" ${n === E.pedido.parcelas && html`selected`}>${n}x de ${moeda(MM.parcela(c.bruto, n))}</option>`
        )}</select></div>`
      }
      <div class="campo"><label for="sac-nome">Seu nome <span class="leve">(se quiser)</span></label>
        <input class="entrada" id="sac-nome" name="nome" maxlength="60" autocomplete="given-name" data-foco="sac-nome" value="${E.pedido.nome}"></div>
      <dl class="contas">
        <div><dt>${MM.plural(MM.sacola.quantidade(), "bike", "bikes")}</dt><dd>${moeda(c.bruto)}</dd></div>
        ${noPix() && c.desconto > 0 && html`<div><dt>Desconto do Pix</dt><dd>${"\u2212"}${moeda(c.desconto)}</dd></div>`}
        <div><dt>Retirada na loja</dt><dd>Sem custo</dd></div>
      </dl>
      <p class="ordem-total" aria-live="polite"><span>Total</span><span class="preco">${moeda(c.total)}</span></p>
      ${!noPix() && html`<p class="ordem-parcela">${E.pedido.parcelas}x de <strong>${moeda(c.parcela)}</strong> ${MM.juros()}</p>`}
      ${botaoMandar()}
      ${MM.notaDoPedido("Nada é cobrado aqui. A loja confere o estoque e o tamanho e combina o pagamento com você.")}
      <details class="previa"><summary>Ver a mensagem</summary><p>${mensagem()}</p></details>`
    );
  }

  /* Pedido já mandado? Vale enquanto a sacola e o pagamento forem os mesmos. */
  const retrato = () => JSON.stringify([E.sacola, E.pedido.pagamento, E.pedido.parcelas]);
  const enviado = () =>
    E.pedido.enviado && E.pedido.enviado.retrato === retrato() ? E.pedido.enviado : null;
  const botaoMandar = () =>
    MM.mandar({
      id: "mandar-pedido",
      texto: "Finalizar no WhatsApp",
      link: MM.zap(C.loja.whatsapp, mensagem()),
      enviado: enviado(),
      limpar: { acao: "esvaziar-sacola", texto: "Esvaziar a sacola" },
    });

  /* "Orbea Occam, aro 29, quadro 19 (G)" */
  const descrita = ({ bike, tamanho }) =>
    MM.nomeComAro(bike) +
    (bike.usada
      ? ", usada"
      : bike.tipo === "infantil" || bike.dobravel
        ? ""
        : tamanho
          ? `, quadro ${tamanho}`
          : ", tamanho a confirmar");

  function mensagem() {
    const c = conta(),
      nome = E.pedido.nome.trim();
    return [
      `Oi, ${C.loja.nome}! Quero fechar este pedido:`,
      "",
      ...MM.sacola.itens().map((i) => `${i.qtd}x ${descrita(i)}: ${moeda(i.bike.preco * i.qtd)}`),
      "",
      noPix()
        ? `Pagamento: Pix${C.pagamento.descontoPix ? `, com ${C.pagamento.descontoPix}% de desconto` : ""}`
        : `Pagamento: cartão, ${E.pedido.parcelas}x de ${moeda(c.parcela)} ${MM.juros()}`,
      `Total: ${moeda(c.total)}`,
      "Retiro na loja.",
      nome ? `Nome: ${nome}` : null,
      "",
      "Pode confirmar?",
    ]
      .filter((x) => x !== null)
      .join("\n")
      .replace(/\n{3,}/g, "\n\n");
  }

  tela.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-qtd]");
    if (b) {
      const [id, tamanho] = b.dataset.linha.split("|");
      MM.sacola.mudar(id, tamanho, Number(b.dataset.qtd));
    }
    const l = ev.target.closest("[data-link]");
    if (l) {
      const { itens } = doLink,
        oQue = l.dataset.link;
      doLink = { ...doLink, usado: false, escolher: oQue === "abrir" && E.sacola.length > 0 };
      MM.sacola.usarLink();
      if (oQue === "ficar" || doLink.escolher) pintar();
      else MM.sacola[oQue === "abrir" ? "trocar" : oQue](itens);
      $("h1", tela).focus({ preventScroll: true });
    }
    if (ev.target.closest("[data-acao='esvaziar-sacola']")) {
      E.pedido.enviado = null;
      MM.sacola.esvaziar();
    }
    if (ev.target.closest("#mandar-pedido")) {
      if (!enviado()) {
        const c = conta();
        MM.pedidos.registrar({
          tipo: "bike",
          nome: E.pedido.nome.trim(),
          total: c.total,
          pagamento: noPix() ? "Pix" : `Cartão, ${E.pedido.parcelas}x de ${moeda(c.parcela)}`,
          itens: MM.sacola
            .itens()
            .map((i) => ({ texto: descrita(i), preco: i.bike.preco * i.qtd, qtd: i.qtd })),
        });
      }
      E.pedido.enviado = { hora: MM.horaExata(), retrato: retrato() };
      setTimeout(pintarPedido, 60); // depois de o navegador abrir o WhatsApp
    }
  });
  tela.addEventListener("change", (ev) => {
    if (ev.target.name === "pagamento") {
      E.pedido.pagamento = ev.target.value;
      pintarPedido();
    }
    if (ev.target.name === "parcelas") {
      E.pedido.parcelas = Number(ev.target.value);
      pintarPedido();
    }
  });
  tela.addEventListener("input", (ev) => {
    if (ev.target.name !== "nome") return;
    E.pedido.nome = ev.target.value;
    // só o link e a prévia mudam: o campo onde a pessoa escreve fica quieto
    $("#mandar-pedido").href = MM.zap(C.loja.whatsapp, mensagem());
    $(".previa p", tela).textContent = mensagem();
  });
  MM.quando("sacola", () => {
    if (tela.hidden) return;
    pintar();
    if (!tela.contains(document.activeElement)) {
      const h = $("h1", tela);
      h.tabIndex = -1;
      h.focus({ preventScroll: true });
    }
  });

  MM.telas.sacola = {
    titulo: () => "Sacola",
    mostrar(rota) {
      abrirLink(rota);
      pintar();
    },
  };
})(window.MM);
