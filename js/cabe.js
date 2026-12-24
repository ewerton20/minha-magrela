/* Minha Magrela
   cabe.js: a bike dentro do elevador, do porta-malas ou da parede, em escala.
   As medidas saem da foto (MM.medidas) e a conta é MM.caber, em regras.js. */
(function (MM) {
  "use strict";
  const { $, html, config: C, estado: E } = MM;
  const MIN = 30,
    MAX = 600; // cm
  const vale = (v) => v >= MIN && v <= MAX;
  let area = null,
    bike = null,
    medidas = null;

  let olho = null; // redesenha quando a largura do desenho muda

  MM.pintarCabe = (onde, b) => {
    area = onde;
    bike = b;
    medidas = MM.medidas(b);
    if (olho) olho.disconnect();
    area.hidden = !medidas;
    if (!medidas) {
      area.replaceChildren();
      return;
    }
    const e = E.espaco;
    MM.pintar(
      area,
      html`
      <div class="cabe-lado">
        <h2 class="titulo titulo-g" id="t-cabe" tabindex="-1">Cabe aí?</h2>
        <p>Esta bike tem <strong>${MM.metros(medidas.comp)} m</strong> de comprimento e <strong>${MM.metros(medidas.alt)} m</strong> de altura. ${b.dobravel ? "Essa é a medida dela aberta: dobrada, ocupa bem menos." : "Diga onde ela vai ficar."}</p>
        <fieldset class="cabe-espacos"><legend class="oculto">Onde a bike vai ficar</legend>
          ${C.espacos.map((x) => html`<label class="opcao"><input type="radio" name="espaco" value="${x.id}" ${x.id === e.id && html`checked`}><span>${x.nome}</span></label>`)}
        </fieldset>
        <div class="cabe-medidas"></div>
        <div class="cabe-resposta" aria-live="polite"></div>
      </div>
      <div class="cabe-desenho" aria-hidden="true">
        <div class="espaco"><span class="cota cota-l"></span><span class="cota cota-a"></span></div>
        <img src="${b.img}" width="1200" height="800" alt="" loading="lazy" decoding="async">
      </div>
      <p class="cabe-nota pequeno leve">Medida tirada da foto pela roda, com ${MM.FOLGA} cm de folga. Confira na loja. A foto de lado não mostra a largura do guidão: meça essa também.</p>`
    );
    pintarMedidas();
    calcular(false);
    olho = new ResizeObserver(() => calcular(false));
    olho.observe($(".cabe-desenho", area));
  };

  function pintarMedidas() {
    const e = E.espaco;
    const comum = C.espacos.some((x) => x.id === e.id && x.l === e.l && x.a === e.a);
    MM.pintar(
      $(".cabe-medidas", area),
      html`
      <div class="campo"><label for="cabe-l">${e.eixoL[0]}</label><span class="com-cm"><input class="entrada" id="cabe-l" name="l" type="number" inputmode="numeric" min="${MIN}" max="${MAX}" value="${e.l}" data-foco="cabe-l"><i>cm</i></span></div>
      <div class="campo"><label for="cabe-a">${e.eixoA[0]}</label><span class="com-cm"><input class="entrada" id="cabe-a" name="a" type="number" inputmode="numeric" min="${MIN}" max="${MAX}" value="${e.a}" data-foco="cabe-a"><i>cm</i></span></div>
      <p class="pequeno leve">${comum ? "Medida comum. Troque pela sua." : "Com a sua medida."}</p>`
    );
  }

  /* a frase de cada jeito de caber */
  const JEITOS = {
    elevador: {
      0: "Cabe nas duas rodas",
      90: "Cabe empinada na roda de trás",
      x: "Cabe inclinada",
    },
    "porta-malas": {
      0: "Cabe deitada",
      90: "Cabe deitada, atravessada",
      x: "Cabe deitada, na diagonal",
    },
    parede: { 0: "Cabe na horizontal", 90: "Cabe pendurada, de pé" },
  };
  const sobra = (r, e) => {
    const l = r.sobraL,
      a = r.sobraA;
    return `Sobram ${l} cm ${e.eixoL[1]} e ${a} cm ${e.eixoA[1]}.`;
  };
  const falta = (r, e) =>
    MM.lista(
      [
        r.faltaL && `${r.faltaL} cm ${e.eixoL[1]}`,
        r.faltaA && `${r.faltaA} cm ${e.eixoA[1]}`,
      ].filter(Boolean)
    );

  function calcular(animado) {
    const e = E.espaco,
      bom = vale(e.l) && vale(e.a);
    $(".cabe-desenho", area).classList.toggle("sem-desenho", !bom);
    if (!bom) {
      MM.pintar(
        $(".cabe-resposta", area),
        html`<p class="erro">${MM.icone("alerta")}Use de ${MIN} a ${MAX} cm.</p>`
      );
      return;
    }
    const r = MM.caber(medidas, e);
    const frase = JEITOS[e.id][r.graus] || JEITOS[e.id].x;
    MM.pintar(
      $(".cabe-resposta", area),
      r.cabe
        ? html`<p class="titulo titulo-m">${r.semRoda ? "Cabe sem a roda da frente" : frase}</p><p>${sobra(r, e)}</p>`
        : html`<p class="titulo titulo-m">Não cabe</p><p>${r.semRoda ? "Até sem a roda da frente, faltam " : "Faltam "}${falta(r, e)}.</p>`
    );
    desenhar(e, r, animado);
  }

  /* px por cm: o maior que mostra o espaço e a bike inteiros */
  function desenhar(e, r, animado) {
    const quadro = $(".cabe-desenho", area),
      espaco = $(".espaco", area),
      img = $("img", quadro);
    const W = quadro.clientWidth - 132,
      H = quadro.clientHeight - 40; // sobra para as cotas
    if (W <= 0) return;
    const px = Math.min(W / Math.max(e.l, r.w), H / Math.max(e.a, r.h));
    const base = quadro.clientHeight - 34,
      meio = quadro.clientWidth / 2;
    quadro.classList.toggle("parado", !animado);
    espaco.style.cssText = `width:${e.l * px}px;height:${e.a * px}px;transform:translate(${meio - (e.l * px) / 2}px,${base - e.a * px}px)`;
    espaco.classList.toggle("espaco-nao", !r.cabe);
    $(".cota-l", area).textContent = `${MM.metros(e.l)} m`;
    $(".cota-a", area).textContent = `${MM.metros(e.a)} m`;

    // centro da caixa da bike na foto (sem a roda da frente, a caixa é mais curta)
    const [x0, topo, x1, xSem] = bike.caixa,
      fim = r.semRoda ? xSem : x1;
    const cx = (x0 + fim) / 2,
      cy = (topo + medidas.chao) / 2;
    const escala = medidas.cm * px; // px da tela por px da foto
    const noChao =
      e.id === "parede"
        ? base - (e.a * px) / 2
        : e.id === "porta-malas"
          ? base - (e.a * px) / 2
          : base - (r.h * px) / 2;
    img.style.transformOrigin = `${cx}px ${cy}px`;
    img.style.transform = `translate(${meio - cx}px,${noChao - cy}px) rotate(${-r.graus}deg) scale(${escala})`;
    const roda = bike.rodas[1];
    const some =
      r.semRoda && roda
        ? `radial-gradient(circle ${Math.round(roda.r + 8)}px at ${roda.x}px ${roda.y}px, rgba(0,0,0,.14) 98%, #000)`
        : "none";
    img.style.webkitMaskImage = some;
    img.style.maskImage = some;
  }

  /* a tela da bike é redesenhada a cada visita, então o ouvinte fica no documento */
  document.addEventListener("input", (ev) => {
    if (!area || !area.contains(ev.target)) return;
    if (ev.target.name === "espaco") {
      E.espaco = {
        ...C.espacos.find((x) => x.id === ev.target.value),
        ...E.espacosMeus[ev.target.value],
      };
      pintarMedidas();
      calcular(true);
    } else if (ev.target.name === "l" || ev.target.name === "a") {
      const e = E.espaco;
      e[ev.target.name] = Math.round(Number(ev.target.value));
      if (vale(e.l) && vale(e.a)) E.espacosMeus[e.id] = { l: e.l, a: e.a };
      $(".cabe-medidas .leve", area).textContent = "Com a sua medida.";
      calcular(true);
    }
  });
})(window.MM);
