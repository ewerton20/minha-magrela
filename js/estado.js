/* Minha Magrela
   estado.js: o que a pessoa escolheu até agora.
   Sacola, comparação e altura ficam no navegador e valem para todas as abas abertas.
   O resto vive enquanto a página está aberta. */
(function (MM) {
  "use strict";
  const C = MM.config;

  const E = (MM.estado = {
    sacola: [], // [{ id, tamanho, qtd }]
    comparar: [], // até 3 ids
    altura: 0, // cm. 0 = a pessoa ainda não disse
    alturaCrianca: 0, // cm
    filtros: { tipo: "", aro: "", uso: "", preco: "", busca: "", ordem: "" },
    quiz: { objetivo: "", terreno: "", limite: "", aberto: false },
    oficina: {
      servicos: [],
      dia: "",
      hora: "",
      bike: "",
      nome: "",
      parte: "",
      sintomas: [], // "Onde dói?"
      sugeridos: [],
      recusados: [], // serviços que vieram de um sintoma, e os que a pessoa desmarcou
    },
    linkAberto: "", // último #comparar-... que já entrou
    linkSacola: "", // último #sacola-... atendido: fica guardado, para recarregar não repetir o pedido
    espaco: { ...MM.config.espacos[0] }, // "Cabe aí?": o último espaço, para testar outras bikes nele
    espacosMeus: {}, // e a medida que a pessoa deu para cada um
    pedido: { pagamento: "pix", parcelas: MM.config.pagamento.parcelas, nome: "" },
  });

  /* o que fica guardado, e o recado que cada um dispara quando muda em outra aba */
  const FICA = {
    sacola: "sacola",
    comparar: "comparar",
    altura: "altura",
    alturaCrianca: "altura",
  };
  const lista = (v) => (Array.isArray(v) ? v : []);
  const entre = (v, min, max) => (Number(v) ? Math.min(max, Math.max(min, Number(v))) : 0);
  const maximo = (id) => (MM.bike(id).usada ? 1 : 9); // usada é peça única

  /* Só aceita o que ainda faz sentido: bike que saiu do catálogo sai da sacola também. */
  function acertar() {
    E.sacola = lista(E.sacola)
      .filter((i) => i && MM.bike(i.id) && i.qtd > 0)
      .map((i) => ({
        id: i.id,
        tamanho: String(i.tamanho || ""),
        qtd: Math.min(maximo(i.id), Math.round(i.qtd)),
      }));
    E.comparar = lista(E.comparar)
      .filter((id) => MM.bike(id))
      .slice(0, 3);
    E.altura = entre(E.altura, 145, 205);
    E.alturaCrianca = entre(E.alturaCrianca, 85, 155);
    if (!MM.config.espacos.some((x) => x.id === E.espaco.id && E.espaco.l > 0 && E.espaco.a > 0))
      E.espaco = { ...MM.config.espacos[0] };
    ["servicos", "sugeridos", "recusados"].forEach((k) => {
      E.oficina[k] = lista(E.oficina[k]).filter((id) => MM.servicos([id]).length);
    });
    E.oficina.sintomas = lista(E.oficina.sintomas).filter((id) => MM.sintomas([id]).length);
  }

  MM.iniciarEstado = () => {
    Object.keys(FICA).forEach((k) => {
      E[k] = MM.lembrar(k, E[k]);
    });
    E.linkSacola = String(MM.lembrar("linkSacola", ""));
    acertar();
  };

  /* Antes de mudar, relê: outra aba pode ter mexido. Depois grava só o que mudou. */
  function mudar(chave, fn) {
    E[chave] = MM.lembrar(chave, E[chave]);
    acertar();
    const saida = fn();
    MM.guardar(chave, E[chave]);
    MM.avisar(FICA[chave]);
    return saida;
  }

  addEventListener("storage", (ev) => {
    const chave = MM.chaveGuardada(ev.key);
    if (!FICA[chave]) return;
    E[chave] = MM.lembrar(chave, Array.isArray(E[chave]) ? [] : 0);
    acertar();
    MM.avisar(FICA[chave], "outra-aba");
  });

  MM.informarAltura = (campo, cm) => {
    E[campo] = cm;
    MM.guardar(campo, cm);
    MM.avisar("altura");
  };

  /* tamanho que a loja já pode anotar: só quando a pessoa disse a altura */
  MM.tamanhoSalvo = (b) => {
    if (MM.tamanhoUnico(b) || b.tipo === "infantil" || !E.altura) return "";
    return MM.rotuloTamanho(MM.tamanhoIdeal(b.tipo, E.altura));
  };

  /* sacola --------------------------------------------------------- */
  MM.sacola = {
    itens: () => E.sacola.map((i) => ({ ...i, bike: MM.bike(i.id) })),
    quantidade: () => MM.soma(E.sacola, "qtd"),
    total: () => MM.sacola.itens().reduce((t, i) => t + i.bike.preco * i.qtd, 0),

    /* A mesma bike só ganha outra linha se o tamanho for outro.
       Linha sem tamanho recebe o tamanho quando ele chega, sem dobrar o pedido. */
    por(id, tamanho = MM.tamanhoSalvo(MM.bike(id))) {
      const feito = mudar("sacola", () => {
        const dela = E.sacola.filter((i) => i.id === id);
        const igual = dela.find((i) => i.tamanho === tamanho);
        const aberta = dela.find((i) => !i.tamanho);
        if (tamanho && aberta) {
          if (igual) {
            igual.qtd = Math.min(9, igual.qtd + aberta.qtd);
            E.sacola.splice(E.sacola.indexOf(aberta), 1);
          } else aberta.tamanho = tamanho;
          return "tamanho";
        }
        const linha = igual || (!tamanho && dela[0]);
        if (!linha) {
          E.sacola.push({ id, tamanho, qtd: 1 });
          return "nova";
        }
        if (linha.qtd >= maximo(id)) return "limite";
        linha.qtd += 1;
        return "mais";
      });
      const total = E.sacola.filter((i) => i.id === id).reduce((t, i) => t + i.qtd, 0);
      MM.avisar("entrou-na-sacola", { bike: MM.bike(id), tamanho, feito, total });
    },

    mudar(id, tamanho, qtd) {
      mudar("sacola", () => {
        const p = E.sacola.findIndex((i) => i.id === id && i.tamanho === tamanho);
        if (p < 0) return;
        if (qtd < 1) E.sacola.splice(p, 1);
        else E.sacola[p].qtd = Math.min(maximo(id), qtd);
      });
    },
    esvaziar() {
      mudar("sacola", () => {
        E.sacola = [];
      });
    },
    trocar(itens) {
      mudar("sacola", () => {
        E.sacola = itens.map((i) => ({ ...i }));
      });
    },
    juntar(itens) {
      mudar("sacola", () =>
        itens.forEach((novo) => {
          const igual = E.sacola.find(
            (i) => i.id === novo.id && (i.tamanho === novo.tamanho || MM.bike(i.id).usada)
          );
          if (igual) igual.qtd = Math.min(maximo(novo.id), igual.qtd + novo.qtd);
          else E.sacola.push({ ...novo });
        })
      );
    },

    /* link da sacola: "#sacola-urb-02-t19-x2-inf-06". Leva bike, quadro e quantidade; o preço é sempre o do catálogo. */
    codigo: () =>
      "#sacola" +
      E.sacola
        .map(
          (i) =>
            `-${i.id}${i.tamanho ? "-t" + parseInt(i.tamanho, 10) : ""}${i.qtd > 1 ? "-x" + i.qtd : ""}`
        )
        .join(""),
    doLink: (lidos) =>
      lidos.map(({ id, quadro, qtd }) => {
        const b = MM.bike(id),
          linha =
            !MM.tamanhoUnico(b) &&
            b.tipo !== "infantil" &&
            C.tamanhos[b.tipo].find((t) => t.quadro === quadro);
        return {
          id,
          tamanho: linha ? MM.rotuloTamanho(linha) : "",
          qtd: Math.min(maximo(id), qtd),
        };
      }),
    linkUsado: () => E.linkSacola === location.hash,
    usarLink() {
      E.linkSacola = location.hash;
      MM.guardar("linkSacola", E.linkSacola);
    },
    igual: (itens) => JSON.stringify(itens) === JSON.stringify(E.sacola),
    maximo,
  };

  /* comparação ----------------------------------------------------- */
  MM.comparacao = {
    tem: (id) => E.comparar.includes(id),
    alternar(id) {
      const coube = mudar("comparar", () => {
        if (E.comparar.includes(id)) E.comparar = E.comparar.filter((x) => x !== id);
        else if (E.comparar.length < 3) E.comparar.push(id);
        else return false;
        return true;
      });
      if (!coube)
        MM.avisar("recado", "Cabem três bikes na comparação. Tire uma para colocar esta.");
    },
    limpar() {
      mudar("comparar", () => {
        E.comparar = [];
      });
    },
    trocar(ids) {
      mudar("comparar", () => {
        E.comparar = ids;
      });
    },
  };

  /* oficina --------------------------------------------------------
     Serviço marcado à mão fica. O que veio de um sintoma entra e sai com ele, e some quando outro já inclui. */
  function sugerir() {
    const f = E.oficina;
    const aMao = f.servicos.filter((id) => !f.sugeridos.includes(id));
    const pedem = [...new Set(MM.sintomas(f.sintomas).map((s) => s.servico))].filter(
      (id) => id && !f.recusados.includes(id)
    );
    const incluidos = MM.servicos([...aMao, ...pedem]).flatMap((s) => s.jaInclui || []);
    f.sugeridos = pedem.filter((id) => !aMao.includes(id) && !incluidos.includes(id));
    f.servicos = [...aMao, ...f.sugeridos];
    MM.avisar("servicos");
  }
  const sem = (l, id) => l.filter((x) => x !== id);
  MM.oficina = {
    marcar(id, sim) {
      const f = E.oficina;
      ["servicos", "sugeridos", "recusados"].forEach((k) => {
        f[k] = sem(f[k], id);
      });
      if (sim) f.servicos.push(id);
      else if (MM.sintomas(f.sintomas).some((s) => s.servico === id)) f.recusados.push(id);
      sugerir();
    },
    sintoma(id, sim) {
      const f = E.oficina;
      f.sintomas = sem(f.sintomas, id);
      if (sim) {
        f.sintomas.push(id);
        f.recusados = sem(f.recusados, MM.sintomas([id])[0].servico);
      }
      sugerir();
    },
  };
})(window.MM);
