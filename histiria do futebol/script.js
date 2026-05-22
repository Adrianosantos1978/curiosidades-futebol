/* ==========================================================================
   DADOS: serão carregados de `data.json` via fetch
   ========================================================================== */
let historiasFutebol = [];

// ==========================================================================
// SELEÇÃO DE ELEMENTOS DO DOM (inicializadas em DOMContentLoaded)
// ==========================================================================
let feedHistorias;
let artigoCompleto;
let botoesFiltro;

// ==========================================================================
// FUNÇÕES DE RENDERIZAÇÃO E NAVEGAÇÃO (SPA)
// ==========================================================================

/**
 * Renderiza os cards de histórias com base em uma lista filtrada ou completa.
 * @param {Array} listaDeHistorias
 */
function renderizarFeed(listaDeHistorias) {
  feedHistorias.innerHTML = ""; // Limpa o feed existente

  if (listaDeHistorias.length === 0) {
    feedHistorias.innerHTML = `<p class="font-mono" style="grid-column: 1/-1; text-align: center; padding: 40px;">Nenhuma crônica encontrada nesta categoria.</p>`;
    return;
  }

  listaDeHistorias.forEach((historia) => {
    // Estruturação do elemento de mídia para o Card (Apenas imagens no feed para manter o padrão visual)
    const midiaCard =
      historia.midiaTipo === "video"
        ? "https://images.unsplash.com/photo-1543351611-58f69d7c1781?auto=format&fit=crop&w=800&q=80" // Thumbnail genérica de futebol clássico para posts de vídeo
        : historia.midiaUrl;

    const card = document.createElement("article");
    card.className = "story-card";
    card.innerHTML = `
            <div>
                <div class="card-meta">
                    <span>${historia.categoria}</span>
                    <span>${historia.data}</span>
                </div>
                        <div class="card-media-wrapper" data-id="${historia.id}">
                            <img loading="lazy" src="${midiaCard}" alt="${historia.titulo}">
                        </div>
                        <h2 class="card-title" data-id="${historia.id}">${historia.titulo}</h2>
                <p class="card-subtitle">${historia.subtitulo}</p>
            </div>
        `;
    feedHistorias.appendChild(card);
  });
}

/**
 * Filtra as histórias exibidas no feed com base na categoria selecionada.
 * @param {string} categoria
 */
function filtrarCategoria(categoria) {
  if (categoria === "todos") {
    renderizarFeed(historiasFutebol);
  } else {
    const historiasFiltradas = historiasFutebol.filter(
      (h) => h.categoria === categoria,
    );
    renderizarFeed(historiasFiltradas);
  }
}

/**
 * Busca a história por ID e reconstrói a seção de leitura completa da SPA.
 * @param {number} id
 */
