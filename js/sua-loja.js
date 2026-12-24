/* Minha Magrela
   sua-loja.js: encaixa qualquer nome na placa e no título, e a tela em que a pessoa veste o site. */
(function (MM) {
  "use strict";
  const { $, $$, html, icone, moeda, config: C } = MM;
  const tela = $("#tela-sua-loja");

  /* Cada linha ganha a largura de letra (62 a 125) que faz ela fechar no mesmo tamanho da outra.
     Curta demais até na letra mais larga? O corpo cresce. Comprida demais? Diminui. */
  const ALVO = 3.64; // largura da linha, em corpos: é a de MAGRELA na letra mais fina
  const regua = document.createElement("span");
  regua.style.cssText =
    "position:absolute;left:0;top:0;visibility:hidden;white-space:nowrap;text-transform:uppercase;font-family:Archivo;font-size:100px";

  function encaixar(linhas, peso, alturaMaxima) {
    document.body.append(regua);
    regua.style.fontWeight = peso;
    const saida = linhas.filter(Boolean).map((texto) => {
      const [a, b, c] = [62, 100, 125].map((w) => {
        regua.style.fontStretch = w + "%";
        regua.textContent = texto;
        return regua.getBoundingClientRect().width / 100;
      });
      if (ALVO <= a) return { l: 62, t: ALVO / a };
      if (ALVO >= c) return { l: 125, t: ALVO / c };
      return {
        l: ALVO < b ? 62 + ((ALVO - a) / (b - a)) * 38 : 100 + ((ALVO - b) / (c - b)) * 25,
        t: 1,
      };
    });
    regua.remove();
    const n = saida.length,
      soma = saida.reduce((s, x) => s + x.t, 0);
    if (soma > alturaMaxima)
      saida.forEach((x) => {
        if (x.t > 1) x.t = 1 + (x.t - 1) * ((alturaMaxima - n) / (soma - n));
      });
    return saida;
  }

  /* acento na segunda linha (ZÉ) ou cedilha na primeira (ROÇA) pede um respiro entre as duas */
  const respiro = ([um, dois]) =>
    (/[À-ÖØ-Ý]/.test((dois || "").toUpperCase()) ? 0.15 : 0) + (/ç/i.test(um) && dois ? 0.07 : 0);

  const VARIAVEIS = ["placa", "titulo"]
    .flatMap((q) => [1, 2].flatMap((i) => [`--${q}-l${i}`, `--${q}-t${i}`]))
    .concat("--entre-linhas");

  /* placa do topo, do rodapé e o título da capa. Devolve uma promessa: a capa espera por ela para medir. */
  MM.pintarPlacas = () => {
    const linhas = C.loja.placa,
      raiz = document.documentElement.style;
    $$(".placa, #titulo-inicio").forEach((p) => {
      p.querySelectorAll("span").forEach((s, i) => {
        s.textContent = linhas[i] || "";
      });
      if (p.matches("a")) p.setAttribute("aria-label", `${C.loja.nome}, página inicial`);
    });
    if (!MM.vestir.atual()) {
      VARIAVEIS.forEach((v) => raiz.removeProperty(v));
      return Promise.resolve();
    }
    const por = (nome, medidas) =>
      [0, 1].forEach((i) => {
        const x = medidas[i] || { l: 62, t: 1 };
        raiz.setProperty(`--${nome}-l${i + 1}`, x.l.toFixed(1) + "%");
        raiz.setProperty(`--${nome}-t${i + 1}`, x.t.toFixed(3) + "em");
      });
    const medir = () => {
      const r = respiro(linhas);
      raiz.setProperty("--entre-linhas", r + "em");
      por("placa", encaixar(linhas, 800, 2.1 - r * 1.3));
      por("titulo", encaixar(linhas, 850, 2.6));
    };
    if (!document.fonts || document.fonts.check('800 100px "Archivo"', linhas.join(" "))) {
      medir();
      return Promise.resolve();
    }
    return document.fonts.load('800 100px "Archivo"', linhas.join(" ")).then(medir, medir);
  };

  /* a tela ------------------------------------------------------------------ */
  const CORES = [
    ["#073369", "Azul"],
    ["#0b5d3b", "Verde"],
    ["#a3161a", "Vermelho"],
    ["#5c1230", "Vinho"],
    ["#4b2a7b", "Roxo"],
    ["#23282f", "Grafite"],
  ];
  const horas = (de, ate) => Array.from({ length: ate - de + 1 }, (_, i) => de + i);
  const opcoes = (lista, atual, texto) =>
    lista.map(
      (v) => html`<option value="${v}" ${v === atual && html`selected`}>${texto(v)}</option>`
    );

  function pintar(rota) {
    const vestida = MM.vestir.atual(),
      r = vestida || MM.vestir.original;
    const temNome =
      vestida &&
      [r.linha1, r.linha2].join() !== [MM.vestir.original.linha1, MM.vestir.original.linha2].join();
    MM.pintar(
      tela,
      html`
      <div class="miolo tela-topo vestir">
        <div>
          <h1 class="titulo titulo-tela">Vista a sua loja</h1>
          <p class="tela-frase">Escreva o nome da sua loja. O site inteiro troca de placa na hora: título, cor, horário e contas.</p>
          ${rota && rota.cortado && html`<p class="erro vestir-cortado">${icone("alerta")}Este link veio cortado. Peça de novo ou escreva o nome da sua loja aqui.</p>`}
          <div class="esquina" aria-hidden="true">
            <i class="esquina-poste"></i>
            <p class="placa placa-grande"><span></span><span></span></p>
            <div class="esquina-bike">${MM.palco(MM.bike(C.capas.mtb) || MM.bikes[0], { alt: "" })}</div>
          </div>
        </div>
        <form class="vestir-form" novalidate>
          <div class="vestir-nome">
            <div class="campo"><label for="v-linha1">Nome na placa</label>
              <input class="entrada" id="v-linha1" name="linha1" maxlength="40" autocomplete="off" placeholder="Bike do" value="${temNome ? r.linha1 : ""}"></div>
            <div class="campo"><label for="v-linha2">Segunda linha <span class="leve">(se tiver)</span></label>
              <input class="entrada" id="v-linha2" name="linha2" maxlength="40" autocomplete="off" placeholder="Zé" value="${temNome ? r.linha2 : ""}"></div>
          </div>
          <div class="campo"><label for="v-cidade">Cidade</label>
            <input class="entrada" id="v-cidade" name="cidade" maxlength="26" autocomplete="off" placeholder="${MM.vestir.original.cidade}" value="${r.cidade === MM.vestir.original.cidade ? "" : r.cidade}"></div>
          <fieldset class="cores"><legend class="rotulo">Cor da placa</legend>
            ${CORES.map(([cor, nome]) => html`<label class="cor" style="--cor:${cor}"><input type="radio" name="cor" value="${cor}" ${r.cor === cor && html`checked`}><span></span><small>${nome}</small></label>`)}
            <label class="cor cor-livre"><input type="color" name="cor-livre" value="${r.cor}"><span></span><small>Outra</small></label>
          </fieldset>
          <p class="vestir-aviso" role="status"></p>
          <div class="vestir-tres">
            <div class="campo"><label for="v-abre">Abre</label><select class="entrada" id="v-abre" name="abre">${opcoes(horas(6, 12), r.abre, MM.hora)}</select></div>
            <div class="campo"><label for="v-fecha">Fecha</label><select class="entrada" id="v-fecha" name="fecha">${opcoes(horas(13, 22), r.fecha, MM.hora)}</select></div>
            <div class="campo"><label for="v-pix">Desconto Pix</label><select class="entrada" id="v-pix" name="pix">${opcoes([0, 3, 5, 7, 10, 12, 15], r.pix, (v) => (v ? v + "%" : "Nenhum"))}</select></div>
          </div>
          <div class="vestir-link"></div>
        </form>
      </div>`
    );
    MM.pintarPlacas();
    pintarLink();
  }

  /* o que já trocou, com frases de verdade do site, e o link para mandar */
  function pintarLink() {
    const vestida = MM.vestir.atual(),
      exemplo = MM.destaques()[0];
    $(".vestir-aviso", tela).textContent = MM.vestir.escureceu()
      ? "A placa fica na sua cor. Nos textos sobre o branco ela sai mais escura, para dar leitura."
      : "";
    MM.pintar(
      $(".vestir-link", tela),
      html`
      <ul class="vestir-prova">
        <li>${MM.situacao().longa}.</li>
        <li>${C.pagamento.descontoPix ? `${MM.moedaCurta(exemplo.preco)} no Pix sai por ${moeda(MM.pix(exemplo.preco))}.` : "Sem desconto no Pix."}</li>
        <li>No WhatsApp: “Oi, ${C.loja.nome}! Quero fechar este pedido”.</li>
      </ul>
      ${
        vestida
          ? html`
        <div class="campo"><label for="v-link">Link que já abre assim</label>
          <div class="copiar"><input class="entrada" id="v-link" readonly value="${MM.vestir.link()}"><button class="botao" type="button" data-acao="copiar-link" data-foco="copiar-link">Copiar</button></div></div>
        <p class="acoes"><a class="botao botao-contorno botao-baixo" href="#inicio">Ver a página inicial</a></p>
        <p class="pequeno leve">O link leva só nome, cidade, cor, horas e desconto. Não leva telefone nem endereço, e a página sempre avisa que é uma prévia.</p>`
          : ""
      }`
    );
  }

  function ler() {
    const f = $(".vestir-form", tela),
      v = (nome) => f.elements[nome].value;
    const marcada = f.querySelector("[name='cor']:checked");
    return {
      linha1: v("linha1"),
      linha2: v("linha2"),
      cidade: v("cidade"),
      cor: marcada ? marcada.value : v("cor-livre"),
      abre: v("abre"),
      fecha: v("fecha"),
      pix: v("pix"),
    };
  }

  tela.addEventListener("input", (ev) => {
    if (!ev.target.name) return;
    if (ev.target.name === "cor-livre")
      $$("[name='cor']", tela).forEach((r) => {
        r.checked = false;
      });
    if (ev.target.name === "cor") $("[name='cor-livre']", tela).value = ev.target.value;
    MM.vestir.aplicar(ler());
  });
  tela.addEventListener("submit", (ev) => ev.preventDefault());

  tela.addEventListener("click", (ev) => {
    const copiar = ev.target.closest("[data-acao='copiar-link']");
    if (copiar) MM.copiar($("#v-link"), copiar);
  });

  MM.quando("vestiu", () => {
    if (!tela.hidden && $(".vestir-link", tela)) pintarLink();
  });

  MM.telas["sua-loja"] = { titulo: () => "Vista a sua loja", mostrar: pintar };
})(window.MM);
