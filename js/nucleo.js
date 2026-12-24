/* Minha Magrela
   nucleo.js: ferramentas pequenas usadas por todas as telas. */
(function (MM) {
  "use strict";

  MM.$ = (seletor, onde = document) => onde.querySelector(seletor);
  MM.$$ = (seletor, onde = document) => [...onde.querySelectorAll(seletor)];

  /* HTML seguro ----------------------------------------------------
     html`<p>${texto}</p>` escapa tudo que entra entre ${}.
     Só passa direto o que já nasceu de outro html``. */
  class Pronto {
    constructor(texto) {
      this.texto = texto;
    }
    toString() {
      return this.texto;
    }
  }
  const TROCAS = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  const escapar = (v) => String(v).replace(/[&<>"']/g, (c) => TROCAS[c]);
  const juntar = (v) => {
    if (v == null || v === false || v === true) return "";
    if (v instanceof Pronto) return v.texto;
    if (Array.isArray(v)) return v.map(juntar).join("");
    return escapar(v);
  };
  MM.html = (partes, ...valores) =>
    new Pronto(
      partes.reduce((s, p, i) => s + p + (i < valores.length ? juntar(valores[i]) : ""), "")
    );

  MM.cru = (texto) => new Pronto(texto); // só para pedaços fixos do código, nunca para dado

  /* Troca o conteúdo sem perder o foco de quem está no teclado:
     elementos com data-foco="x" recebem o foco de volta depois da troca. */
  MM.pintar = (el, conteudo) => {
    const ativo = el.contains(document.activeElement) ? document.activeElement.dataset.foco : null;
    el.innerHTML = juntar(conteudo);
    if (ativo) {
      const alvo = MM.$$("[data-foco]", el).find((e) => e.dataset.foco === ativo && !e.disabled);
      if (alvo) alvo.focus({ preventScroll: true });
    }
    return el;
  };

  MM.icone = (nome, classe = "") =>
    MM.html`<svg class="ic ${classe}" aria-hidden="true"><use href="#ic-${nome}"/></svg>`;

  /* texto e número ------------------------------------------------- */
  const reais = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
  const inteiros = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });
  MM.moeda = (v) => reais.format(v);
  MM.moedaCurta = (v) => (Number.isInteger(v) ? "R$\u00a0" + inteiros.format(v) : reais.format(v));
  MM.plural = (n, um, varios) => `${inteiros.format(n)} ${n === 1 ? um : varios}`;
  MM.semAcento = (t) =>
    String(t)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  MM.metros = (cm) =>
    (cm / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  MM.lista = (itens) =>
    itens.length < 2
      ? itens.join("")
      : itens.slice(0, -1).join(", ") + " e " + itens[itens.length - 1];
  MM.maiuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);

  /* WhatsApp: o link já abre com a mensagem escrita */
  MM.zap = (numero, mensagem) =>
    `https://wa.me/${numero}?text=${encodeURIComponent(mensagem.replace(/\u00a0/g, " "))}`;

  /* memória do navegador: pode estar bloqueada, então nunca quebra a página */
  const PREFIXO = "minha-magrela:";
  MM.guardar = (chave, valor) => {
    try {
      localStorage.setItem(PREFIXO + chave, JSON.stringify(valor));
    } catch {
      /* segue sem guardar */
    }
  };
  MM.lembrar = (chave, padrao) => {
    try {
      const v = localStorage.getItem(PREFIXO + chave);
      return v == null ? padrao : JSON.parse(v);
    } catch {
      return padrao;
    }
  };

  MM.chaveGuardada = (chave) =>
    (chave || "").startsWith(PREFIXO) ? chave.slice(PREFIXO.length) : "";

  /* recado entre as partes do site: MM.quando("sacola", fn) e MM.avisar("sacola") */
  const ouvintes = {};
  MM.quando = (assunto, fn) => {
    (ouvintes[assunto] = ouvintes[assunto] || []).push(fn);
  };
  MM.avisar = (assunto, ...dados) => {
    (ouvintes[assunto] || []).forEach((fn) => fn(...dados));
  };

  /* endereço público de uma tela, para mandar a outra pessoa */
  MM.endereco = (hash) => (MM.config.site || location.href.split("#")[0]) + hash;

  /* Copia o texto de um campo e diz no botão que copiou. Dentro de outra página o navegador pode
     negar a área de transferência: aí tenta o jeito antigo e, se não der, deixa o campo selecionado. */
  MM.copiar = (campo, botao) => {
    const rotulo = botao.querySelector("span") || botao;
    botao.dataset.texto = botao.dataset.texto || rotulo.textContent;
    campo.hidden = false;
    campo.select();
    const pronto = () => {
      rotulo.textContent = "Copiado";
      setTimeout(() => {
        rotulo.textContent = botao.dataset.texto;
      }, 2500);
    };
    const antigo = () => {
      let foi = false;
      try {
        foi = document.execCommand("copy");
      } catch {
        /* fica selecionado */
      }
      if (foi) pronto();
      else rotulo.textContent = "Segure o link para copiar";
    };
    if (navigator.clipboard && navigator.clipboard.writeText)
      navigator.clipboard.writeText(campo.value).then(pronto, antigo);
    else antigo();
  };

  MM.quieto = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* os dados */
  MM.config = window.CONFIG;
  MM.bikes = window.BIKES || [];
  MM.bike = (id) => MM.bikes.find((b) => b.id === id);
  MM.tipo = (id) => MM.config.tipos.find((t) => t.id === id);
  MM.telas = {};
})((window.MM = window.MM || {}));
