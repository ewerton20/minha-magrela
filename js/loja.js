/* Minha Magrela
   loja.js: a página da loja e a de créditos das fotos. */
(function (MM) {
  "use strict";
  const { $, html, icone, config: C } = MM;

  /* sobre a loja ------------------------------------------------------ */
  function pintarLoja() {
    const tela = $("#tela-loja");
    const hoje = MM.agora().dia.getDay();
    const nomes = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
    const revisao = C.oficina.servicos[0];
    MM.pintar(
      tela,
      html`
      <div class="loja-capa">
        ${MM.fotoAmbiente("loja", { logo: true })}
        <div class="miolo"><h1 class="titulo titulo-tela">Sobre<br>a loja</h1></div>
      </div>

      <div class="miolo loja-abre">
        <p class="loja-frase">Vender, montar e consertar no mesmo salão. Quem mexe na sua bike é quem atende você no balcão.</p>
        <div>
          <p>São ${MM.plural(MM.bikes.length, "bike", "bikes")} no catálogo, do ${MM.tipo("infantil").nome.toLowerCase()} à ${MM.tipo("eletrica").nome.toLowerCase()}. As mais simples dividem o espaço com as de carbono, e todas têm o preço à vista.</p>
          <p>O site não cobra nada. Ele monta o seu pedido, com tamanho e total, e manda para o WhatsApp da loja. A conversa continua com gente.</p>
        </div>
      </div>

      <section class="miolo loja-como" aria-labelledby="t-como">
        <h2 class="titulo titulo-g titulo-secao" id="t-como">Como comprar</h2>
        <ol>
          <li><h3 class="titulo titulo-m">Escolha</h3><p>Filtre por aro, uso e preço. Se estiver em dúvida, compare três lado a lado.</p><a class="elo" href="#bikes">Ver bikes</a></li>
          <li><h3 class="titulo titulo-m">Mande</h3><p>A sacola vira uma mensagem com bike, tamanho e total. A loja responde se está tudo certo.</p><a class="elo" href="#sacola">Abrir a sacola</a></li>
          <li><h3 class="titulo titulo-m">Busque</h3><p>A bike espera por você montada e regulada. A altura do selim a gente acerta com você em cima dela.</p><a class="elo" data-loja-mapa href="#" target="_blank" rel="noopener">Ver no mapa</a></li>
        </ol>
      </section>

      <div class="miolo loja-par">
        <figure>${MM.fotoAmbiente("oficina2", { tamanhos: "(max-width: 899px) 100vw, 55vw" })}</figure>
        <div>
          <h2 class="titulo titulo-g">A oficina fica no fundo do salão</h2>
          <p>Aceita bike de qualquer marca, comprada aqui ou não. A ${revisao.nome.toLowerCase()} sai por ${MM.moedaCurta(revisao.preco)} e leva ${MM.duracao(revisao.minutos)} de trabalho.</p>
          <p class="acoes"><a class="botao" href="#oficina-revisao">Agendar revisão</a></p>
        </div>
      </div>

      <section class="miolo loja-visita" aria-labelledby="t-horario">
        <div>
          <h2 class="titulo titulo-g" id="t-horario">Horário e endereço</h2>
          <p class="loja-agora" data-situacao="longa"></p>
          <ul class="contato">
            <li>${icone("pino")}<span>${C.loja.endereco}<br>${C.loja.cidade}</span></li>
            <li><svg class="ic ic-cheio" aria-hidden="true"><use href="#ic-zap"/></svg><a class="elo numeros" data-zap="oi" href="#" target="_blank" rel="noopener">${C.loja.telefone}</a></li>
          </ul>
        </div>
        <table class="horario"><caption class="oculto">Horário da loja por dia da semana</caption>
          ${[1, 2, 3, 4, 5, 6, 0].map((d) => {
            const h = C.horario.semana[d];
            return html`<tr class="${d === hoje ? "hoje" : ""}"><th scope="row">${nomes[d]}${d === hoje && html` <small>hoje</small>`}</th><td class="numeros">${h ? `${MM.hora(h[0])} às ${MM.hora(h[1])}` : "Fechada"}</td></tr>`;
          })}
        </table>
      </section>

      <div class="loja-rua">
        <a href="#bikes-urbana">${MM.fotoAmbiente("rua", { tamanhos: "(max-width: 799px) 100vw, 50vw" })}<span class="titulo">Bikes para a cidade</span></a>
        <a href="#bikes-mtb">${MM.fotoAmbiente("trilha", { tamanhos: "(max-width: 799px) 100vw, 50vw" })}<span class="titulo">Bikes para a trilha</span></a>
      </div>`
    );
    MM.avisar("pintou", tela);
  }

  /* créditos ------------------------------------------------------------ */
  function pintarCreditos() {
    const ambiente = Object.values(window.AMBIENTE || {});
    MM.pintar(
      $("#tela-creditos"),
      html`
      <div class="miolo tela-topo">
        <h1 class="titulo titulo-tela">Créditos das fotos</h1>
        <p class="tela-frase">São fotos de verdade, nenhuma gerada por inteligência artificial. Quase todas vêm de fotógrafos que liberaram o uso, e cada uma está aqui com autor, licença e link. As de divulgação são das marcas e foram enviadas pelo dono do projeto. </p>
        <p class="leve">Todas as fotos de bike foram alteradas: o fundo saiu, a cor foi ajustada e, em quase todas, a perspectiva foi corrigida. Onde está escrito “retoque”, uma parte tampada ou apagada, como raio, cabo ou pé do pneu, foi refeita a partir da própria foto. As versões alteradas das fotos CC BY-SA seguem a mesma licença.</p>
        <p class="leve">Este site é um projeto conceito: a loja e os preços são ilustrativos. As marcas das bikes pertencem aos seus donos e não têm relação com este projeto.</p>
      </div>
      <section class="miolo creditos" aria-labelledby="t-cred-bikes">
        <h2 class="titulo titulo-m" id="t-cred-bikes">Bikes</h2>
        <ul>${MM.bikes.map((b) => html`<li><a href="#bike-${b.id}" tabindex="-1" aria-hidden="true">${MM.palco(b, { alt: "" })}</a><p><strong><a href="#bike-${b.id}">${b.nome}</a></strong><small>${MM.creditoBike(b, true)}${window.HERO && window.HERO.foto.fonte === b.foto.fonte && " É também a bike da abertura, com as rodas separadas do quadro."}</small></p></li>`)}</ul>
      </section>
      ${
        ambiente.length > 0 &&
        html`<section class="miolo creditos creditos-ambiente" aria-labelledby="t-cred-loja">
        <h2 class="titulo titulo-m" id="t-cred-loja">Loja, oficina e rua</h2>
        <ul>${ambiente.map((a) => html`<li><img src="${a.img}" width="${a.w}" height="${a.h}" alt="" loading="lazy" decoding="async"><p><strong>${a.alt}</strong><small>${MM.credito(a.foto, "Alterada: foto cortada.")}</small></p></li>`)}</ul>
      </section>`
      }
      <section class="miolo creditos-fonte"><h2 class="titulo titulo-m">Letra</h2>
        <p>Archivo, de Omnibus-Type, com licença <a class="elo" href="https://openfontlicense.org" target="_blank" rel="noopener license">SIL Open Font 1.1</a>.</p></section>`
    );
  }

  MM.telas.loja = { titulo: () => "Sobre a loja", mostrar: pintarLoja };
  MM.telas.creditos = { titulo: () => "Créditos das fotos", mostrar: pintarCreditos };
})(window.MM);
