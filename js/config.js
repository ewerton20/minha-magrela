/* Minha Magrela
   config.js: tudo que o dono da loja muda sem precisar entender o resto do código. */
window.CONFIG = {
  // true = demonstração: o site avisa que as mensagens chegam em quem o fez. Numa loja de verdade, use false.
  conceito: true,

  // endereço público do site, usado no link de "Vista a sua loja". Vazio = o endereço aberto agora.
  site: "https://ewerton20.github.io/minha-magrela/",

  loja: {
    nome: "Minha Magrela",
    placa: ["Minha", "Magrela"], // as duas linhas da placa e do título
    cidade: "Maringá-PR",
    endereco: "Av. Exemplo, 123",
    mapa: "https://www.google.com/maps/search/?api=1&query=Maring%C3%A1%2C%20PR",
    whatsapp: "5544999523969", // só números: país + DDD + telefone
    telefone: "(44) 99952-3969", // como aparece na tela
    instagram: "", // só o nome, sem @. Vazio = não aparece no rodapé
  },

  horario: {
    fuso: "America/Sao_Paulo",
    // de domingo a sábado: [abre, fecha] em horas, ou null quando não abre
    semana: [null, [8, 18], [8, 18], [8, 18], [8, 18], [8, 18], [8, 18]],
    // mês-dia. A Sexta-feira Santa muda todo ano e o site calcula sozinho.
    feriados: [
      "01-01",
      "04-21",
      "05-01",
      "05-10",
      "09-07",
      "10-12",
      "11-02",
      "11-15",
      "11-20",
      "12-25",
    ],
  },

  pagamento: {
    descontoPix: 5, // em %
    parcelas: 12, // máximo no cartão
    jurosMes: 0, // em % ao mês. 0 = sem juros
  },

  oficina: {
    deixarAte: 17, // última hora do dia para deixar a bike
    diasNaAgenda: 14, // quantos dias a agenda mostra
    capacidade: 480, // minutos de bancada por dia. Encheu, o dia sai da agenda do cliente
    servicos: [
      {
        id: "revisao",
        nome: "Revisão completa",
        preco: 80,
        minutos: 240,
        jaInclui: ["cambio"],
        detalhe: "Freios, câmbio, rodas e rolamentos conferidos, regulados e lubrificados.",
      },
      {
        id: "pneus",
        nome: "Troca de pneus",
        preco: 40,
        minutos: 40,
        detalhe: "Mão de obra dos dois pneus. Pneu e câmara são à parte.",
      },
      {
        id: "cambio",
        nome: "Ajuste de câmbio",
        preco: 50,
        minutos: 40,
        detalhe: "Regulagem da frente e de trás, com a bike no cavalete.",
      },
      {
        id: "freio",
        nome: "Freio hidráulico",
        preco: 70,
        minutos: 90,
        detalhe: "Sangria e óleo novo, na frente e atrás.",
      },
      {
        id: "limpeza",
        nome: "Limpeza geral",
        preco: 60,
        minutos: 90,
        detalhe: "Lavagem, desengraxe da corrente e lubrificação.",
      },
    ],

    // "Onde dói?": a pessoa toca na parte da bike e diz o que acontece.
    // servico = id da lista acima, ou null quando precisa ver ao vivo (o site não inventa preço). aviso = frase própria, se quiser.
    // ponto = lugar na foto: [0, 0] é o cubo da roda de trás, [1, 0] o da frente e o segundo número é a altura.
    minutosAoVivo: 30, // tempo reservado na bancada para olhar o que não tem serviço na lista
    fotoDoDiagnostico: "mtb-01",
    sintomas: [
      {
        parte: "Pneu e roda",
        ponto: [-0.21, 0.21],
        itens: [
          {
            id: "furou",
            texto: "Furou ou murcha sozinho",
            servico: null,
            aviso: "Costuma ser a câmara, não o pneu. A loja acha o furo e passa o preço.",
          },
          { id: "careca", texto: "Careca ou rachado", servico: "pneus" },
          { id: "balanca", texto: "A roda balança ou raspa", servico: "revisao" },
          { id: "raio", texto: "Raio quebrado", servico: null },
        ],
      },
      {
        parte: "Câmbio",
        ponto: [0, -0.13],
        itens: [
          { id: "pula-marcha", texto: "Pula marcha sozinho", servico: "cambio" },
          { id: "nao-troca", texto: "Não troca ou demora", servico: "cambio" },
          { id: "cambio-torto", texto: "Entortou numa pancada", servico: null },
        ],
      },
      {
        parte: "Corrente e pedal",
        ponto: [0.39, -0.05],
        itens: [
          { id: "corrente-suja", texto: "Corrente preta e barulhenta", servico: "limpeza" },
          { id: "corrente-cai", texto: "A corrente cai", servico: "cambio" },
          { id: "pedal-estala", texto: "Estala quando pedalo", servico: null },
        ],
      },
      {
        parte: "Freio",
        ponto: [1, 0],
        itens: [
          { id: "freio-afunda", texto: "A manete afunda (freio a óleo)", servico: "freio" },
          { id: "freio-fraco", texto: "Segura pouco (freio de cabo)", servico: "revisao" },
          { id: "freio-chia", texto: "Chia ou raspa", servico: "revisao" },
        ],
      },
      {
        parte: "Suspensão",
        ponto: [0.87, 0.26],
        itens: [
          { id: "suspensao-dura", texto: "Ficou dura, não amortece", servico: null },
          { id: "suspensao-oleo", texto: "Vaza óleo", servico: null },
        ],
      },
      {
        parte: "Guidão",
        ponto: [0.79, 0.53],
        itens: [
          { id: "guidao-folga", texto: "Tem folga ou range", servico: "revisao" },
          { id: "guidao-torto", texto: "Ficou torto numa queda", servico: null },
        ],
      },
      {
        parte: "Selim",
        ponto: [0.21, 0.54],
        itens: [
          { id: "selim-desce", texto: "Desce sozinho", servico: null },
          { id: "selim-range", texto: "Range quando sento", servico: null },
        ],
      },
      {
        parte: "Quadro",
        ponto: [0.55, 0.33],
        itens: [
          { id: "barro", texto: "Está com barro e graxa", servico: "limpeza" },
          { id: "parada", texto: "Ficou parada muito tempo", servico: "revisao" },
          { id: "trinca", texto: "Trincou ou amassou", servico: null },
        ],
      },
    ],
  },

  tipos: [
    {
      id: "mtb",
      nome: "MTB",
      titulo: "Bikes MTB",
      frase: "Pneu com cravo e suspensão, para terra, subida e buraco.",
    },
    {
      id: "urbana",
      nome: "Urbana",
      titulo: "Bikes urbanas",
      frase: "Para o trabalho, a feira e a volta no parque.",
    },
    {
      id: "speed",
      nome: "Speed",
      titulo: "Bikes speed",
      frase: "Pneu fino e guidão curvo, para rodar longe no asfalto.",
    },
    {
      id: "infantil",
      nome: "Infantil",
      titulo: "Bikes infantis",
      frase: "Escolha pelo aro. Na página de cada uma, a altura da criança diz qual serve.",
    },
    {
      id: "eletrica",
      nome: "Elétrica",
      titulo: "Bikes elétricas",
      frase: "Você pedala e o motor ajuda na subida.",
    },
  ],

  // bike que representa cada tipo na página inicial. Vazio = o site escolhe a primeira do tipo.
  capas: {
    mtb: "mtb-06",
    urbana: "urb-12",
    speed: "spd-04",
    infantil: "inf-10",
    eletrica: "ele-15",
  },

  // Destaques da semana: um id ("mtb-03") ou uma regra. Com regra, entra a bike de preço mais próximo.
  destaques: [
    { tipo: "mtb", aro: "29", preco: 1299 },
    { tipo: "urbana", preco: 899 },
    "spd-07",
    { tipo: "infantil", preco: 699 },
    { tipo: "eletrica", preco: 3499 },
    { aro: "26", preco: 749 },
  ],

  // cortes de preço usados no filtro e nas 3 perguntas
  faixas: [1000, 3000, 8000],

  // "Cabe aí?": medidas comuns em cm, que a pessoa troca pelas dela
  espacos: [
    {
      id: "elevador",
      nome: "Elevador",
      l: 140,
      a: 210,
      eixoL: ["Fundo", "no fundo"],
      eixoA: ["Altura", "na altura"],
    },
    {
      id: "porta-malas",
      nome: "Porta-malas",
      l: 160,
      a: 110,
      eixoL: ["Fundo, banco deitado", "no fundo"],
      eixoA: ["Largura", "na largura"],
    },
    {
      id: "parede",
      nome: "Parede",
      l: 170,
      a: 240,
      eixoL: ["Largura", "na largura"],
      eixoA: ["Altura", "na altura"],
    },
  ],

  // Tabela de partida, por altura em cm. Na loja a medida final é feita em cima da bike.
  tamanhos: {
    mtb: [
      { ate: 160, quadro: "15", letra: "P" },
      { ate: 170, quadro: "17", letra: "M" },
      { ate: 180, quadro: "19", letra: "G" },
      { ate: 999, quadro: "21", letra: "GG" },
    ],
    urbana: [
      { ate: 160, quadro: "15", letra: "P" },
      { ate: 170, quadro: "17", letra: "M" },
      { ate: 180, quadro: "19", letra: "G" },
      { ate: 999, quadro: "21", letra: "GG" },
    ],
    speed: [
      { ate: 160, quadro: "49", letra: "PP" },
      { ate: 168, quadro: "52", letra: "P" },
      { ate: 176, quadro: "54", letra: "M" },
      { ate: 184, quadro: "56", letra: "G" },
      { ate: 999, quadro: "58", letra: "GG" },
    ],
    eletrica: [
      { ate: 162, quadro: "15", letra: "P" },
      { ate: 173, quadro: "17", letra: "M" },
      { ate: 184, quadro: "19", letra: "G" },
      { ate: 999, quadro: "21", letra: "GG" },
    ],
    // criança: a altura decide o aro, não o quadro
    infantil: [
      { ate: 100, aro: "12", idade: "2 a 4 anos" },
      { ate: 115, aro: "16", idade: "4 a 6 anos" },
      { ate: 130, aro: "20", idade: "6 a 9 anos" },
      { ate: 999, aro: "24", idade: "9 a 12 anos" },
    ],
  },

  // quem fez o site
  autor: {
    whatsapp: "5544999523969",
    mensagem: "Oi! Vi o site da Minha Magrela e quero conversar sobre um site para a minha loja.",
  },
};
