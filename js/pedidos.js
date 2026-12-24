/* Minha Magrela
   pedidos.js: o que chegou pelo site, visto do lado da loja.
   Fica só neste navegador. Cada toque no WhatsApp grava um pedido, e outra aba aberta recebe na hora. */
(function (MM) {
  "use strict";
  const C = MM.config;

  MM.PASSOS = [
    { id: "novo", nome: "Novo", vazio: "Nenhum pedido novo.", acao: "Confirmar" },
    {
      id: "confirmado",
      nome: "Confirmado",
      vazio: "Nada esperando a vez.",
      acao: "Levar para a bancada",
    },
    { id: "bancada", nome: "Na bancada", vazio: "Bancada livre.", acao: "Marcar como pronta" },
    { id: "pronto", nome: "Pronta", vazio: "Nenhuma esperando o dono.", acao: "Entregar" },
  ];
  const ORDEM = [...MM.PASSOS.map((p) => p.id), "entregue"];

  let pedidos = []; // cópia em memória, para quando o navegador não deixa guardar
  let buscas = []; // [{ texto, vezes }]

  /* o que vem do navegador pode ter sido mexido: só passa pedido com cara de pedido */
  const valido = (p) =>
    p &&
    typeof p.id === "string" &&
    [...ORDEM, "recusado"].includes(p.estado) &&
    Array.isArray(p.itens) &&
    p.itens.length > 0 &&
    Number.isFinite(p.total);
  function reler() {
    const v = MM.lembrar("pedidos", pedidos),
      b = MM.lembrar("buscas", buscas);
    pedidos = (Array.isArray(v) ? v : []).filter(valido);
    buscas = (Array.isArray(b) ? b : []).filter(
      (x) => x && typeof x.texto === "string" && x.vezes > 0
    );
  }
  function gravar(oQue) {
    if (oQue === "buscas") MM.guardar("buscas", buscas);
    else MM.guardar("pedidos", pedidos);
    MM.avisar("pedidos");
  }
  addEventListener("storage", (ev) => {
    if (!["pedidos", "buscas"].includes(MM.chaveGuardada(ev.key))) return;
    const antes = new Set(pedidos.map((p) => p.id));
    if (!ev.newValue) {
      pedidos = MM.chaveGuardada(ev.key) === "pedidos" ? [] : pedidos;
      buscas = MM.chaveGuardada(ev.key) === "buscas" ? [] : buscas;
    }
    reler();
    MM.avisar(
      "pedidos",
      pedidos.filter((p) => !antes.has(p.id)).map((p) => p.id)
    );
  });

  const novoId = () =>
    "p" + MM.relogio().getTime().toString(36) + Math.floor(Math.random() * 1296).toString(36);

  MM.pedidos = {
    todos() {
      reler();
      return pedidos;
    },
    /* trabalho de oficina que ainda ocupa a bancada. Exemplo não conta para o cliente. */
    naFila: (comExemplos = false) =>
      MM.pedidos
        .emAberto()
        .filter(
          (p) => p.tipo === "oficina" && p.estado !== "pronto" && (comExemplos || !p.exemplo)
        ),
    emAberto: () => MM.pedidos.todos().filter((p) => !["entregue", "recusado"].includes(p.estado)),

    registrar(dados) {
      reler();
      const pedido = { ...dados, id: novoId(), criado: MM.relogio().getTime(), estado: "novo" };
      pedidos = [...pedidos, pedido].slice(-60);
      gravar();
      return pedido.id;
    },
    andar(id, quanto = 1) {
      reler();
      const p = pedidos.find((x) => x.id === id);
      if (!p) return null;
      p.estado = ORDEM[Math.min(ORDEM.length - 1, Math.max(0, ORDEM.indexOf(p.estado) + quanto))];
      gravar();
      return p;
    },
    /* preço do que só dava para saber olhando a bike. Não redesenha: a pessoa ainda está digitando. */
    combinar(id, valor) {
      reler();
      const p = pedidos.find((x) => x.id === id);
      Object.assign(MM.itemAoVivo(p), { aoVivo: true, preco: valor });
      p.total = MM.soma(p.itens, "preco");
      MM.guardar("pedidos", pedidos);
      return p;
    },
    /* recusar, ou desfazer: põe em qualquer etapa e devolve a de antes */
    por(id, estado) {
      reler();
      const p = pedidos.find((x) => x.id === id),
        antes = p && p.estado;
      if (p) {
        p.estado = estado;
        gravar();
      }
      return antes;
    },
    limpar(quais) {
      reler();
      if (quais === "exemplos") {
        pedidos = pedidos.filter((p) => !p.exemplo);
        MM.guardar("sem-exemplos", true);
      }
      if (quais === "entregues")
        pedidos = pedidos.filter((p) => !["entregue", "recusado"].includes(p.estado));
      if (quais === "tudo") {
        pedidos = [];
        MM.guardar("sem-exemplos", true);
      }
      gravar();
    },
    trazerExemplos() {
      MM.guardar("sem-exemplos", false);
      MM.pedidos.comExemplos();
    },
  };

  /* exemplos -------------------------------------------------------------
     Quatro pedidos inventados, com etiqueta, para o balcão não abrir vazio.
     São refeitos a cada dia, para as datas nunca ficarem velhas. */
  MM.pedidos.comExemplos = () => {
    reler();
    const hoje = MM.chaveDia(MM.agora().dia);
    const velhos = pedidos.filter((p) => p.exemplo);
    if (
      MM.lembrar("sem-exemplos", false) ||
      (velhos.length && velhos.every((p) => p.exemplo === hoje))
    )
      return;
    const abertos = MM.agenda().filter((d) => d.horas.length);
    const [um, dois, tres] = [0, 1, 2].map((i) => abertos[i] || abertos[0]);
    const ontem = MM.ultimoDiaAberto();
    const crianca = MM.bikes.find((b) => b.tipo === "infantil" && !b.usada) || MM.bikes[0];
    const oficina = (nome, ids, dia, hora, obs, estado, minutosAtras) => {
      const s = MM.servicos(ids);
      return {
        tipo: "oficina",
        nome,
        obs,
        estado,
        minutosAtras,
        dia: dia.chave,
        hora,
        minutos: MM.soma(s, "minutos"),
        itens: s.map((x) => ({ texto: x.nome, preco: x.preco })),
        total: MM.soma(s, "preco"),
      };
    };
    const lista = !um
      ? []
      : [
          oficina(
            "Rafa",
            ["pneus", "limpeza"],
            dois,
            9,
            "Caloi aro 26, pneu de trás careca",
            "novo",
            12
          ),
          oficina(
            "Bia",
            ["revisao"],
            tres,
            14,
            "Bike da faculdade, dois anos sem revisão",
            "confirmado",
            95
          ),
          {
            tipo: "bike",
            nome: "Davi",
            estado: "bancada",
            minutosAtras: 210,
            pagamento: "Pix",
            itens: [{ texto: MM.nomeComAro(crianca), preco: crianca.preco, qtd: 1 }],
            total: MM.pix(crianca.preco),
          },
          {
            ...oficina(
              "Lu",
              ["freio"],
              { chave: MM.chaveDia(ontem) },
              9,
              "Freio da frente sem força",
              "pronto",
              0
            ),
            minutosAtras: Math.round((MM.agora().dia - ontem) / 60000) + MM.agora().minutos - 540,
          }, // às 9h do último dia aberto
        ];
    const agora = MM.relogio().getTime();
    pedidos = [
      ...pedidos.filter((p) => !p.exemplo),
      ...lista.map(({ minutosAtras, ...p }, i) => ({
        ...p,
        id: `exemplo-${i}`,
        exemplo: hoje,
        criado: agora - minutosAtras * 60000,
      })),
    ];
    gravar();
  };

  /* bancada: minutos marcados por dia. O cliente só sente os pedidos de verdade. */
  MM.ocupacao = (chave, comExemplos = false) =>
    MM.soma(
      MM.pedidos.naFila(comExemplos).filter((p) => p.dia === chave),
      "minutos"
    );

  MM.itemAoVivo = (p) => p.itens.find((i) => i.aoVivo || i.preco == null);

  /* mensagem pronta para o cliente em cada etapa --------------------------- */
  MM.avisoDoPedido = (p) => {
    const oi = `Oi${p.nome ? `, ${p.nome}` : ""}! Aqui é da ${C.loja.nome}.`;
    const bikes = MM.lista(p.itens.map((i) => i.texto));
    const { dia, minutos } = MM.agora();
    if (p.tipo === "oficina") {
      const aoVivo = p.itens.some((i) => i.preco == null); // tem parte que a loja precisa ver antes de dar preço
      const valor = !p.total
        ? "A gente olha a bike na hora e passa o preço antes de mexer."
        : `Fica em ${MM.moeda(p.total)}: ${MM.lista(p.itens.filter((i) => i.preco != null).map((i) => i.texto.toLowerCase()))}.${aoVivo ? " O resto a gente olha na hora e passa o preço antes de mexer." : ""}`;
      const livres = MM.agenda(p.minutos).filter((d) => d.horas.length && d.chave !== p.dia);
      const outro = livres.find((d) => d.chave > p.dia) || livres[0]; // depois do dia que a pessoa pediu
      const visto = MM.itemAoVivo(p),
        partes = visto && (visto.partes || visto.texto.replace("Ver ao vivo: ", ""));
      const pronta = !aoVivo && MM.previsao(MM.chaveDia(dia), minutos / 60, p.minutos, []); // já está na bancada: não espera ninguém
      return {
        novo: `${oi} Recebemos o seu pedido e já respondemos com o horário.`,
        confirmado: `${oi} Confirmado: pode trazer a bike ${MM.textoDia(MM.diaDaChave(p.dia))}, às ${MM.hora(Number(p.hora))}. ${valor}`,
        bancada: aoVivo
          ? `${oi} Sua bike já está na bancada. Estamos olhando: ${partes}. Já passamos o preço.`
          : visto
            ? `${oi} Olhamos a sua bike. ${MM.maiuscula(partes)}: ${MM.moeda(visto.preco)}. O total fica em ${MM.moeda(p.total)}. Podemos fazer?`
            : `${oi} Sua bike já está na bancada.${pronta ? ` A previsão é ${MM.chaveDia(pronta.data) === MM.chaveDia(dia) ? "hoje" : MM.textoDia(pronta.data)}, até as ${MM.hora(pronta.hora)}.` : ""}`,
        recusado: `${oi} Não temos vaga ${MM.textoDia(MM.diaDaChave(p.dia))}.${outro ? ` Pode ser ${MM.textoDia(outro.data)}, às ${MM.hora(outro.horas[0])}?` : " Quando abrir uma vaga, a gente avisa."}`,
        pronto: `${oi} Sua bike está pronta!${aoVivo ? "" : ` O total é ${MM.moeda(p.total)}.`} ${fraseDeRetirada()}`,
      }[p.estado];
    }
    const varias = p.itens.length > 1 || p.itens[0].qtd > 1;
    return {
      novo: `${oi} Recebemos o seu pedido e já respondemos.`,
      confirmado: `${oi} ${varias ? "Temos as bikes" : "Temos a bike"} que você pediu: ${bikes}. Vamos montar.`,
      bancada: `${oi} ${bikes}: estamos montando e regulando.`,
      recusado: `${oi} Não temos mais ${bikes} no salão. Quer que a gente indique outra parecida?`,
      pronto: `${oi} ${varias ? "Suas bikes estão montadas" : "Sua bike está montada"}: ${bikes}. O total é ${MM.moeda(p.total)}. ${fraseDeRetirada()}`,
    }[p.estado];
  };
  const fraseDeRetirada = () => {
    const s = MM.situacao();
    return s.aberta ? `Pode buscar hoje, a loja ${s.porta}.` : `A loja ${s.porta}.`;
  };

  /* procuraram e não acharam ------------------------------------------------ */
  let ultima = { texto: "", quando: 0 };
  MM.buscasPerdidas = {
    todas() {
      reler();
      return [...buscas].sort((a, b) => b.vezes - a.vezes);
    },
    anotar(texto) {
      const t = texto.trim().toLowerCase().slice(0, 40),
        agora = MM.relogio().getTime();
      if (t.length < 3 || t === ultima.texto) return;
      reler();
      // "mona" seguido de "monark" é a mesma busca sendo digitada
      if (ultima.texto && t.startsWith(ultima.texto) && agora - ultima.quando < 15000) {
        const p = buscas.find((b) => b.texto === ultima.texto);
        if (p && --p.vezes < 1) buscas.splice(buscas.indexOf(p), 1);
      }
      const igual = buscas.find((b) => b.texto === t);
      if (igual) igual.vezes += 1;
      else buscas = [...buscas, { texto: t, vezes: 1 }].slice(-30);
      ultima = { texto: t, quando: agora };
      gravar("buscas");
    },
    limpar() {
      buscas = [];
      ultima = { texto: "", quando: 0 };
      gravar("buscas");
    },
  };
})(window.MM);
