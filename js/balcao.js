/* Minha Magrela
   balcao.js: o outro lado do WhatsApp. Pedido chega, é confirmado, vai para a bancada e fica pronto. */
(function (MM) {
  "use strict";
  const { $, html, icone, moeda, config: C } = MM;
  const tela = $("#tela-balcao");
  let chegou = new Set(); // pedidos que acabaram de cair
  const abertas = new Set(); // mensagens que a pessoa deixou abertas

  function haQuanto(ms) {
    const min = Math.max(0, Math.round((MM.relogio().getTime() - ms) / 60000));
    if (min < 1) return "agora";
    if (min < 60) return `há ${min} min`;
    const dias = Math.floor(min / 1440);
    return dias < 1 ? `há ${Math.floor(min / 60)}h` : dias === 1 ? "ontem" : `há ${dias} dias`;
  }

  function verbo(p) {
    const { dia, minutos } = MM.agora(),
      hoje = MM.chaveDia(dia);
    if (p.dia < hoje || (p.dia === hoje && p.hora * 60 <= minutos)) return "Deixou";
    return ["novo", "confirmado"].includes(p.estado) ? "Deixa" : "Marcada para";
  }
  const quando = (p) =>
    p.tipo === "bike"
      ? `Retira na loja. ${p.pagamento}.`
      : `${verbo(p)} ${MM.textoDia(MM.diaDaChave(p.dia))}, às ${MM.hora(Number(p.hora))}`;

  const linkAviso = (texto) =>
    `https://wa.me/?text=${encodeURIComponent(texto.replace(/\u00a0/g, " "))}`;
  const textoTotal = (p) =>
    !p.total && p.itens.some((i) => i.preco == null) ? "A combinar" : moeda(p.total);

  function comanda(p, passo) {
    const aviso = MM.avisoDoPedido(p),
      visto = passo.id === "bancada" && MM.itemAoVivo(p);
    return html`<li class="comanda ${chegou.has(p.id) && "comanda-chegou"}" data-pedido="${p.id}">
      <div class="comanda-topo"><h3>${p.nome || "Sem nome"}</h3>${p.exemplo && html`<span class="etiqueta">exemplo</span>`}<span class="leve">${haQuanto(p.criado)}</span></div>
      <p class="comanda-quando">${quando(p)}</p>
      <ul>${p.itens.map((i) => html`<li><span>${i.qtd > 1 && `${i.qtd}x `}${i.texto}</span><span class="numeros" ${i.aoVivo && html`data-visto`}>${i.preco == null ? "a combinar" : moeda(i.preco)}</span></li>`)}</ul>
      ${p.obs && html`<p class="comanda-obs">${p.obs}</p>`}
      <p class="comanda-total"><span>Total${p.minutos > 0 && html`<small>${MM.duracao(p.minutos)} de serviço</small>`}</span><span class="preco">${textoTotal(p)}</span></p>
      ${
        visto &&
        html`<div class="campo comanda-preco"><label for="preco-${p.id}">Preço combinado <span class="leve">(${visto.partes || "visto ao vivo"})</span></label>
        <span class="com-rs"><i>R$</i><input class="entrada" id="preco-${p.id}" type="number" inputmode="decimal" min="0" max="99999" step="any" data-preco="${p.id}" data-foco="preco-${p.id}" value="${visto.preco ?? ""}"></span>
        <p class="erro" hidden>${icone("alerta")}Diga o preço combinado com o cliente.</p></div>`
      }
      <div class="comanda-acoes">
        <button class="botao botao-baixo ${passo.id !== "novo" && "botao-contorno"}" type="button" data-andar="1" data-id="${p.id}" data-foco="andar-${p.id}">${passo.acao}<span class="oculto">: pedido de ${p.nome || "cliente sem nome"}</span></button>
        ${passo.id !== "novo" && html`<button class="comanda-volta" type="button" data-andar="-1" data-id="${p.id}" data-foco="voltar-${p.id}" aria-label="Voltar uma etapa: pedido de ${p.nome || "cliente sem nome"}">${icone("volta")}</button>`}
      </div>
      ${["novo", "confirmado"].includes(p.estado) && html`<button class="comanda-recusa" type="button" data-recusar="${p.id}" data-foco="recusar-${p.id}">Recusar<span class="oculto">: pedido de ${p.nome || "cliente sem nome"}</span></button>`}
      <details data-aviso="${p.id}" ${abertas.has(p.id) && html`open`}><summary>Avisar o cliente</summary>
        <p class="recado">${aviso}</p>
        <a class="elo" href="${linkAviso(aviso)}" target="_blank" rel="noopener">Abrir no WhatsApp e escolher o contato</a>
      </details>
    </li>`;
  }

  function pintar() {
    const todos = MM.pedidos.todos();
    const porPasso = MM.PASSOS.map((passo) => ({
      passo,
      lista: todos.filter((p) => p.estado === passo.id).sort((a, b) => b.criado - a.criado),
    }));
    const entregues = todos.filter((p) => p.estado === "entregue");
    MM.pintar(
      tela,
      html`
      <div class="miolo tela-topo">
        <h1 class="titulo titulo-tela">Balcão</h1>
        <p class="tela-frase">O outro lado do WhatsApp: o que chega pelo site cai aqui, e a loja leva até a entrega. Tudo fica só neste navegador.</p>
      </div>
      <p class="oculto" aria-live="polite">${MM.lista(porPasso.map(({ passo, lista }) => `${passo.nome}: ${lista.length}`))}</p>
      <div class="miolo balcao">${porPasso.map(
        ({ passo, lista }) => html`
        <section class="coluna" aria-labelledby="col-${passo.id}">
          <h2 class="titulo titulo-m" id="col-${passo.id}" tabindex="-1">${passo.nome} <span>${lista.length}</span></h2>
          ${lista.length ? html`<ul>${lista.map((p) => comanda(p, passo))}</ul>` : html`<p class="coluna-vazia">${passo.vazio}</p>`}
        </section>`
      )}
      </div>
      <div class="miolo balcao-botoes">
        <button class="botao-texto" type="button" data-limpar="${todos.some((p) => p.exemplo) ? "exemplos" : "voltar"}">${todos.some((p) => p.exemplo) ? "Tirar os exemplos" : "Trazer os exemplos de volta"}</button>
        ${entregues.length > 0 && html`<p>${MM.plural(entregues.length, "entregue", "entregues")}, ${moeda(MM.soma(entregues, "total"))}. <button class="botao-texto" type="button" data-limpar="entregues">Limpar</button></p>`}
        <p class="leve">Para ver um pedido cair ao vivo, deixe esta tela aberta e mande outro em <a class="elo" href="#oficina">uma segunda aba</a>.</p>
      </div>
      ${faixaFeita()}
      <div class="miolo balcao-pe">
        <section aria-labelledby="t-bancada">
          <h2 class="titulo titulo-m" id="t-bancada">Bancada, dia a dia</h2>
          <p>Cabem ${MM.duracao(C.oficina.capacidade)} de trabalho por dia. Quando enche, o dia sai sozinho da agenda do cliente.</p>
          <ul class="ocupacao">${dias(todos)}</ul>
          ${todos.some((p) => p.exemplo) && html`<p class="pequeno leve"><i class="amostra"></i>Listrado é exemplo e não conta na agenda.</p>`}
        </section>
        <section aria-labelledby="t-buscas">
          <h2 class="titulo titulo-m" id="t-buscas">Procuraram e não acharam</h2>
          ${buscas()}
        </section>
      </div>`
    );
  }

  /* depois de entregar ou recusar: a comanda sai do quadro, mas dá para voltar atrás */
  let feita = null; // { id, antes }
  function faixaFeita() {
    const p = feita && MM.pedidos.todos().find((x) => x.id === feita.id);
    if (!p) return null;
    const recusado = p.estado === "recusado",
      aviso = MM.avisoDoPedido(p);
    return html`<div class="feita no-azul" role="status">
      <p><strong>Pedido de ${p.nome || "cliente sem nome"} ${recusado ? "recusado" : "entregue"}.</strong>${recusado && html` <span>${aviso}</span>`}</p>
      <div>${recusado && html`<a class="botao botao-baixo" href="${linkAviso(aviso)}" target="_blank" rel="noopener">Avisar no WhatsApp</a>`}
        <button class="botao-texto" type="button" data-desfazer data-foco="desfazer">Desfazer</button></div></div>`;
  }

  /* minutos marcados em cada dia, contra o que a bancada aguenta */
  function dias(todos) {
    const cabe = C.oficina.capacidade;
    return MM.agenda()
      .filter((d) => !["fechada", "feriado"].includes(d.motivo))
      .slice(0, 6)
      .map((d) => {
        const doDia = todos.filter(
          (p) =>
            p.tipo === "oficina" && p.dia === d.chave && !["pronto", "entregue"].includes(p.estado)
        );
        const total = MM.soma(doDia, "minutos");
        return html`<li><span class="ocupacao-dia">${MM.maiuscula(d.semana)}<small>${MM.textoDia(d.data).split(", ")[1]}</small></span>
        <span class="barra" aria-hidden="true">${doDia.map((p) => html`<i class="${p.exemplo && "listrado"}" style="width:${((p.minutos / cabe) * 100).toFixed(1)}%"></i>`)}</span>
        <span class="numeros">${total ? MM.duracao(total) : "livre"}</span></li>`;
      });
  }

  function buscas() {
    const l = MM.buscasPerdidas.todas();
    if (!l.length)
      return html`<p>Quando alguém busca uma bike que a loja não tem, o que a pessoa escreveu aparece aqui. Teste: procure “monark” no <a class="elo" href="#bikes">catálogo</a>.</p>`;
    return html`<p>O que a pessoa escreveu no catálogo e voltou sem resposta. É pista do que ter no salão.</p>
      <ul class="perdidas">${l.map((b) => html`<li><strong>${b.texto}</strong><span class="numeros">${MM.plural(b.vezes, "vez", "vezes")}</span></li>`)}</ul>
      <button class="botao-texto" type="button" data-limpar="buscas">Limpar</button>`;
  }

  /* A comanda anda de uma coluna para a outra na frente da pessoa. */
  function andar(id, quanto) {
    const achar = () => tela.querySelector(`[data-pedido="${id}"]`);
    const trocar = () => {
      const p = MM.pedidos.andar(id, quanto),
        el = achar();
      if (el) el.scrollIntoView({ block: "nearest", inline: "center" });
      else if (p) {
        feita = { id, antes: "pronto" };
        pintar();
        $("[data-desfazer]", tela).focus({ preventScroll: true });
      }
    };
    const antes = achar();
    if (!document.startViewTransition || MM.quieto() || innerWidth < 900) {
      trocar();
      return;
    }
    antes.style.viewTransitionName = "comanda";
    let depois;
    const t = document.startViewTransition(() => {
      trocar();
      depois = achar();
      if (depois) depois.style.viewTransitionName = "comanda";
    });
    t.ready.catch(() => {});
    t.finished.finally(() => {
      if (depois) depois.style.viewTransitionName = "";
    });
  }

  tela.addEventListener("click", (ev) => {
    const passo = ev.target.closest("[data-andar]"),
      limpa = ev.target.closest("[data-limpar]");
    const recusa = ev.target.closest("[data-recusar]");
    if (recusa) {
      feita = {
        id: recusa.dataset.recusar,
        antes: MM.pedidos.por(recusa.dataset.recusar, "recusado"),
      };
      pintar();
      $("[data-desfazer]", tela).focus({ preventScroll: true });
      return;
    }
    if (ev.target.closest("[data-desfazer]")) {
      const { id, antes } = feita;
      feita = null;
      MM.pedidos.por(id, antes);
      tela.querySelector(`[data-andar="1"][data-id="${id}"]`).focus({ preventScroll: true });
      return;
    }
    // sem o preço combinado a bike não fica pronta: senão a mensagem sai sem valor
    const campo =
      passo &&
      passo.dataset.andar === "1" &&
      passo.closest(".comanda").querySelector("[data-preco]");
    if (campo && !(campo.valueAsNumber >= 0)) {
      campo.closest(".campo").querySelector(".erro").hidden = false;
      campo.focus();
      return;
    }
    if (passo || limpa) feita = null;
    if (passo) {
      chegou.delete(passo.dataset.id);
      andar(passo.dataset.id, Number(passo.dataset.andar));
    }
    if (limpa) {
      if (limpa.dataset.limpar === "buscas") MM.buscasPerdidas.limpar();
      else if (limpa.dataset.limpar === "voltar") MM.pedidos.trazerExemplos();
      else MM.pedidos.limpar(limpa.dataset.limpar);
      $("h1", tela).focus({ preventScroll: true });
    }
  });
  tela.addEventListener("input", (ev) => {
    const id = ev.target.dataset.preco;
    if (!id) return;
    const v = ev.target.valueAsNumber,
      c = ev.target.closest(".comanda");
    const p = MM.pedidos.combinar(id, v >= 0 && v <= 99999 ? Math.round(v * 100) / 100 : null),
      aviso = MM.avisoDoPedido(p);
    $(".erro", c).hidden = true;
    const linha = $("[data-visto]", c),
      visto = MM.itemAoVivo(p);
    if (linha) linha.textContent = visto.preco == null ? "a combinar" : moeda(visto.preco);
    $(".comanda-total .preco", c).textContent = textoTotal(p);
    $(".recado", c).textContent = aviso;
    $("details a", c).href = linkAviso(aviso);
  });
  tela.addEventListener(
    "toggle",
    (ev) => {
      const id = ev.target.dataset && ev.target.dataset.aviso;
      if (id) abertas[ev.target.open ? "add" : "delete"](id);
    },
    true
  );

  MM.quando("pedidos", (novos) => {
    if (tela.hidden || !tela.firstChild) return;
    chegou = new Set(novos || []);
    pintar();
    const primeiro = $(".comanda-chegou", tela);
    if (primeiro)
      primeiro.scrollIntoView({
        block: "nearest",
        inline: "center",
        behavior: MM.quieto() ? "auto" : "smooth",
      });
  });

  MM.telas.balcao = {
    titulo: () => "Balcão",
    mostrar() {
      feita = null;
      MM.pedidos.comExemplos();
      // quem acabou de mandar um pedido e veio olhar encontra ele marcado
      const recente = MM.relogio().getTime() - 180000;
      chegou = new Set(
        MM.pedidos
          .todos()
          .filter((p) => !p.exemplo && p.estado === "novo" && p.criado > recente)
          .map((p) => p.id)
      );
      pintar();
    },
  };
})(window.MM);
