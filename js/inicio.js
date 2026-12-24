/* Minha Magrela
   inicio.js: a página inicial. Modelos, destaques, as 3 perguntas e a oficina da casa. */
(function (MM) {
  "use strict";
  const { $, html, icone, moeda, moedaCurta, config: C, estado: E } = MM;
  const tela = $("#tela-inicio");

  const OBJETIVOS = [
    ["trabalho", "Ir para o trabalho"],
    ["passeio", "Passear"],
    ["trilha", "Fazer trilha"],
    ["treino", "Treinar"],
    ["crianca", "Dar para uma criança"],
  ];
  const CHAOS = [
    ["asfalto", "No asfalto"],
    ["terra", "Na terra"],
    ["misto", "Um pouco de cada"],
  ];

  /* abertura: números que saem do catálogo --------------------------- */
  function abertura() {
    if (!MM.bikes.length) return;
    const precos = MM.bikes.map((b) => b.preco);
    $("#conta-abertura").textContent =
      `${MM.plural(MM.bikes.length, "bike", "bikes")} a partir de ${moedaCurta(Math.min(...precos))}, e uma oficina que atende qualquer marca.`;
    const capa = MM.bike("mtb-02");
    if (capa)
      MM.pintar(
        $("#legenda-abertura"),
        html`<span>Na foto:</span> <a class="elo" href="#bike-${capa.id}">${capa.nome}</a>`
      );
  }

  /* nossos modelos: uma bike de cada tipo, no tamanho real entre elas -- */
  function modelos() {
    const itens = C.tipos.map((t) => {
      const lista = MM.bikes.filter((b) => b.tipo === t.id);
      if (!lista.length) return null;
      const capa = MM.bike(C.capas[t.id]) || lista[0];
      return html`<li style="--real:${MM.escalaReal(capa).toFixed(3)}"><a href="#bikes-${t.id}">
        <span class="modelo-bike">${MM.palco(capa, { alt: "" })}</span>
        <span class="modelo-texto"><strong class="titulo">${t.nome}</strong>
        <span>${lista.length === 1 ? "1 bike," : `${lista.length} bikes a partir de`} <b>${moedaCurta(MM.maisBarata(lista).preco)}</b></span></span>
      </a></li>`;
    });
    MM.pintar($("#modelos"), itens);
  }

  function destaques() {
    MM.pintar(
      $("#destaques"),
      MM.destaques().map((b) => MM.cartao(b, { nivel: "h3", destaque: true }))
    );
    $("#ver-todas").textContent = `Ver as ${MM.bikes.length} bikes`;
  }

  /* faixa azul: cada fato com um exemplo de verdade ------------------- */
  function faixa() {
    const exemplo = MM.destaques()[0];
    const pix = C.pagamento.descontoPix;
    $("#titulo-pix").textContent = pix ? `${pix}% de desconto no Pix` : "Pix ou cartão";
    MM.$$("[data-conta='parcelas']").forEach((e) => {
      e.textContent = C.pagamento.parcelas;
    });
    if (exemplo) {
      $("#exemplo-pix").textContent = !pix
        ? "Pelo mesmo preço"
        : `${moedaCurta(exemplo.preco)} sai por ${moeda(MM.pix(exemplo.preco))}`;
      $("#exemplo-parcela").textContent =
        `${moedaCurta(exemplo.preco)} em ${C.pagamento.parcelas}x de ${moeda(MM.parcela(exemplo.preco))}`;
    }
    const revisao = C.oficina.servicos[0];
    $("#exemplo-oficina").textContent = `${revisao.nome} por ${moedaCurta(revisao.preco)}`;
  }

  /* qual é a sua? ----------------------------------------------------- */
  const quiz = $("#quiz");
  const opcoes = (nome, lista, atual) =>
    lista.map(
      ([valor, texto]) => html`
    <label class="opcao"><input type="radio" name="${nome}" value="${valor}" data-foco="${nome}-${valor}" ${atual === valor && html`checked`}><span>${texto}</span></label>`
    );

  function pintarQuiz(faltou = []) {
    const tetos = [
      ...C.faixas.map((f) => [String(f), `Até ${moedaCurta(f)}`]),
      ["livre", "Sem limite"],
    ];
    const pergunta = (n, campo, titulo, lista) => html`
      <fieldset class="pergunta" ${faltou.includes(campo) && html`aria-describedby="falta-${campo}"`}>
        <legend><span class="numero" aria-hidden="true">${n}</span>${titulo}</legend>
        <div class="opcoes">${opcoes(campo, lista, E.quiz[campo])}</div>
        ${faltou.includes(campo) && html`<p class="erro" id="falta-${campo}">${icone("alerta")}Escolha uma opção.</p>`}
      </fieldset>`;
    MM.pintar(
      quiz,
      html`
      <div class="perguntas">
        ${pergunta(1, "objetivo", "Para que é a bike?", OBJETIVOS)}
        ${pergunta(2, "terreno", "Onde ela vai rodar?", CHAOS)}
        ${pergunta(3, "limite", "Quanto quer gastar?", tetos)}
      </div>
      <div class="quiz-pe">
        <button class="botao" type="submit" data-foco="descobrir">Descobrir minha bike</button>
        <p class="quiz-conta" aria-live="polite"></p>
      </div>`
    );
    contarQuiz();
  }

  /* a cada resposta, quantas bikes ainda servem */
  function contarQuiz() {
    const respondeu = E.quiz.objetivo || E.quiz.terreno || E.quiz.limite;
    const n = MM.combinam(E.quiz);
    MM.pintar(
      $(".quiz-conta", quiz),
      html`<span class="preco">${n}</span> ${
        !respondeu ? "bikes no salão" : n === 1 ? "bike serve até aqui" : "bikes servem até aqui"
      }`
    );
  }

  const FALAS = {
    trabalho: "para ir ao trabalho",
    passeio: "para passear",
    trilha: "para fazer trilha",
    treino: "para treinar",
    crianca: "para uma criança",
  };
  const ONDE = { asfalto: "no asfalto", terra: "na terra", misto: "no asfalto e na terra" };

  function pintarRespostas() {
    const area = $("#respostas");
    const { objetivo, terreno, limite, aberto } = E.quiz;
    area.hidden = !aberto;
    if (!aberto) return;
    const { total, servem, quase } = MM.escolher(E.quiz);
    const quantas =
      total > 3
        ? `Três das ${total} bikes`
        : ["Nenhuma bike", "Uma bike", "Duas bikes", "Três bikes"][total];
    const ate = limite === "livre" || total ? "" : ` até ${moedaCurta(Number(limite))}`;
    MM.pintar(
      area,
      html`
      <div class="respostas-topo">
        <h2 class="titulo titulo-m" id="t-respostas" tabindex="-1">${quantas} ${FALAS[objetivo]} ${ONDE[terreno]}${ate}</h2>
        <button class="botao-texto" type="button" data-acao="fechar-respostas">Fechar</button>
      </div>
      ${
        total > 0 &&
        html`<ul class="grade grade-rua">${MM.cartoes(
          servem.map((x) => x.bike),
          (b, i) => ({ nivel: "h3", motivo: servem[i].motivo })
        )}</ul>`
      }
      ${
        quase.length > 0 &&
        html`<div class="quase">
        <h3 class="titulo titulo-m">Quase</h3>
        <ul>${quase.map(
          ({ bike, falta }) => html`<li><a href="#bike-${bike.id}">${MM.palco(bike, { alt: "" })}
          <span><strong>${bike.nome}</strong><span class="numeros">${moedaCurta(bike.preco)}</span><em>${falta}</em></span></a></li>`
        )}</ul>
      </div>`
      }
      ${!total && !quase.length && html`<p class="respostas-nada">Chame no WhatsApp e diga o que procura: <a class="elo" data-zap="oi" href="#" target="_blank" rel="noopener">${C.loja.telefone}</a></p>`}`
    );
    MM.avisar("pintou", area);
  }

  quiz.addEventListener("change", (ev) => {
    E.quiz[ev.target.name] = ev.target.value;
    const erro = ev.target.closest(".pergunta").querySelector(".erro");
    if (erro) erro.remove();
    contarQuiz();
    if (E.quiz.aberto) pintarRespostas(); // já respondeu uma vez: atualiza na hora
  });
  quiz.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const faltou = ["objetivo", "terreno", "limite"].filter((k) => !E.quiz[k]);
    if (faltou.length) {
      pintarQuiz(faltou);
      const primeira = quiz.querySelector(`[name="${faltou[0]}"]`);
      primeira.focus({ preventScroll: true });
      primeira
        .closest(".pergunta")
        .scrollIntoView({ block: "nearest", behavior: MM.quieto() ? "auto" : "smooth" });
      return;
    }
    E.quiz.aberto = true;
    pintarRespostas();
    const titulo = $("#t-respostas");
    titulo.focus({ preventScroll: true });
    $("#respostas").scrollIntoView({ block: "start", behavior: MM.quieto() ? "auto" : "smooth" });
  });
  tela.addEventListener("click", (ev) => {
    if (!ev.target.closest("[data-acao='fechar-respostas']")) return;
    E.quiz.aberto = false;
    pintarRespostas();
    quiz.querySelector("[data-foco='descobrir']").focus();
  });

  /* oficina da casa: marca aqui, termina na tela da oficina ----------- */
  const oficina = $("#oficina-casa");
  function pintarOficina() {
    const marcados = E.oficina.servicos;
    const total = MM.soma(MM.servicos(marcados), "preco");
    MM.pintar(
      oficina,
      html`
      <ul class="servicos">${C.oficina.servicos.map(
        (s) => html`
        <li><label class="servico"><input type="checkbox" value="${s.id}" data-foco="casa-${s.id}" ${marcados.includes(s.id) && html`checked`}>
          <span>${s.nome}</span><span class="servico-preco numeros">${moeda(s.preco)}</span></label></li>`
      )}
      </ul>
      ${MM.repetidos(marcados).map(
        ({
          dono,
          extra,
        }) => html`<p class="dica">A ${dono.nome.toLowerCase()} já inclui o ${extra.nome.toLowerCase()}.
        <button class="botao-texto" type="button" data-acao="tirar-servico" data-id="${extra.id}">Tirar</button></p>`
      )}
      <div class="servicos-total">
        <p aria-live="polite">${total ? html`<span class="preco">${moeda(total)}</span><small>${MM.plural(marcados.length, "serviço", "serviços")}, ${MM.duracao(MM.soma(MM.servicos(marcados), "minutos"))} de trabalho</small>` : html`<small>Não sabe o serviço? <a class="elo" href="#oficina-onde-doi">Mostre onde dói</a></small>`}</p>
        <a class="botao" href="#oficina">Agendar serviço</a>
      </div>`
    );
  }
  oficina.addEventListener("change", (ev) => {
    const id = ev.target.value;
    MM.oficina.marcar(id, ev.target.checked);
  });
  MM.quando("servicos", pintarOficina);

  MM.telas.inicio = {
    titulo: () => "",
    montar() {
      abertura();
      modelos();
      destaques();
      faixa();
      pintarQuiz();
      pintarOficina();
      pintarRespostas();
      MM.$$("[data-ambiente]", tela).forEach((f) =>
        MM.pintar(
          f,
          MM.fotoAmbiente(f.dataset.ambiente, { tamanhos: "(max-width: 599px) 100vw, 45vw" })
        )
      );
      $(".porta", tela).hidden = false;
    },
    mostrar(rota) {
      MM.abertura.entrar();
      if (rota.ancora === "visita") return { ancora: "#t-visita", bloco: "#visita" };
      if (rota.ancora === "quiz") return { ancora: "#t-quiz", bloco: ".paineis" };
      return null;
    },
  };
})(window.MM);
