# Minha Magrela

**No ar:** https://ewerton20.github.io/minha-magrela/

Site de uma loja de bicicletas de bairro: catálogo com filtro e busca, tamanho pela altura, comparação lado a lado, agenda da oficina e sacola. Os pedidos saem prontos no WhatsApp.

O que vale abrir:

- **Vista a sua loja** (`#sua-loja`): escreva outro nome, cidade, cor e horário e o site inteiro troca de placa. O link gerado já abre vestido. Ele nunca leva telefone nem endereço, e a página avisa o tempo todo que é uma prévia.
- **Balcão** (`#balcao`): o lado da loja. O pedido mandado cai ali, ao vivo se houver outra aba aberta, e anda de novo até pronto, ou é recusado com outro dia sugerido, sempre com a mensagem para o cliente já escrita. O que foi visto ao vivo ganha preço ali mesmo, antes de a bike ficar pronta. A agenda só oferece o dia em que o serviço cabe na bancada (`capacidade`, no `config.js`), e o prazo conta a fila. Fica só no navegador. Os pedidos com etiqueta "exemplo" não contam na agenda.
- **Cabe aí?** (na página de cada bike): mede a bike pela foto, usando a roda como régua, e mostra se ela entra no elevador, no porta-malas ou na parede.
- **Onde dói?** (`#oficina-onde-doi`): a pessoa toca na parte da bike, diz o que acontece, e o site marca o serviço com preço e prazo. O que precisa ser visto ao vivo fica "a combinar". O sintoma vai escrito no pedido.
- **Orçamento por link** (`#comparar-mtb-04-urb-01`, `#sacola-urb-02-t19-x2`): a comparação ou a sacola abre pronta no celular de outra pessoa. O link leva bike, quadro e quantidade; o preço é sempre o do catálogo, e o site avisa quando uma bike saiu.

É um projeto conceito. A loja e os preços são ilustrativos.

HTML, CSS e JavaScript puros. Não tem instalação nem build: abra o `index.html` com dois cliques e funciona. O `package.json` serve só para arrumar e conferir o código: `npm install`, depois `npm run format` e `npm run lint`.

## Trocar os dados da loja

Tudo fica em [`js/config.js`](js/config.js): WhatsApp, endereço, dias e horas, feriados, desconto do Pix, parcelas, juros, serviços da oficina com preço e tempo, tabela de tamanhos, sintomas do "Onde dói?", espaços do "Cabe aí?" e destaques da semana.

Numa loja de verdade, mude `conceito` para `false`: some o aviso de que a mensagem chega em quem fez o site. Em `site`, ponha o endereço público, para o link de "Vista a sua loja" sair certo.

```js
whatsapp: "5544999523969",   // país + DDD + número, só dígitos
```

## Cadastrar uma bike

1. Coloque duas imagens em `img/bikes/`: `mtb-20.webp` (1200 x 800, fundo transparente, pneus apoiados em y = 744) e `mtb-20-p.webp` (600 x 400).
2. Copie uma linha de [`js/bikes.js`](js/bikes.js) e mude os dados.

| Campo | O que é |
| --- | --- |
| `id` | igual ao nome da imagem: `mtb-20`. Vira o endereço `#bike-mtb-20` |
| `tipo` | `mtb`, `urbana`, `speed`, `infantil` ou `eletrica` |
| `preco` | número, sem ponto nem centavos quebrados |
| `marchas`, `quadro`, `ano`, `motor` | `null` quando não souber: o campo some da ficha |
| `usada` | `true` em peça única: ganha selo, quantidade 1 e tamanho único |
| `dobravel` | `true` tira a escolha de quadro e avisa no "Cabe aí?" que a medida é dela aberta |
| `rodas`, `caixa` | centro e raio de cada roda, e onde a bike começa e termina na imagem grande. Servem para a sombra, a escala e o "Cabe aí?" |
| `perfil` | `false` quando a foto não é bem de lado: o "Cabe aí?" não aparece |
| `foto`, `retocada` | autor, licença e link, e se alguma parte foi refeita. Vai para a página de créditos |

O contador, os preços "a partir de", os filtros e os destaques se ajustam sozinhos.

## Publicar

O site sai da branch `main` pelo GitHub Pages (**Settings > Pages**, pasta `/ (root)`). Cada push na `main` atualiza o endereço em alguns minutos.

Se for para outro endereço, troque o `site` em `js/config.js` e o `og:image` no `index.html`.

## Como o código está dividido

| Arquivo | Cuida de |
| --- | --- |
| `js/regras.js` | contas da loja, sem tocar na tela: preço, horário, agenda, prazo, tamanho, filtro, perguntas |
| `js/rotas.js` | endereços (`#bikes-mtb`, `#oficina`), botão voltar e a passagem da bike entre telas |
| `js/abertura.js` | a bike da capa: ângulo da roda = distância / raio, e o título que ela espreme |
| `js/estado.js` | sacola, comparação e altura, guardadas no navegador |
| `js/vestir.js` | troca nome, cor, cidade e horas antes de a página nascer, e confere o que vem no link |
| `js/pedidos.js` | pedidos do balcão, exemplos, minutos de bancada e buscas sem resultado |
| `js/inicio.js`, `catalogo.js`, `bike.js`, `cabe.js`, `comparar.js`, `oficina.js`, `sacola.js`, `loja.js`, `sua-loja.js`, `balcao.js` | uma tela ou seção cada |
| `js/feito-por-ewerton.js` | a caixinha "Site feito pelo Éwerton". Não depende do resto: serve em qualquer projeto |
| `css/base.css` | cores, letra, botões e campos |

## Licenças

Quase todas as fotos são de fotógrafos que liberaram o uso, com autor, licença e link na página **Créditos das fotos** do site. As versões alteradas das fotos CC BY-SA seguem a mesma licença. Quatro são de divulgação das marcas e não têm licença aberta: `mtb-01`, `urb-01`, `inf-01` e `ele-01`. Letra: [Archivo](https://github.com/Omnibus-Type/Archivo), licença SIL Open Font 1.1.
