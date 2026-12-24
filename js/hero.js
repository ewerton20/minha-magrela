// Bike da abertura em camadas: quadro parado e duas rodas que giram atras dele.
// x, y e r em px do palco w x h. Cada roda e uma imagem quadrada de lado 2r, centrada em x, y.
window.HERO = {
  w: 1722,
  h: 1009,
  chao: 975.9,
  quadro: "img/hero/quadro.webp",
  rodas: [
    {
      img: "img/hero/roda-tras.webp",
      x: 340.6,
      y: 657.0,
      r: 329.0,
    },
    {
      img: "img/hero/roda-frente.webp",
      x: 1376.7,
      y: 649.6,
      r: 331.2,
    },
  ],
  foto: {
    titulo: "Orbea Occam 2020",
    autor: "Glory Cycles",
    licenca: "CC BY 2.0",
    licencaUrl: "https://creativecommons.org/licenses/by/2.0/",
    fonte: "https://commons.wikimedia.org/wiki/File:Orbea_Occam_2020.jpg",
  },
};
