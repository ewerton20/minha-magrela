/* Minha Magrela
   oficina.js: serviços, dia, hora e o pedido pronto para o WhatsApp.
   O site nunca diz "agendado": quem confirma o horário é a loja. */
(function (MM) {
  "use strict";
  const { $, $$, html, icone, moeda, config: C, estado: E } = MM;
  const tela = $("#tela-oficina");
  const F = () => E.oficina;
  let faltou = [];
  let dias = [];
  let vigia = null;
  let encheu = ""; // aviso quando o dia escolhido deixa de caber

  const marcados = () => MM.servicos(F().servicos);
  const minutos = () =>
    MM.soma(marcados(), "minutos") + (aoVivo().length ? C.oficina.minutosAoVivo : 0);
  const total = () => MM.soma(marcados(), "preco");
  const aoVivo = () => MM.verAoVivo(F().sintomas); // partes que a loja precisa ver antes de dar preço
  const temPedido = () => F().servicos.length > 0 || aoVivo().length > 0;
  const textoTotal = () => (total() || !aoVivo().length ? moeda(total()) : "A combinar");
  const diaEscolhido = () => dias.find((d) => d.chave === F().dia);

  /* Os dias mudam quando entra serviço, quando chega pedido (até de outra aba) e com o relógio. */
  function conferirDias() {
    dias = MM.agenda(minutos());
    const f = F(),
      d = diaEscolhido();
    if (!f.dia || enviado() || (d && d.horas.length)) return;
    encheu =
      d && ["cheio", "não cabe"].includes(d.motivo)
        ? `${MM.maiuscula(MM.textoDia(d.data))}, não cabe mais esse serviço. Escolha outro dia.`
        : "";
    f.dia = "";
    f.hora = "";
  }

  function montar() {
    conferirDias();
    MM.pintar(
      tela,
      html`
      <div class="miolo tela-topo oficina-topo">
        <div>
          <h1 class="titulo titulo-tela">Oficina</h1>
          <p class="tela-frase">Marque os serviços, escolha quando deixar a bike e mande o pedido pronto para o WhatsApp da loja.</p>
        </div>
        <figure class="oficina-foto">${MM.fotoAmbiente("oficina", { tamanhos: "(max-width: 899px) 100vw, 50vw" })}</figure>
      </div>
      <div class="miolo oficina-grade">
        <form id="pedido-oficina" novalidate>
          <section class="passo" id="passo-doi"></section>
          <section class="passo" id="passo-servicos"></section>
          <section class="passo" id="passo-dia"></section>
          <section class="passo" id="passo-hora"></section>
          <section class="passo">
            <h2 class="titulo titulo-m">Sobre a bike</h2>
            <div class="dois">
              <div class="campo"><label for="of-bike">Que bike é e o que ela tem? <span class="leve">(se quiser)</span></label>
                <textarea class="entrada" id="of-bike" name="bike" maxlength="280" placeholder="Ex.: Caloi aro 26, o freio de trás chia">${F().bike}</textarea></div>
              <div class="campo"><label for="of-nome">Seu nome <span class="leve">(se quiser)</span></label>
                <input class="entrada" id="of-nome" name="nome" maxlength="60" autocomplete="given-name" value="${F().nome}"></div>
            </div>
          </section>
        </form>
        <aside class="ordem" aria-labelledby="t-ordem"></aside>
      </div>
      <div class="barra-total" hidden></div>`
    );
    pintarDoi();
    pintarServicos();
    pintarDia();
    pintarHora();
    pintarOrdem();
    // no celular o pedido fica lá embaixo: a barra mostra o total até ele aparecer
    if (vigia) vigia.disconnect();
    vigia = new IntersectionObserver(([e]) => {
      $(".barra-total", tela).hidden = e.isIntersecting || e.boundingClientRect.top < 0;
    });
    vigia.observe($(".ordem", tela));
  }

  const erro = (campo, texto) =>
    faltou.includes(campo) &&
    html`<p class="erro" id="falta-${campo}">${icone("alerta")}${texto}</p>`;

  /* onde dói? ---------------------------------------------------------
     Os pontos são botões de escolha comuns em cima da foto: no teclado, as setas andam de um para o outro.
     O lugar deles é medido a partir das rodas da bike fotografada. */
  const foto = MM.bike(C.oficina.fotoDoDiagnostico) || MM.bikes[0];
  function lugar([lado, alto]) {
    const [tras, frente] = foto.rodas,
      d = frente.x - tras.x;
    return `left:${((tras.x + lado * d) / 12).toFixed(2)}%;top:${((tras.y - alto * d) / 8).toFixed(2)}%`;
  }

  function pintarDoi() {
    MM.pintar(
      $("#passo-doi"),
      html`
      <h2 class="titulo titulo-m" id="t-doi" tabindex="-1">Onde dói?</h2>
      <p>Toque na parte que incomoda e diga o que acontece. Já sabe o serviço? Marque direto na lista mais abaixo.</p>
      <fieldset class="doi-cena"><legend class="oculto">Parte da bike que incomoda</legend>
        <div class="doi-palco">${MM.palco(foto, { grande: true, alt: "" })}
          ${C.oficina.sintomas.map(
            (p, i) => html`<label class="ponto" style="${lugar(p.ponto)}">
            <input type="radio" name="parte" id="ponto-${i}" value="${p.parte}" aria-label="${p.parte}" ${p.parte === F().parte && html`checked`}><span>${icone("certo")}</span><b>${p.parte}</b></label>`
          )}</div>
      </fieldset>
      <div class="doi-nomes" aria-hidden="true">${C.oficina.sintomas.map((p, i) => html`<label for="ponto-${i}" data-parte="${p.parte}">${icone("certo")}${p.parte}</label>`)}</div>
      <div class="doi-painel"></div>`
    );
    pintarSintomas();
  }

  function pintarSintomas() {
    const f = F(),
      p = C.oficina.sintomas.find((x) => x.parte === f.parte);
    const doem = new Set(MM.sintomas(f.sintomas).map((s) => s.parte));
    $$(".ponto", tela).forEach((l) =>
      l.classList.toggle("ponto-doi", doem.has(l.firstElementChild.value))
    );
    $$(".doi-nomes label", tela).forEach((l) => {
      l.classList.toggle("nome-atual", l.dataset.parte === f.parte);
      l.classList.toggle("nome-doi", doem.has(l.dataset.parte));
    });
    const ditos = p ? p.itens.filter((s) => f.sintomas.includes(s.id)) : [];
    MM.pintar(
      $(".doi-painel", tela),
      !p
        ? html`<p class="leve">Escolha um ponto da bike e os sintomas aparecem aqui.</p>`
        : html`
      <fieldset><legend class="titulo titulo-m">${p.parte}</legend>
        <div class="doi-opcoes">${p.itens.map((s) => html`<label class="opcao"><input type="checkbox" name="sintoma" value="${s.id}" data-foco="sintoma-${s.id}" ${ditos.includes(s) && html`checked`}><span>${s.texto}</span></label>`)}</div>
      </fieldset>
      <div aria-live="polite">${[...new Set(ditos.map((s) => s.servico).filter(Boolean))].map(palpite)}
        ${[...new Set(ditos.filter((s) => !s.servico).map((s) => s.aviso || "A loja olha a bike e passa o preço antes de mexer."))].map((t) => html`<p class="palpite"><strong>Precisa ver ao vivo.</strong> ${t}</p>`)}
        ${ditos.length > 0 && html`<p class="pequeno leve">É um palpite pelo que você contou. A loja confirma na bancada.</p>`}</div>`
    );
  }

  function palpite(id) {
    const [s] = MM.servicos([id]);
    const dono = marcados().find((x) => (x.jaInclui || []).includes(id));
    return html`<p class="palpite">Costuma ser <strong>${s.nome}</strong>: ${moeda(s.preco)}, ${MM.duracao(s.minutos)}. ${
      F().servicos.includes(id)
        ? "Já está no pedido."
        : dono
          ? `A ${dono.nome.toLowerCase()}, que já está no pedido, inclui.`
          : "Você tirou do pedido."
    }</p>`;
  }

  function pintarServicos() {
    const ids = F().servicos;
    MM.pintar(
      $("#passo-servicos"),
      html`
      <h2 class="titulo titulo-m">O que a bike precisa</h2>
      ${erro("servicos", "Marque pelo menos um serviço.")}
      <ul class="servicos servicos-largos">${C.oficina.servicos.map(
        (s) => html`<li><label class="servico">
        <input type="checkbox" name="servico" value="${s.id}" data-foco="of-${s.id}" ${ids.includes(s.id) && html`checked`}>
        <span>${s.nome}<small>${s.detalhe}</small></span>
        <span class="servico-preco numeros">${moeda(s.preco)}<small>${MM.duracao(s.minutos)}</small></span></label></li>`
      )}</ul>
      ${MM.repetidos(ids).map(
        ({
          dono,
          extra,
        }) => html`<p class="dica">A ${dono.nome.toLowerCase()} já inclui o ${extra.nome.toLowerCase()}.
        <button class="botao-texto" type="button" data-acao="tirar-servico" data-id="${extra.id}">Tirar e economizar ${MM.moedaCurta(extra.preco)}</button></p>`
      )}`
    );
  }

  function pintarDia() {
    MM.pintar(
      $("#passo-dia"),
      html`
      <h2 class="titulo titulo-m">Que dia você traz</h2>
      ${encheu ? html`<p class="erro" role="status">${icone("alerta")}${encheu}</p>` : erro("dia", "Escolha o dia.")}
      <fieldset class="dias"><legend class="oculto">Dia para deixar a bike</legend>
        ${dias
          .map((x) => (x.chave === F().dia ? { ...x, motivo: "" } : x))
          .map(
            (
              d
            ) => html`<label class="opcao ${d.motivo && "opcao-fora"}"><input type="radio" name="dia" value="${d.chave}" data-foco="dia-${d.chave}" ${d.chave === F().dia && html`checked`} ${d.motivo && html`disabled`} aria-label="${MM.textoDia(d.data)}${d.motivo && `, ${d.motivo}`}">
          <span aria-hidden="true"><small>${d.semana}</small><b>${d.data.getDate()}</b><small>${d.motivo || d.data.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "")}</small></span></label>`
          )}
      </fieldset>`
    );
  }

  function pintarHora() {
    const d = diaEscolhido();
    MM.pintar(
      $("#passo-hora"),
      html`
      <h2 class="titulo titulo-m">A que horas</h2>
      ${erro("hora", "Escolha a hora.")}
      ${
        d && !d.horas.length
          ? html`<p>Às ${MM.hora(Number(F().hora))}.</p>`
          : d
            ? html`<fieldset class="horas"><legend class="oculto">Hora para deixar a bike</legend>
        ${d.horas.map((h) => html`<label class="opcao"><input type="radio" name="hora" value="${h}" data-foco="hora-${h}" ${String(h) === String(F().hora) && html`checked`}><span>${MM.hora(h)}</span></label>`)}</fieldset>`
            : html`<p class="leve">Escolha o dia primeiro e as horas aparecem aqui.</p>`
      }`
    );
  }

  function mensagem() {
    const f = F(),
      d = diaEscolhido();
    return [
      `Oi, ${C.loja.nome}! Quero deixar a bike na oficina.`,
      "",
      ...(f.sintomas.length
        ? ["O que acontece:", ...MM.contarSintomas(f.sintomas).map((x) => `- ${x}`), ""]
        : []),
      "Serviços:",
      ...marcados().map((s) => `- ${s.nome}: ${moeda(s.preco)}`),
      aoVivo().length ? `- Ver ao vivo: ${MM.lista(aoVivo())}, preço a combinar` : null,
      `Total: ${total() ? moeda(total()) + (aoVivo().length ? ", mais o que for visto ao vivo" : "") : "a combinar"}`,
      "",
      `Quando: ${MM.textoDia(d.data)}, às ${MM.hora(Number(f.hora))}`,
      f.bike.trim() ? `Bike: ${f.bike.trim()}` : null,
      f.nome.trim() ? `Nome: ${f.nome.trim()}` : null,
      "",
      "Pode confirmar o horário?",
    ]
      .filter((x) => x !== null)
      .join("\n")
      .replace(/\n{3,}/g, "\n\n");
  }

  const pendencias = () => {
    const f = F(),
      d = diaEscolhido();
    return [
      !temPedido() && "servicos",
      !(d && d.horas.length) && "dia",
      !(d && d.horas.map(String).includes(String(f.hora))) && "hora",
    ].filter(Boolean);
  };

  /* Pedido já mandado? Vale enquanto serviços, dia e hora forem os mesmos. */
  const retrato = () => JSON.stringify([F().servicos, F().sintomas, F().dia, F().hora]);
  const enviado = () => (F().enviado && F().enviado.retrato === retrato() ? F().enviado : null);

  /* a ordem de serviço: papel com tudo que foi escolhido */
  function pintarOrdem() {
    const f = F(),
      itens = marcados(),
      d = diaEscolhido(),
      feito = enviado(),
      completo = !!feito || !pendencias().length;
    const fila = MM.pedidos.naFila().filter((p) => !feito || p.id !== feito.id);
    const pronta =
      completo && !aoVivo().length && MM.previsao(f.dia, Number(f.hora), minutos(), fila);
    MM.pintar(
      $(".ordem", tela),
      html`
      <h2 class="titulo titulo-m" id="t-ordem">Seu pedido</h2>
      ${
        temPedido()
          ? html`<ul class="ordem-itens">${itens.map((s) => html`<li><span>${s.nome}</span><span class="numeros">${moeda(s.preco)}</span></li>`)}
        ${aoVivo().length > 0 && html`<li><span>Ver ao vivo: ${MM.lista(aoVivo())}</span><span>a combinar</span></li>`}</ul>`
          : html`<p class="ordem-vazia leve">Os serviços que você marcar aparecem aqui, com o total.</p>`
      }
      <dl class="ordem-quando">
        <div><dt>Você deixa</dt><dd>${d ? `${MM.textoDia(d.data)}${f.hora !== "" ? `, às ${MM.hora(Number(f.hora))}` : ""}` : html`<span class="leve">escolha o dia</span>`}</dd></div>
        <div><dt>Fica pronta</dt><dd>${pronta ? `${MM.chaveDia(pronta.data) === f.dia ? "no mesmo dia" : MM.textoDia(pronta.data)}, até as ${MM.hora(pronta.hora)}` : aoVivo().length ? "depende do que a loja achar" : itens.length ? `${MM.duracao(minutos())} de trabalho` : html`<span class="leve">depende do serviço</span>`}</dd></div>
      </dl>
      <p class="ordem-total" aria-live="polite"><span>Total</span><span class="preco">${textoTotal()}</span></p>
      ${MM.mandar({
        id: "mandar-oficina",
        texto: "Mandar pedido no WhatsApp",
        pronto: completo,
        enviado: feito,
        link: completo ? MM.zap(C.loja.whatsapp, mensagem()) : "#oficina",
        limpar: { acao: "limpar-oficina", texto: "Começar outro" },
      })}
      ${MM.notaDoPedido("A loja confirma o horário pelo WhatsApp e você paga quando buscar.", "O prazo é uma previsão e já conta a fila da bancada.")}
      ${completo && html`<details class="previa"><summary>Ver a mensagem</summary><p>${mensagem()}</p></details>`}`
    );
    MM.pintar(
      $(".barra-total", tela),
      html`<p><small>Total</small><span class="preco">${textoTotal()}</span></p>
      <button class="botao" type="button" data-acao="seguir" data-foco="seguir">${completo ? "Conferir o pedido" : temPedido() ? "Escolher o dia" : "Marcar serviço"}</button>`
    );
  }

  tela.addEventListener("change", (ev) => {
    const f = F(),
      { name, value, checked } = ev.target;
    if (name === "servico" || name === "sintoma") {
      faltou = faltou.filter((x) => x !== "servicos");
      MM.oficina[name === "servico" ? "marcar" : "sintoma"](value, checked);
    }
    if (name === "parte") {
      f.parte = value;
      pintarSintomas();
      $(".doi-painel", tela).scrollIntoView({
        block: "nearest",
        behavior: MM.quieto() ? "auto" : "smooth",
      });
    }
    if (name === "dia") {
      f.dia = value;
      encheu = "";
      const d = diaEscolhido();
      if (!d.horas.map(String).includes(String(f.hora))) f.hora = "";
      faltou = faltou.filter((x) => x !== "dia");
      pintarDia();
      pintarHora();
      pintarOrdem();
    }
    if (name === "hora") {
      f.hora = value;
      faltou = faltou.filter((x) => x !== "hora");
      pintarHora();
      pintarOrdem();
    }
  });
  tela.addEventListener("input", (ev) => {
    if (ev.target.name !== "bike" && ev.target.name !== "nome") return;
    F()[ev.target.name] = ev.target.value;
    pintarOrdem();
  });
  MM.quando("servicos", () => {
    if (!tela.hidden && tela.firstChild) {
      conferirDias();
      pintarSintomas();
      pintarServicos();
      pintarDia();
      pintarHora();
      pintarOrdem();
    }
  });
  MM.quando("pedidos", () => {
    if (!tela.hidden && tela.firstChild) {
      conferirDias();
      pintarDia();
      pintarHora();
      pintarOrdem();
    }
  });

  tela.addEventListener("click", (ev) => {
    if (ev.target.closest("[data-acao='seguir']")) {
      seguir();
      return;
    }
    if (ev.target.closest("[data-acao='limpar-oficina']")) {
      Object.assign(F(), {
        servicos: [],
        sintomas: [],
        sugeridos: [],
        recusados: [],
        parte: "",
        dia: "",
        hora: "",
        bike: "",
        enviado: null,
      });
      MM.avisar("servicos");
      montar();
      $("h1", tela).focus({ preventScroll: true });
      scrollTo({ top: 0, behavior: "instant" });
      return;
    }
    if (!ev.target.closest("#mandar-oficina")) return;
    const antes = enviado();
    faltou = antes ? [] : pendencias();
    if (!faltou.length) {
      const f = F();
      f.enviado = { hora: MM.horaExata(), retrato: retrato(), id: antes ? antes.id : "" };
      if (!antes) {
        f.enviado.id = MM.pedidos.registrar({
          tipo: "oficina",
          nome: f.nome.trim(),
          obs: [...MM.contarSintomas(f.sintomas), f.bike.trim()].filter(Boolean).join(". "),
          dia: f.dia,
          hora: Number(f.hora),
          minutos: minutos(),
          total: total(),
          itens: [
            ...marcados().map((s) => ({ texto: s.nome, preco: s.preco })),
            ...(aoVivo().length
              ? [
                  {
                    texto: `Ver ao vivo: ${MM.lista(aoVivo())}`,
                    preco: null,
                    aoVivo: true,
                    partes: MM.lista(aoVivo()),
                  },
                ]
              : []),
          ],
        });
      }
      setTimeout(pintarOrdem, 60); // depois de o navegador abrir o WhatsApp
      return;
    }
    ev.preventDefault(); // falta algo: em vez de abrir o WhatsApp, leva até o que falta
    seguir();
  });

  function seguir() {
    faltou = pendencias();
    const suave = { behavior: MM.quieto() ? "auto" : "smooth" };
    if (!faltou.length) {
      $(".ordem", tela).scrollIntoView({ block: "start", ...suave });
      return;
    }
    pintarServicos();
    pintarDia();
    pintarHora();
    const passo = $(`#passo-${faltou[0]}`);
    passo.scrollIntoView({ block: "center", ...suave });
    const campo = passo.querySelector("input:not(:disabled)");
    if (campo) campo.focus({ preventScroll: true });
  }
  tela.addEventListener("submit", (ev) => ev.preventDefault());

  MM.telas.oficina = {
    titulo: () => "Oficina",
    mostrar(rota, { voltando }) {
      if (rota.marcar && !voltando && !F().servicos.includes(rota.marcar))
        MM.oficina.marcar(rota.marcar, true);
      encheu = "";
      faltou = [];
      montar();
      return rota.ancora === "doi" ? { ancora: "#t-doi", bloco: "#passo-doi" } : null;
    },
  };
})(window.MM);
