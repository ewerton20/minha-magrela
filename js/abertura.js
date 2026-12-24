/* Minha Magrela
   abertura.js: a bike da capa entra rolando e emagrece o título.

   A cena inteira depende de um número, x: quantos px de tela falta (x < 0)
   ou sobra (x > 0) para a bike chegar no lugar onde ela descansa (x = 0).
   - ângulo da roda = distância / raio, então em x = 0 a roda volta a ser a da foto;
   - o título é uma mola entre a roda da frente e a margem direita:
     MINHA escorrega até encostar na margem, MAGRELA é quem espreme. */
(function (MM) {
  "use strict";

  const MAGRA = 62,
    NORMAL = 100,
    LARGA = 125; // pontos do eixo de largura da Archivo
  const ENCOSTA = 5; // px entre a roda e a letra na hora do empurrão

  const cena = document.querySelector(".cena");
  if (!cena) return;
  const bike = cena.querySelector(".magrela");
  const quadro = cena.querySelector(".quadro");
  const sombra = cena.querySelector(".sombra-na-placa");
  const losango = cena.querySelector(".losango");
  const titulo = document.querySelector(".abertura h1");
  const linhas = () => [...titulo.querySelectorAll("span")].filter((s) => s.textContent);
  const quieto = matchMedia("(prefers-reduced-motion: reduce)");

  let rodas = [];
  let m = null; // medidas da tela atual
  let x = 0; // posição da bike
  let W = 0; // largura do título
  let ocupado = false; // entrando ou sendo puxada
  let entrou = false;
  let quadroPendente = 0;
  let mudou = false; // a tela trocou de tamanho com a bike em movimento
  let viagem = 0; // só a última rolagem pedida mexe na bike

  montar();

  /* Usa as camadas de js/hero.js. Sem elas, cai para a foto inteira (sem roda girando). */
  function montar() {
    const H = window.HERO;
    if (!H) {
      const reserva = (window.BIKES || []).find((b) => b.id === "mtb-02");
      cena.querySelectorAll(".roda").forEach((r) => r.remove());
      quadro.src = reserva ? reserva.img : "img/bikes/mtb-02.webp";
      quadro.style.cssText = "object-fit:contain;object-position:50% 100%";
      return;
    }
    rodas = [...cena.querySelectorAll(".roda")].map((el, i) => {
      const r = H.rodas[i];
      el.style.left = ((r.x - r.r) / H.w) * 100 + "%";
      el.style.top = ((r.y - r.r) / H.h) * 100 + "%";
      el.style.width = ((2 * r.r) / H.w) * 100 + "%";
      return { el, raio: r.r / H.w };
    });
    if (H.rodas[0])
      quadro.style.transformOrigin = `${(H.rodas[0].x / H.w) * 100}% ${(H.rodas[0].y / H.h) * 100}%`;
  }

  /* Mede quanto cada palavra ocupa nas três larguras de letra. Entre elas a fonte cresce em linha reta. */
  function medir() {
    const largura = bike.offsetWidth;
    const empilhado = titulo.getBoundingClientRect().top > cena.getBoundingClientRect().bottom - 40;
    const regua = titulo.cloneNode(true);
    regua.removeAttribute("id");
    regua.style.cssText = "position:absolute;visibility:hidden;transform:none;pointer-events:none";
    titulo.after(regua);
    const finais = [];
    const palavras = [...regua.children]
      .filter((s) => s.textContent)
      .map((s) => {
        s.style.cssText = "display:inline-block"; // sem a largura que a animação deixou na letra
        finais.push(s.getBoundingClientRect().width); // como o CSS deixa a linha em repouso
        return [MAGRA, NORMAL, LARGA].map((w) => {
          s.style.fontStretch = w + "%";
          return s.getBoundingClientRect().width;
        });
      });
    regua.remove();
    const vao = parseFloat(getComputedStyle(cena.parentElement).columnGap) || 0;
    m = {
      largura,
      empilhado,
      palavras,
      magro: Math.max(...finais),
      largo: Math.max(...palavras.map((p) => p[2])),
      folga: empilhado ? largura * 0.035 : Math.max(8, vao - ENCOSTA),
      fora: -(cena.getBoundingClientRect().left + largura + 30),
      svg: 1000 / losango.getBoundingClientRect().width,
    };
    mudou = false;
  }

  /* A tela mudou de tamanho no meio do caminho: painel abrindo, celular virando, barra do navegador
     sumindo. Mede de novo e devolve quanto a cena cresceu, para a bike seguir de onde estava. */
  function remedir() {
    const antes = m;
    medir();
    const k = m.largura / antes.largura;
    x *= k;
    W = m.magro + aberto(W, antes) * (m.largo - m.magro);
    return k;
  }
  const aberto = (largura, medidas) =>
    (largura - medidas.magro) / (medidas.largo - medidas.magro || 1); // 0 = magro, 1 = largo

  function letraPara(px, [a, b, c]) {
    if (px <= a) return MAGRA;
    if (px >= c) return LARGA;
    return px < b
      ? MAGRA + ((px - a) / (b - a)) * (NORMAL - MAGRA)
      : NORMAL + ((px - b) / (c - b)) * (LARGA - NORMAL);
  }

  function posicionar(novoX, mergulho) {
    x = novoX;
    bike.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
    rodas.forEach((r) => {
      r.el.style.transform = `rotate(${((x / (r.raio * m.largura)) * 180) / Math.PI}deg)`;
    });
    quadro.style.transform = mergulho ? `rotate(${mergulho.toFixed(3)}deg)` : "";
    if (sombra) sombra.setAttribute("transform", `translate(${(x * m.svg).toFixed(1)} 0)`);
  }

  function espremer(largura) {
    W = Math.min(m.largo, Math.max(m.magro, largura));
    linhas().forEach((s, i) => {
      s.style.fontStretch = letraPara(W, m.palavras[i]).toFixed(2) + "%";
    });
    titulo.style.transform = m.empilhado ? "" : `translateX(${(m.magro - W).toFixed(2)}px)`;
  }

  function descansar() {
    [bike, quadro, titulo, ...linhas(), ...rodas.map((r) => r.el)].forEach((el) => {
      el.style.transform = "";
      el.style.fontStretch = "";
    });
    if (sombra) sombra.removeAttribute("transform");
    x = 0;
  }

  /* Vai de onde estiver até encostar no título e recua um pouco, como quem freia. */
  function rolar(deX, duracao) {
    ocupado = true;
    const esta = ++viagem,
      recuo = 420,
      inicio = performance.now();
    let largo = W;
    const chegar = () => {
      if (esta !== viagem) return;
      viagem++;
      ocupado = false;
      descansar();
      acompanharRolagem();
    };
    const passo = (agora) => {
      if (esta !== viagem) return;
      if (mudou) {
        const abertura = aberto(largo, m);
        deX *= remedir();
        largo = m.magro + abertura * (m.largo - m.magro);
      }
      const t = Math.min(1, Math.max(0, (agora - inicio) / duracao));
      const u = Math.min(1, Math.max(0, (agora - inicio - duracao) / recuo));
      const ida = 1 - Math.pow(1 - t, 2.3);
      const volta = u * u * (3 - 2 * u);
      const nx = deX + (m.folga - deX) * ida - m.folga * volta;
      const freio = 0.55 * Math.pow(t, 3) * (1 - volta) * Math.cos(volta * Math.PI);
      posicionar(nx, freio);
      if (!u) {
        espremer(
          m.empilhado
            ? m.magro + (largo - m.magro) * (1 - ida)
            : Math.min(W, m.magro + m.folga - nx)
        );
      }
      if (u < 1) requestAnimationFrame(passo);
      else chegar();
    };
    requestAnimationFrame(passo);
    setTimeout(chegar, duracao + recuo + 1200); // se o navegador pausar a animação, a bike termina no lugar
  }

  /* A entrada acontece uma vez, na primeira vez que a capa aparece. */
  function entrar() {
    if (entrou) return;
    if (document.hidden) {
      document.addEventListener("visibilitychange", entrar, { once: true });
      return;
    }
    entrou = true;
    const raiz = document.documentElement;
    if (quieto.matches || !raiz.classList.contains("vai-entrar")) {
      raiz.classList.remove("vai-entrar");
      return;
    }
    const imagens = [...bike.querySelectorAll("img")].map((i) =>
      i.decode ? i.decode().catch(() => {}) : null
    );
    const fonte = document.fonts
      ? document.fonts.load('850 100px "Archivo"', "MINHA MAGRELA")
      : null;
    const limite = new Promise((ok) => setTimeout(ok, 2500));
    Promise.race([Promise.all([...imagens, fonte, MM.placasProntas]), limite]).then(() => {
      if (!raiz.classList.contains("vai-entrar") || scrollY > 200) {
        raiz.classList.remove("vai-entrar");
        return;
      }
      medir();
      W = m.largo;
      espremer(m.largo);
      posicionar(m.fora, 0);
      raiz.classList.remove("vai-entrar");
      rolar(m.fora, 1050);
    });
  }

  /* Rolou a página, a bike anda uns px e as rodas giram junto. */
  function acompanharRolagem() {
    if (ocupado || quieto.matches || quadroPendente) return;
    const passo = () => {
      quadroPendente = 0;
      if (ocupado) return;
      if (!m) medir();
      const alvo = Math.min(m.folga, Math.max(0, scrollY * 0.09));
      const falta = alvo - x;
      if (Math.abs(falta) < 0.1) {
        if (alvo === 0) descansar();
        else posicionar(alvo, 0);
        return;
      }
      posicionar(x + falta * 0.2, 0);
      quadroPendente = requestAnimationFrame(passo);
    };
    quadroPendente = requestAnimationFrame(passo);
  }

  /* Dá para puxar a bike para trás: o título engorda. Soltou, ela volta e espreme de novo. */
  bike.addEventListener("pointerdown", (ev) => {
    if (ocupado || quieto.matches || ev.button) return;
    medir();
    const px = ev.clientX;
    let x0 = x,
      puxou = false,
      soltou = false;
    const mover = (e) => {
      const d = e.clientX - px;
      if (!puxou && Math.abs(d) < 5) return;
      if (!puxou) {
        puxou = true;
        ocupado = true;
        bike.classList.add("puxando");
        bike.setPointerCapture(ev.pointerId);
      }
      if (mudou) x0 *= remedir();
      posicionar(Math.max(-m.largura * 0.62, Math.min(m.folga, x0 + d)), 0);
      espremer(m.magro + Math.max(0, -x) * (m.empilhado ? 0.9 : 1));
    };
    const soltar = () => {
      if (soltou) return;
      soltou = true;
      bike.removeEventListener("pointermove", mover);
      bike.classList.remove("puxando");
      if (!puxou) return;
      if (mudou) remedir();
      if (x > -6) {
        ocupado = false;
        espremer(m.magro);
        acompanharRolagem();
        return;
      }
      rolar(x, Math.min(900, 380 + Math.abs(x) * 0.9));
    };
    bike.addEventListener("pointermove", mover);
    ["pointerup", "pointercancel", "lostpointercapture"].forEach((fim) =>
      bike.addEventListener(fim, soltar, { once: true })
    );
  });

  addEventListener("scroll", acompanharRolagem, { passive: true });
  addEventListener("resize", () => {
    if (ocupado) {
      mudou = true;
      return;
    }
    m = null;
    descansar();
    acompanharRolagem();
  });

  MM.abertura = { entrar };
})((window.MM = window.MM || {}));
