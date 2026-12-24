/* Minha Magrela
   rotas.js: cada tela tem um endereço (#bikes-mtb, #bike-mtb-02, #oficina...).
   O botão voltar funciona e devolve a pessoa ao ponto da lista onde ela estava. */
(function (MM) {
  "use strict";
  const { $, $$ } = MM;
  const TIPOS = MM.config.tipos.map((t) => t.id);
  const SIMPLES = ["comparar", "oficina", "sacola", "loja", "creditos", "sua-loja", "balcao"];

  /* "#comparar-mtb-04-urb-01" e "#sacola-urb-02-t19-x2": bike, quadro e quantidade, nunca o preço */
  const ITEM = "([a-z]{3}-\\d{2,3})(?:-t(\\d{2}))?(?:-x(\\d))?";
  function lerLink(h) {
    const limpo = h.replace(/[.,;:!?)\]]+$/, ""); // pontuação da mensagem que veio grudada no link
    const [, tela, resto] = /^(comparar|sacola)(-.*)$/.exec(limpo) || [];
    if (!tela) return null;
    const inteiro = new RegExp(`^(?:-${ITEM})+$`).test(resto);
    const itens = inteiro
      ? [...resto.matchAll(new RegExp(ITEM, "g"))].map(([, id, quadro, qtd]) => ({
          id,
          quadro,
          qtd: Number(qtd) || 1,
        }))
      : [];
    return {
      tela,
      menu: tela,
      link: itens.filter((i) => MM.bike(i.id)),
      sairam: itens.filter((i) => !MM.bike(i.id)).length,
      cortado: !inteiro,
    };
  }

  /* "#bikes-infantil-aro-16" vira { tela: "bikes", tipo: "infantil", aro: "16" } */
  function ler(hash) {
    const h = hash.replace(/^#/, "");
    if (h === "contato") return { tela: "inicio", menu: "contato", ancora: "visita" };
    if (h === "qual-e-a-sua") return { tela: "inicio", menu: "inicio", ancora: "quiz" };
    if (h.startsWith("vista-") && !MM.vestir.doLink(hash))
      return { tela: "sua-loja", menu: "", cortado: true };
    if (h === "oficina-revisao") return { tela: "oficina", menu: "oficina", marcar: "revisao" };
    if (h === "oficina-onde-doi") return { tela: "oficina", menu: "oficina", ancora: "doi" };
    if (lerLink(h)) return lerLink(h);
    if (SIMPLES.includes(h)) return { tela: h, menu: h };
    if (h.startsWith("bike-")) {
      const [, id, ancora] = /^bike-(.+?)(?:-(tamanho|cabe))?$/.exec(h) || [];
      return MM.bike(id)
        ? { tela: "bike", id, ancora, menu: "bikes" }
        : { tela: "bikes", tipo: "", aro: "", menu: "bikes", sumiu: true };
    }
    const c = /^bikes(?:-([a-z]+))?(?:-aro-(\d+))?$/.exec(h);
    if (c && (!c[1] || TIPOS.includes(c[1])))
      return { tela: "bikes", tipo: c[1] || "", aro: c[2] || "", menu: "bikes" };
    return { tela: "inicio", menu: "inicio" };
  }

  let atual = null; // rota na tela
  let anterior = null; // tela de onde a pessoa veio por link
  let hashAtual = "";
  let porLink = false; // a troca veio de um clique? Se não, foi voltar ou avançar.
  const alturas = {}; // rolagem de cada endereço

  MM.rota = () => atual;
  MM.anterior = () => anterior;
  MM.ir = (hash) => {
    porLink = true;
    if (location.hash === hash) abrir();
    else location.hash = hash;
  };

  function abrir() {
    // link com o nome de outra loja, aberto com o site já no ar (js/vestir.js)
    const roupa = MM.vestir.doLink(location.hash);
    if (roupa && JSON.stringify(roupa) !== JSON.stringify(MM.vestir.atual()))
      MM.vestir.aplicar(roupa);
    const rota = ler(location.hash);
    const voltando = !porLink && atual !== null;
    porLink = false;
    const de = atual,
      hashDe = hashAtual;
    atual = rota;
    anterior = voltando ? null : de;
    hashAtual = location.hash || "#inicio";

    const trocar = () => {
      const tela = MM.telas[rota.tela];
      MM.avisar("saindo", de);
      $$("main > .tela").forEach((t) => {
        t.hidden = t.id !== `tela-${rota.tela}`;
      });
      const pedido = tela.mostrar(rota, { voltando, de }) || {};
      document.title = [tela.titulo(rota), MM.config.loja.nome].filter(Boolean).join(" | ");
      $$("[data-rota]").forEach((a) => {
        if (a.dataset.rota === rota.menu) a.setAttribute("aria-current", "page");
        else a.removeAttribute("aria-current");
      });
      MM.avisar("tela", rota);
      if (!de) {
        if (pedido.ancora) irPara(pedido);
        return;
      } // primeira carga: não rouba o foco

      if (pedido.ancora) {
        irPara(pedido, de.tela === rota.tela);
        return;
      }
      const mesma = de.tela === rota.tela && rota.tela === "bikes"; // trocou só o tipo: fica onde está
      if (!mesma) {
        const titulo = $(`#tela-${rota.tela} h1`);
        if (titulo) {
          titulo.tabIndex = -1;
          titulo.focus({ preventScroll: true });
        }
      }
      scrollTo({
        top: voltando ? alturas[hashAtual] || 0 : mesma ? Math.min(scrollY, topoDaLista()) : 0,
        behavior: "instant",
      });
    };

    if (hashDe) alturas[hashDe] = scrollY;
    animar(trocar, de, rota);
  }

  const topoDaLista = () => {
    const l = $("#tela-bikes .cat-topo");
    return l ? l.offsetTop + l.offsetHeight - 58 : 0;
  };

  function irPara({ ancora, bloco }, suave) {
    $(ancora).focus({ preventScroll: true });
    $(bloco || ancora).scrollIntoView({
      block: "start",
      behavior: suave && !MM.quieto() ? "smooth" : "instant",
    });
  }

  /* A foto da bike viaja do card até a página dela, e volta. Só onde o navegador sabe fazer isso. */
  function animar(trocar, de, para) {
    const id = para.tela === "bike" ? para.id : de && de.tela === "bike" ? de.id : null;
    if (
      !id ||
      !de ||
      (de.tela === "bike" && para.tela === "bike") ||
      !document.startViewTransition ||
      MM.quieto() ||
      document.hidden
    )
      return trocar();
    const foto = (rota) =>
      rota.tela === "bike"
        ? $("#tela-bike .ficha-foto img")
        : naTela($$(`#tela-${rota.tela} .cartao[data-id="${id}"] img`));
    const naTela = (l) =>
      l.find((i) => {
        const r = i.getBoundingClientRect();
        return r.bottom > 0 && r.top < innerHeight;
      });
    const antes = foto(de);
    if (antes) antes.style.viewTransitionName = "bike";
    let depois;
    const t = document.startViewTransition(() => {
      if (antes) antes.style.viewTransitionName = "";
      trocar();
      depois = foto(para);
      if (depois && antes) depois.style.viewTransitionName = "bike";
    });
    t.ready.catch(() => {}); // trocou de tela de novo antes de a animação acabar: tudo bem, ela só é pulada
    t.finished.finally(() => {
      if (depois) depois.style.viewTransitionName = "";
    });
  }

  addEventListener("hashchange", abrir);

  document.addEventListener("click", (ev) => {
    const a = ev.target.closest('a[href^="#"]');
    if (
      !a ||
      ev.defaultPrevented ||
      ev.button ||
      ev.metaKey ||
      ev.ctrlKey ||
      ev.shiftKey ||
      ev.altKey
    )
      return;
    const href = a.getAttribute("href");
    if (a.classList.contains("pular")) {
      ev.preventDefault();
      $("#conteudo").focus();
      return;
    }
    // "Voltar para as bikes" volta mesmo, com os filtros e a rolagem de antes
    if (a.dataset.acao === "voltar" && anterior && anterior.tela === "bikes") {
      ev.preventDefault();
      history.back();
      return;
    }
    porLink = true;
    if (href === (location.hash || "#inicio")) {
      ev.preventDefault();
      abrir();
    }
  });

  MM.comecarRotas = () => {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    if (!atual) abrir();
  };
})(window.MM);