function abrirArtigoCompleto(id) {
  const historia = historiasFutebol.find((h) => h.id === id);
  if (!historia) return;

  // Tratamento de mídia dinâmico (Imagem vs Iframe de Vídeo Responsivo)
  let elementoMidia = "";
  if (historia.midiaTipo === "video") {
    elementoMidia = `
            <div class="video-responsive">
                <iframe src="${historia.midiaUrl}" title="${historia.titulo}" allowfullscreen></iframe>
            </div>
        `;
  } else {
    elementoMidia = `<img src="${historia.midiaUrl}" alt="${historia.titulo}">`;
  }

  // Sanitiza o conteúdo antes de inserir (protege contra XSS se o arquivo for editado)
  const safeContent =
    window.DOMPurify && DOMPurify.sanitize
      ? DOMPurify.sanitize(historia.conteudo)
      : historia.conteudo;

  // Injeção do conteúdo estruturado na View do Artigo
  artigoCompleto.innerHTML = `
        <button class="back-btn">← Voltar para o início</button>
        <article>
            <div class="article-header">
                <span class="article-category">${historia.categoria}</span>
                <h1 class="article-title">${historia.titulo}</h1>
                <p class="article-date">Publicado no arquivo em: ${historia.data}</p>
            </div>
            <div class="article-media-container">
                ${elementoMidia}
            </div>
            <div class="article-body-text">
                ${safeContent}
            </div>
        </article>
    `;

  // Efeito de transição da SPA: Oculta o Feed e rola para o topo
  feedHistorias.style.display = "none";
  artigoCompleto.style.display = "block";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/**
 * Retorna a visualização da SPA para o estado inicial do Feed.
 */
function voltarParaOInicio() {
  artigoCompleto.style.display = "none";
  // Reativa o Grid Layout (limpa/override inline)
  feedHistorias.style.display = "grid";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// ==========================================================================
// EVENT LISTENERS (Inicialização de Filtros e Eventos)
// ==========================================================================
// Inicialização ao carregar a página: seleciona elementos e registra listeners
document.addEventListener("DOMContentLoaded", () => {
  feedHistorias = document.getElementById("feed-historias");
  artigoCompleto = document.getElementById("artigo-completo");
  botoesFiltro = document.querySelectorAll(".nav-btn");

  // Delegation: abre artigo ao clicar no card (imagem ou título)
  feedHistorias.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-id]");
    if (btn && btn.dataset && btn.dataset.id) {
      const id = Number(btn.dataset.id);
      abrirArtigoCompleto(id);
    }
  });

  // Delegation: botão de voltar dentro da view do artigo
  artigoCompleto.addEventListener("click", (e) => {
    if (e.target.closest(".back-btn")) {
      voltarParaOInicio();
    }
  });

  // Filtros de navegação
  botoesFiltro.forEach((botao) => {
    botao.addEventListener("click", (e) => {
      botoesFiltro.forEach((b) => b.classList.remove("active"));
      e.currentTarget.classList.add("active");

      // Se o usuário clicar em um filtro enquanto lê um artigo, volta para o feed
      voltarParaOInicio();

      const filtro = e.currentTarget.getAttribute("data-filter");
      filtrarCategoria(filtro);
    });
  });

  // Carrega dados externos com fallback para dados embutidos
  fetch("data.json")
    .then((res) => {
      if (!res.ok) throw new Error("Falha ao carregar data.json");
      return res.json();
    })
    .then((data) => {
      historiasFutebol = data;
      renderizarFeed(historiasFutebol);
    })
    .catch((err) => {
      console.warn(
        "Não foi possível carregar data.json. Usando dados embutidos.",
        err,
      );
      // Fallback: dados embutidos para quando o arquivo não puder ser carregado (ex: file://)
      historiasFutebol = [
        {
          id: 1,
          categoria: "copas",
          titulo: "O Milagre de Berna e a mística da bola de couro",
          subtitulo:
            "Como a desacreditada Alemanha Ocidental superou a lendária Seleção Húngara de Puskás em 1954 sob uma tempestade implacável.",
          conteudo:
            "<p>A Copa do Mundo de 1954 parecia ter destino certo: a Hungria de Ferenc Puskás. Os mágicos magiares estavam invictos há quatro anos e haviam humilhado os próprios alemães por 8 a 3 na fase de grupos. Ninguém ousaria apostar contra eles na grande final sob a chuva torrencial de Berna.</p><p>Contudo, o que se viu em campo entrou para a mitologia do esporte. Equipados com as inovadoras chuteiras de travas ajustáveis desenvolvidas por Adi Dassler, os alemães conseguiram estabilidade na lama. Mesmo saindo perdendo por 2 a 0 em apenas oito minutos, a mentalidade e o físico alemão falaram mais alto.</p><p>O empate veio de forma heroica e, aos 39 minutos do segundo tempo, Helmut Rahn dominou na entrada da área para desferir o chute que calou os favoritos e deu o primeiro título mundial à Alemanha, um feito que extrapolou os gramados e ajudou a reconstruir a autoestima de uma nação inteira no pós-guerra.</p>",
          midiaTipo: "imagem",
          midiaUrl:
            "https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&w=800&q=80",
          data: "04/07/1954",
        },
        {
          id: 2,
          categoria: "nacional",
          titulo: "O Casal 20 e o Fla-Flu que parou o Rio de Janeiro",
          subtitulo:
            "A era de ouro do Maracanã lotado, onde a genialidade de Assis e Washington transformou o clássico carioca em pura poesia popular.",
          conteudo:
            "<p>Houve um tempo em que as arquibancadas do Maracanã não conheciam cadeiras numeradas, mas sim uma massa humana pulsante de mais de cem mil almas. Na década de 1980, nenhum fenômeno traduziu melhor a mística do futebol carioca do que o 'Casal 20' do Fluminense, formado por Washington e Assis.</p><p>Assis se tornou o verdadeiro carrasco do rival Flamengo. Em finais consecutivas do Campeonato Carioca, sua frieza cirúrgica desmantelava as defesas mais sólidas. O ápice dessa rivalidade ocorreu em uma tarde de sol escaldante, com o rádio de pilha colado ao ouvido de milhares de torcedores.</p><p>O entrosamento era quase telepático: o passe milimétrico de um encontrava o cabeceio fatal do outro. Recordar esses confrontos é reviver a essência romântica do futebol brasileiro, onde os heróis eram esculpidos pelo povo e as vitórias eram celebradas com confete e serpentina de papel jornal.</p>",
          midiaTipo: "imagem",
          midiaUrl:
            "https://images.unsplash.com/photo-1518063319789-7217e6706b04?auto=format&fit=crop&w=800&q=80",
          data: "18/12/1983",
        },
        {
          id: 3,
          categoria: "internacional",
          titulo: "A Noite em que o Futebol desafiou a Física",
          subtitulo:
            "Assista e relembre a icônica trajetória tática que mudou os conceitos de velocidade no futebol europeu de meados do século.",
          conteudo:
            "<p>Muitos historiadores apontam que o futebol moderno nasceu quando os espaços do campo pareceram encolher devido à intensidade tática dos times. No cenário internacional, certas partidas alteraram permanentemente a forma como técnicos e analistas enxergavam a dinâmica do jogo de passes.</p><p>Mais do que a força bruta, a inteligência de posicionamento e a troca rápida de funções na armação transformaram as equipes em engrenagens perfeitas. Os pontas já não guardavam apenas a linha lateral; eles cortavam para o centro e confundiam as marcações tradicionais de linha.</p><p>Abaixo, você pode conferir um documentário detalhado trazendo análises táticas, imagens raras de arquivo e depoimentos que explicam como esses esquadrões lendários ditaram os rumos do esporte mais popular do planeta.</p>",
          midiaTipo: "video",
          midiaUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
          data: "22/10/1963",
        },
        {
          id: 4,
          categoria: "copas",
          titulo: "O ROMANTISMO DE 1930: COMO O MUNDO CHUTOU A PRIMEIRA BOLA",
          subtitulo:
            "Entre boicotes navais, duas bolas na final e um artilheiro universitário, o Uruguai erguia o primeiro caneco sob o cimento fresco do Centenário..",
          conteudo:
            "<p>A primeira Copa do Mundo da FIFA, realizada em 1930, teve como sede o Uruguai, escolhido por ser o atual bicampeão olímpico e por celebrar o centenário de sua constituição. Diferente dos dias de hoje, não houve eliminatórias: o torneio aconteceu apenas por convite. Devido à forte crise econômica da época e à longa viagem de navio através do Oceano Atlântico, muitas seleções europeias boicotaram o evento, resultando na participação de apenas 13 países — sendo sete da América do Sul, quatro da Europa e dois da América do Norte.O torneio foi marcado por peculiaridades inimagináveis para os padrões modernos do futebol. O Estádio Centenário, construído especialmente para o mundial, não ficou pronto a tempo para o dia da abertura devido às fortes chuvas em Montevidéu, fazendo com que as primeiras partidas fossem disputadas em campos menores. Além disso, a arbitragem causou polêmicas históricas; em um jogo entre França e Argentina, o árbitro encerrou a partida seis minutos antes do tempo regulamentar, gerando uma confusão monumental que obrigou os jogadores — alguns já no chuveiro — a voltarem ao gramado para disputar o tempo restante.A grande final colocou frente a frente os dois maiores rivais do Rio da Prata: Uruguai e Argentina. A tensão era tão alta que houve uma disputa acirrada antes mesmo do apito inicial para decidir qual bola seria utilizada. A solução encontrada pela FIFA foi salomônica: a Argentina jogou o primeiro tempo com a sua própria bola (e venceu por 2 a 1), enquanto o Uruguai usou a sua bola no segundo tempo, conseguindo uma virada histórica por 4 a 2 e sagrando-se o primeiríssimo campeão mundial.O grande nome individual da competição foi o atacante argentino Guillermo Stábile, que se tornou o primeiro artilheiro da história das Copas ao balançar as redes 8 vezes. Uma curiosidade fascinante sobre Stábile é que ele começou o torneio no banco de reservas e só teve sua chance porque o titular sofreu um ataque de nervos devido aos exames da faculdade de medicina. Outro destaque inesquecível foi o jogador uruguaio Héctor Castro, conhecido como &quot;El Manco&quot; por não ter o antebraço direito devido a um acidente na infância, e que marcou o gol definitivo que selou o título da Celeste Olímpica.</p>",
          midiaTipo: "imagem",
          midiaUrl:
            "https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&w=800&q=80",
          data: "03/07/1930",
        },
        {
          id: 5,
          categoria: "internacional",
          titulo:
            "Real Madri foi o primeiro clube a vencer a Copa dos Campeões Europeus",
          subtitulo:
            "A primeira edição da competição, realizada em 1955, viu o Real Madrid dominar o cenário continental com uma vitória histórica sobre o Stade de Reims por 4 a 3.",
          conteudo:
            "<p>A UEFA Champions League nasceu em 1955. O Real Madrid venceu Stade de Reims por 4 a 3 na final histórica, iniciando a maior dinastia do futebol mundial.</p>",
          midiaTipo: "imagem",
          midiaUrl:
            "https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&w=800&q=80",
          data: "13/06/1956",
        },
      ];
      renderizarFeed(historiasFutebol);
    });
});
