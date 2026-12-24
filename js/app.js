/* Minha Magrela
   app.js: liga tudo. Topo, menu do celular, avisos, bandeja de comparação e o começo do site. */
(function (MM) {
  "use strict";
  const { $, $$, html, icone, config: C, estado: E } = MM;

  /* textos que vêm do config ----------------------------------------- */
  const mensagens = () => ({
    oi: [C.loja.whatsapp, `Oi, ${C.loja.nome}! Vim pelo site e quero tirar uma dúvida.`],
    autor: [C.autor.whatsapp, C.autor.mensagem],
    quero: [
      C.autor.whatsapp,
      `Oi! Vesti o site com o nome ${C.loja.nome} e gostei. Quero conversar sobre um assim para a minha loja.`,
    ],
  });
  function preencher(onde = document) {
    const zaps = mensagens();
    $$("[data-zap]", onde).forEach((a) => {
      if (zaps[a.dataset.zap]) a.href = MM.zap(...zaps[a.dataset.zap]);
    });
    $$("[data-loja]", onde).forEach((e) => {
      e.textContent = C.loja[e.dataset.loja];
    });
    $$("[data-instagram]", onde).forEach((a) => {
      a.hidden = !C.loja.instagram || !!MM.vestir.atual(); // de prévia, não: o perfil é da loja original
      a.href = `https://www.instagram.com/${encodeURIComponent(C.loja.instagram)}`;
      a.lastElementChild.textContent = "@" + C.loja.instagram;
    });
    $$("[data-loja-mapa]", onde).forEach((a) => {
      a.href = C.loja.mapa;
    });
    $$("[data-horario]", onde).forEach((e) => {
      const abertos = MM.horarioPorExtenso().filter((b) => b.horas !== "fechada");
      e.textContent = abertos.map((b) => `${b.dias}, ${b.horas}`).join("; ");
    });
    situacao(onde);
  }
  MM.quando("pintou", preencher);

  /* chamada do rodapé: escreveu o nome, o site já abre vestido */
  const chamada = $("#chamada"),
    vesteJa = $("#veste-ja");
  vesteJa.hidden = false;
  MM.quando("tela", (rota) => {
    chamada.hidden = !C.conceito || rota.tela === "sua-loja";
  });
  vesteJa.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const campo = $("#nome-loja");
    if (!campo.value.trim()) {
      campo.focus();
      return;
    }
    MM.vestir.aplicar({
      ...(MM.vestir.atual() || MM.vestir.original),
      ...MM.vestir.dividir(campo.value),
    });
    campo.value = "";
    MM.ir("#sua-loja");
  });

  /* outra loja vestiu o site: troca o que já está na tela. A página inicial, mais pesada, espera a pessoa parar de digitar. */
  let esperaInicio;
  MM.quando("vestiu", () => {
    MM.pintarPlacas();
    preencher();
    document.title = document.title.replace(
      /[^|]*$/,
      (document.title.includes("|") ? " " : "") + C.loja.nome
    );
    clearTimeout(esperaInicio);
    esperaInicio = setTimeout(() => {
      MM.telas.inicio.montar();
      preencher($("#tela-inicio"));
    }, 250);
  });
  document.addEventListener("click", (ev) => {
    if (!ev.target.closest("[data-acao='tirar-roupa']")) return;
    MM.vestir.tirar();
    if (MM.rota().tela === "sua-loja") MM.telas["sua-loja"].mostrar();
    else MM.ir("#inicio");
  });

  /* aberta agora? Confere de novo a cada meio minuto */
  function situacao(onde = document) {
    const s = MM.situacao();
    $$(".porta", onde).forEach((e) =>
      MM.pintar(
        e,
        html`<strong>${s.aberta ? "Aberta" : "Fechada"}</strong><small>${s.porta}</small>`
      )
    );
    $$("[data-situacao]", onde).forEach((e) => {
      e.textContent = s[e.dataset.situacao] || s.longa;
      e.classList.toggle("aberta", s.aberta);
    });
  }
  setInterval(() => situacao(), 30000);

  /* topo -------------------------------------------------------------- */
  const topo = $("#topo");
  const conferirTopo = () => topo.classList.toggle("rolou", scrollY > 24);
  addEventListener("scroll", conferirTopo, { passive: true });

  const menu = $("#menu");
  $(".menu-botao").addEventListener("click", () => menu.showModal());
  $(".menu-fechar").addEventListener("click", () => menu.close());
  menu.addEventListener("click", (ev) => {
    if (ev.target.closest("a")) menu.close();
  });
  matchMedia("(min-width: 900px)").addEventListener("change", (m) => {
    if (m.matches && menu.open) menu.close();
  });

  /* sacola: contador do topo e aviso ----------------------------------- */
  function contarSacola(pular) {
    const n = MM.sacola.quantidade();
    const botao = $(".sacola-botao"),
      conta = $(".sacola-conta");
    conta.hidden = !n;
    conta.textContent = n;
    botao.setAttribute(
      "aria-label",
      n ? `Sacola, ${MM.plural(n, "bike", "bikes")}` : "Sacola vazia"
    );
    if (pular) {
      conta.classList.remove("pulou");
      void conta.offsetWidth;
      conta.classList.add("pulou");
    }
  }
  MM.quando("sacola", () => contarSacola(true));

  let relogioAviso;
  function avisar(conteudo) {
    const area = $("#avisos");
    MM.pintar(area, conteudo);
    clearTimeout(relogioAviso);
    const sumir = () => {
      if (area.matches(":hover") || area.contains(document.activeElement))
        relogioAviso = setTimeout(sumir, 1500);
      else area.replaceChildren();
    };
    relogioAviso = setTimeout(sumir, 6000);
  }
  const fechar = html`<button class="aviso-fechar" type="button" data-acao="fechar-aviso" aria-label="Fechar aviso">${icone("fechar")}</button>`;
  MM.quando("entrou-na-sacola", ({ bike, tamanho, feito, total }) =>
    avisar(html`
    <div class="aviso no-azul">
      <span class="aviso-foto">${MM.palco(bike, { alt: "" })}</span>
      <div><strong>${bike.nome}</strong><p>${
        {
          nova: tamanho ? `Está na sua sacola, no quadro ${tamanho}.` : "Está na sua sacola.",
          tamanho: `Quadro ${tamanho} anotado na sacola.`,
          mais: `Agora são ${total} na sua sacola.`,
          limite: bike.usada
            ? "É peça única e já está na sua sacola."
            : `Já são ${total}, o máximo por pedido.`,
        }[feito]
      }</p><a class="elo" href="#sacola">Ver a sacola</a></div>
      ${fechar}
    </div>`)
  );
  MM.quando("recado", (texto) =>
    avisar(html`<div class="aviso aviso-sem-foto no-azul"><p>${texto}</p>${fechar}</div>`)
  );

  /* bandeja de comparação ----------------------------------------------- */
  function bandeja() {
    const area = $("#bandeja");
    const rota = MM.rota();
    const bikes = E.comparar.map(MM.bike);
    area.hidden = !bikes.length || (rota && !["bikes", "bike", "inicio"].includes(rota.tela));
    document.body.classList.toggle("com-bandeja", !area.hidden);
    if (area.hidden) {
      area.replaceChildren();
      return;
    }
    MM.pintar(
      area,
      html`<div class="bandeja no-azul">
      <ul>${bikes.map(
        (b) => html`<li>
        <span class="bandeja-foto">${MM.palco(b, { alt: b.nome })}</span>
        <button class="bandeja-tira" type="button" data-acao="comparar" data-id="${b.id}" data-foco="tira-${b.id}" aria-label="Tirar ${b.nome} da comparação"><span>${icone("fechar")}</span></button></li>`
      )}
        ${Array.from({ length: 3 - bikes.length }, () => html`<li class="bandeja-vaga" aria-hidden="true"></li>`)}</ul>
      ${
        bikes.length > 1
          ? html`<a class="botao" href="#comparar" data-foco="ir-comparar">Comparar ${bikes.length === 2 ? "as duas" : "as três"}</a>`
          : html`<p class="bandeja-dica">Escolha mais uma</p>`
      }
    </div>`
    );
  }
  MM.quando("comparar", bandeja);
  MM.quando("tela", bandeja);

  /* as caixinhas "Comparar" espalhadas pela tela acompanham a escolha */
  MM.quando("comparar", () =>
    $$(".marca[data-id]").forEach((b) =>
      b.setAttribute("aria-pressed", MM.comparacao.tem(b.dataset.id))
    )
  );

  /* cliques de qualquer tela --------------------------------------------- */
  document.addEventListener("click", (ev) => {
    const alvo = ev.target.closest("[data-acao]");
    if (!alvo) return;
    const { acao, id } = alvo.dataset;
    if (acao === "comprar") MM.sacola.por(id);
    if (acao === "comparar") MM.comparacao.alternar(id);
    if (acao === "tirar-servico") MM.oficina.marcar(id, false);
    if (acao === "copiar") MM.copiar($(`#${alvo.dataset.campo}`), alvo);
    if (acao === "fechar-aviso") $("#avisos").replaceChildren();
  });

  MM.quando("saindo", () => $("#avisos").replaceChildren());
  MM.quando("tela", conferirTopo);

  /* começo ---------------------------------------------------------------- */
  MM.iniciarEstado();
  MM.placasProntas = MM.pintarPlacas();
  MM.telas.inicio.montar();
  preencher();
  contarSacola();
  MM.comecarRotas();
})(window.MM);
