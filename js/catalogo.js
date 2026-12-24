/* Minha Magrela
   catalogo.js: todas as bikes, com filtro, busca e ordem. */
(function (MM) {
  "use strict";
  const { $, html, icone, config: C, estado: E } = MM;
  const tela = $("#tela-bikes");
  const FILTROS = ["aro", "uso", "preco", "busca"]; // o tipo fica no endereço
  const AROS = ["29", "28", "27.5", "700", "26", "24", "20", "18", "16", "14", "12"];
  let montada = false;

  function montar() {
    montada = true;
    MM.pintar(
      tela,
      html`
      <div class="cat-topo miolo">
        <div><h1 class="titulo titulo-tela"></h1><p class="cat-frase"></p></div>
        <form class="busca" role="search">
          <label class="oculto" for="busca">Buscar no catálogo</label>
          ${icone("lupa")}
          <input class="entrada" id="busca" type="search" placeholder="Nome, cor, aro..." autocomplete="off" enterkeyhint="search">
        </form>
      </div>
      <div class="cat-barra"><div class="miolo">
        <nav class="tipos" aria-label="Tipo de bike"></nav>
        <button class="abre-filtros" type="button" aria-expanded="false" aria-controls="filtros">${icone("filtro")}<span>Filtros</span></button>
        <form class="filtros" id="filtros">
          ${seletor("aro", "Aro")}${seletor("uso", "Uso")}${seletor("preco", "Preço")}
          <label class="oculto" for="f-ordem">Ordenar</label>
          <select class="entrada" id="f-ordem" name="ordem">
            <option value="">Ordem da vitrine</option><option value="menor">Menor preço</option><option value="maior">Maior preço</option><option value="nome">Nome, de A a Z</option>
          </select>
        </form>
      </div></div>
      <div class="miolo">
        <div class="cat-conta"><p aria-live="polite"></p><button class="botao-texto" type="button" data-acao="limpar" hidden>Limpar filtros</button></div>
        <ul class="grade grade-rua"></ul>
        <div class="vazio" hidden></div>
      </div>`
    );

    // busca que não acha nada vai para o balcão, depois de a pessoa parar de digitar
    let espera;
    const anotar = () => {
      clearTimeout(espera);
      const t = E.filtros.busca;
      if (t && !MM.filtrar({ busca: t }).length) MM.buscasPerdidas.anotar(t);
    };
    $("#busca").addEventListener("input", (ev) => {
      E.filtros.busca = ev.target.value;
      atualizar();
      clearTimeout(espera);
      espera = setTimeout(anotar, 1500);
    });
    $("#busca").addEventListener("change", anotar);
    $(".busca", tela).addEventListener("submit", (ev) => {
      ev.preventDefault();
      $("#busca").blur();
    });
    $("#filtros").addEventListener("change", (ev) => {
      E.filtros[ev.target.name] = ev.target.value;
      atualizar();
    });
    $("#filtros").addEventListener("submit", (ev) => ev.preventDefault());
    $(".abre-filtros", tela).addEventListener("click", (ev) => {
      const abriu = $("#filtros").classList.toggle("aberto");
      ev.currentTarget.setAttribute("aria-expanded", abriu);
    });
    tela.addEventListener("click", (ev) => {
      const b = ev.target.closest("[data-acao='limpar'], [data-tira]");
      if (!b) return;
      if (b.dataset.tira === "tipo") {
        MM.ir("#bikes");
        return;
      }
      (b.dataset.tira ? [b.dataset.tira] : FILTROS).forEach((k) => {
        E.filtros[k] = "";
      });
      if (!b.dataset.tira && E.filtros.tipo) MM.ir("#bikes");
      else atualizar();
      $("#tela-bikes h1").focus({ preventScroll: true });
    });
  }

  const seletor = (nome, rotulo) =>
    html`<label class="oculto" for="f-${nome}">${rotulo}</label><select class="entrada" id="f-${nome}" name="${nome}"></select>`;

  /* Cada opção diz quantas bikes ela traz com os outros filtros ligados. Zero = desligada. */
  function opcoes(nome, vazio, lista) {
    const base = MM.filtrar(E.filtros, nome);
    const atual = E.filtros[nome];
    const conta = lista.map(([valor, texto]) => [
      valor,
      texto,
      MM.filtrar({ ...E.filtros, [nome]: valor }).length,
    ]);
    MM.pintar(
      $(`#f-${nome}`),
      html`<option value="">${vazio}</option>${conta.map(
        ([valor, texto, n]) => html`
      <option value="${valor}" ${valor === atual && html`selected`} ${!n && valor !== atual && html`disabled`}>${texto} (${n})</option>`
      )}`
    );
    $(`#f-${nome}`).classList.toggle("ligado", !!atual);
    return base;
  }

  function atualizar() {
    const f = E.filtros;
    const tipo = MM.tipo(f.tipo);
    $("h1", tela).textContent = tipo ? tipo.titulo : "Bikes";
    $(".cat-frase", tela).textContent = tipo
      ? tipo.frase
      : "Todas as que estão no salão, montadas e com preço.";
    if ($("#busca").value !== f.busca) $("#busca").value = f.busca;

    MM.pintar(
      $(".tipos", tela),
      [{ id: "", nome: "Todas" }, ...C.tipos].map(
        (t) => html`
      <a href="#bikes${t.id && "-" + t.id}" data-foco="tipo-${t.id}" ${t.id === f.tipo && html`aria-current="true"`}>${t.nome} <span>${MM.filtrar({ ...f, tipo: t.id }).length}</span></a>`
      )
    );

    const existe = (campo) => new Set(MM.bikes.flatMap((b) => b[campo]));
    const aros = existe("aro"),
      usos = existe("uso");
    opcoes(
      "aro",
      "Aro",
      AROS.filter((a) => aros.has(a)).map((a) => [a, `Aro ${a}`])
    );
    opcoes(
      "uso",
      "Uso",
      Object.entries(MM.USOS).filter(([u]) => usos.has(u))
    );
    opcoes(
      "preco",
      "Preço",
      MM.faixas().map((x) => [x.id, x.nome])
    );
    $("#f-ordem").value = f.ordem;

    const lista = MM.ordenar(MM.filtrar(f), f.ordem);
    const ligados = FILTROS.filter((k) => f[k]);
    const noPainel = ligados.filter((k) => k !== "busca").length;
    $(".abre-filtros span", tela).textContent = noPainel ? `Filtros (${noPainel})` : "Filtros";
    $(".cat-conta p", tela).textContent = lista.length
      ? `${MM.plural(lista.length, "bike", "bikes")}${lista.length > 1 ? `, de ${MM.moedaCurta(Math.min(...lista.map((b) => b.preco)))} a ${MM.moedaCurta(Math.max(...lista.map((b) => b.preco)))}` : ""}`
      : "";
    $(".cat-conta button", tela).hidden = !ligados.length;

    const grade = $(".grade", tela),
      vazio = $(".vazio", tela);
    grade.hidden = !lista.length;
    vazio.hidden = !!lista.length;
    MM.pintar(grade, MM.cartoes(lista));
    if (!lista.length) pintarVazio(vazio);
  }

  /* Nada encontrado: mostra o que tirar para as bikes voltarem, e quantas voltam. */
  function pintarVazio(area) {
    const f = E.filtros;
    const nomes = {
      tipo: "Qualquer tipo",
      aro: "Qualquer aro",
      uso: "Qualquer uso",
      preco: "Qualquer preço",
      busca: `Sem “${f.busca}”`,
    };
    const saidas = Object.keys(nomes)
      .filter((k) => f[k])
      .map((k) => ({ k, nome: nomes[k], n: MM.filtrar({ ...f, [k]: "" }).length }))
      .filter((s) => s.n);
    MM.pintar(
      area,
      html`
      <h2 class="titulo titulo-m">Nenhuma bike com tudo isso junto</h2>
      ${
        saidas.length
          ? html`<p>Solte um dos filtros e elas voltam:</p>
        <p class="vazio-saidas">${saidas.map((s) => html`<button class="botao botao-contorno botao-baixo" type="button" data-tira="${s.k}">${s.nome} (${s.n})</button>`)}</p>`
          : html`<p>Limpe os filtros ou pergunte para a loja: <a class="elo" data-zap="oi" href="#" target="_blank" rel="noopener">${C.loja.telefone}</a></p>
        <p class="vazio-saidas"><button class="botao botao-contorno botao-baixo" type="button" data-acao="limpar">Limpar filtros</button></p>`
      }`
    );
    MM.avisar("pintou", area);
  }

  MM.telas.bikes = {
    titulo: (rota) => (rota.tipo ? MM.tipo(rota.tipo).titulo : "Bikes"),
    mostrar(rota, { voltando, de }) {
      if (!montada) montar();
      const f = E.filtros;
      // chegou de outra tela por um link: começa limpo. Voltou, ou trocou só o tipo: mantém os filtros.
      if (de && de.tela !== "bikes" && !voltando)
        FILTROS.forEach((k) => {
          f[k] = "";
        });
      f.tipo = rota.tipo;
      if (rota.aro && !voltando) f.aro = rota.aro;
      atualizar();
      if (rota.sumiu) MM.avisar("recado", "Essa bike saiu do catálogo. Estas estão no salão.");
    },
  };
})(window.MM);
