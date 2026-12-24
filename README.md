# Ponto e Vírgula;

**Livraria de demonstração com clássicos brasileiros em domínio público: estante interativa, as primeiras páginas de cada livro, clube do livro e pedido pelo WhatsApp.**

Começou como o trabalho final de Desenvolvimento Front-End para Web, na Universidade Positivo, e foi refeito do zero como um modelo de site para livrarias de bairro. Nome, cores, endereço, WhatsApp e acervo saem de um cadastro da loja, e o site inteiro muda junto.

[![Demo online](https://img.shields.io/badge/demo-abrir%20a%20livraria-9C3D24?style=for-the-badge&labelColor=221D18)](https://mmarcatoricardo.github.io/ponto-e-virgula/)
![HTML5](https://img.shields.io/badge/HTML5-221D18?style=for-the-badge&logo=html5)
![CSS3](https://img.shields.io/badge/CSS3-221D18?style=for-the-badge&logo=css)
![JavaScript](https://img.shields.io/badge/JavaScript-221D18?style=for-the-badge&logo=javascript)

![Na estante, a pessoa puxa Dom Casmurro, põe na sacola, lê as primeiras páginas e fecha o pedido com a mensagem pronta para o WhatsApp](docs/screenshots/fluxo.gif)

## O que dá para fazer

- **Puxar uma lombada da estante.** O livro sai, abre na mão com a sinopse e o preço, e vai para a sacola. A grossura de cada lombada é o número de páginas.
- **Ler o começo.** Os livros têm as primeiras páginas do capítulo I na grafia da primeira edição, com folha que vira pelas setas, pelo teclado ou deslizando o dedo.
- **Fechar o pedido pelo WhatsApp.** A sacola monta a comanda (retirada, motoboy ou Correios) e escreve a mensagem pronta para a livraria. Sem backend: quem atende é a própria loja.
- **Mais vendidos em pilhas.** A altura de cada pilha no balcão é o que saiu no mês. Do 6º lugar em diante, um caderno de vendas pautado.
- **Clube do livro.** O livro do mês e os encontros saem do calendário (todo sábado, às 16h). O livro é dividido pelas páginas de cada encontro, e a pessoa puxa uma cadeira na mesa redonda.
- **Resenhas num mural de cortiça.** Cada resenha é uma ficha de leitura com o carimbo "lido em…". Para escrever, a pessoa preenche uma ficha em branco, que vai pregada no mural.
- **Assinatura.** A caixa de papelão abre e mostra o que vem dentro. Tem também as caixas dos meses anteriores, e a deste mês continua embrulhada até o dia 15.
- **Contato por cartão-postal.** O formulário é o verso do cartão. Ao postar, o carimbo marca o selo e o cartão vira mostrando a fachada da loja.
- **Troca de livraria na hora.** Na home, três fachadas de exemplo trocam nome, cores e frase do site inteiro.

| Mais vendidos | Clube do livro | Resenhas |
|---|---|---|
| ![Pilhas de livros deitados no balcão, a mais alta é Dom Casmurro](docs/screenshots/mais-vendidos.webp) | ![Quincas Borba como livro do mês, com a folhinha de dezembro marcando os sábados](docs/screenshots/clube.webp) | ![Fichas de leitura pregadas num mural de cortiça](docs/screenshots/resenhas.webp) |
| **Assinatura** | **Contato** | **Catálogo** |
| ![Caixa de papelão aberta com o livro embrulhado, a revista, o marcador e o chá](docs/screenshots/assinatura.webp) | ![Formulário em forma de verso de cartão-postal, com selo](docs/screenshots/contato.webp) | ![Catálogo com as capas em pé e filtros por gênero](docs/screenshots/catalogo.webp) |

### Antes × depois

| Entregue na faculdade | Refeito |
|---|---|
| ![Página de mais vendidos antiga, uma tabela com Bootstrap](img/projeto/antes.webp) | ![Página de mais vendidos nova, com as pilhas no balcão](img/projeto/depois.webp) |

A versão entregue está guardada na tag [`entrega-faculdade`](https://github.com/MMarcatoRicardo/ponto-e-virgula/tree/entrega-faculdade). A página [Como o site foi feito](https://mmarcatoricardo.github.io/ponto-e-virgula/sobre#projeto) conta a história, com um comparador para arrastar e uma errata de tudo o que mudou.

### Decisões

1. **Só domínio público.** O acervo antigo tinha capas e títulos com direitos autorais. Agora são 22 clássicos brasileiros, com trechos do Wikisource e capas desenhadas pelo próprio site.
2. **WhatsApp em vez de checkout.** Livraria de bairro fecha venda conversando. O site monta a mensagem e a loja responde, sem pagamento online e sem servidor.
3. **Cada página com um objeto do tema.** Estante, pilha no balcão, mesa do clube, mural de fichas, caixa de papelão e cartão-postal, em vez de cards genéricos.
4. **Modelo, não loja única.** Trocar de livraria é trocar o cadastro da loja (`dados/loja.json`) e o acervo (`dados/livros.json`).

Até o erro tem tema: a **página 404** é uma estante com uma vaga vazia, e ao apertar espaço (ou tocar) vira um jogo de achar o livro. Um leitor pede um título, e é preciso tirar a lombada certa antes de o marcador do tempo acabar; a cada acerto a estante embaralha e o tempo encurta. Funciona com mouse, toque ou teclado (setas e Enter), cabe na tela sem rolagem e guarda o recorde no navegador.

## Stack e arquitetura

HTML, CSS e JavaScript puros, **sem framework, sem build e sem dependências**. Roda no GitHub Pages.

| Camada | Decisão |
|---|---|
| Páginas | 10 páginas HTML com endereços limpos (`/clube`, `/livro?id=dom-casmurro`) |
| Dados | `dados/loja.json` (nome, cores, endereço, WhatsApp, preços) e `dados/livros.json` (acervo e trechos), lidos com `fetch` |
| Tema | As cores da loja viram custom properties do CSS; os tons derivados saem de `color-mix()` |
| Desenho | Capas em SVG gerado a partir dos dados; lombadas, pilhas e fachadas em CSS e SVG |
| Estado | `localStorage` para sacola, lugar no clube e resenhas; o evento `storage` sincroniza abas |
| Fontes | Fraunces e Literata servidas pelo próprio site (WOFF2) |
| Acessibilidade | Navegação por teclado, foco preso nos diálogos, `aria-live` nos avisos e `prefers-reduced-motion` respeitado |
| Segurança | Texto digitado é escapado antes de ir para o HTML; nenhuma chave, token ou senha no código |

```
ponto-e-virgula/
├── index.html … contato.html  # As páginas da loja
├── 404.html                    # Página não encontrada + jogo de achar o livro na estante
├── dados/loja.json             # Cadastro da loja: troque aqui para virar outra livraria
├── dados/livros.json           # Acervo, preços, vendas do mês e trechos
├── css/loja.css                # Identidade, topo, sacola e componentes comuns
├── css/<página>.css            # Estilo de cada página
├── js/loja.js                  # Tema, capas, sacola, pedido pelo WhatsApp
├── js/<página>.js              # Comportamento de cada página
├── js/jogo-404.js              # Jogo da página 404 (canvas)
├── fontes/                     # Fraunces e Literata
└── docs/screenshots/           # Imagens deste README
```

**Lighthouse no ar** (24/12/2026), nas 9 páginas: desktop 98 a 100 · 100 · 100 · 100 e celular 72 a 100 · 100 · 100 · 100 (performance · acessibilidade · boas práticas · SEO). O celular oscila entre rodadas: mais vendidos deu 73 e 99 em duas medições seguidas.

## Como rodar

Online: **https://mmarcatoricardo.github.io/ponto-e-virgula/**

Localmente: os dados são lidos com `fetch`, então o site precisa de um servidor (abrir o `index.html` direto não carrega o acervo). O jeito mais fiel ao GitHub Pages, com os endereços sem `.html`:

```bash
git clone https://github.com/MMarcatoRicardo/ponto-e-virgula.git
cd ponto-e-virgula
npx serve .
# abra http://localhost:3000
```

Sem Node, `python -m http.server 8080` também serve o site, mas aí os links internos sem `.html` não abrem: navegue pelos arquivos (`/clube.html`).

## Contexto

- **Disciplina:** Desenvolvimento Front-End para Web, Prof. Fabricio Olivo
- **Curso:** Engenharia de Software, Universidade Positivo, 2º período (novembro de 2026)
- **Depois da entrega:** refeito do zero como modelo de site para livrarias (dezembro de 2026)

A livraria, o endereço, os leitores e as resenhas são fictícios. Nada é vendido de verdade.

## Equipe

| Integrante | Na entrega da faculdade |
|---|---|
| [Ricardo Medeiros Marcato](https://github.com/MMarcatoRicardo) | Início, catálogo, página do livro, assinatura e mais vendidos; depois, o site refeito |
| [Erik Comegno](https://github.com/ErikComegno) | Propôs o tema da livraria; resenhas, clube, sobre e contato |

## Créditos

- Trechos dos livros: [Wikisource](https://pt.wikisource.org/), domínio público.
- Fontes [Fraunces](https://github.com/undercasetype/Fraunces) e [Literata](https://github.com/googlefonts/literata), licença SIL Open Font License (textos em `fontes/`).

## Licença

Código sob a licença MIT. Veja [LICENSE](LICENSE).
