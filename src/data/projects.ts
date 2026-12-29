/**
 * PROJETOS
 * Para acrescentar um projeto:
 *   1. Cria a pasta public/media/<slug>/ com pelo menos cover.jpg (16:10, ~1800px de largura).
 *   2. Acrescenta uma entrada a `projects` abaixo. A ordem aqui é a ordem na galeria 3D.
 * A página /projetos/<slug>/ é gerada automaticamente.
 */

export const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
export const asset = (path: string) => `${BASE}/media/${path}`;

export type Media =
  | { type: "image"; src: string; alt: string; caption?: string; wide?: boolean; portrait?: boolean }
  | { type: "video"; src: string; poster: string; alt: string; caption?: string; wide?: boolean; portrait?: boolean };

export type Feature = { title: string; text: string };

export type Project = {
  slug: string;
  name: string;
  year: string;
  kind: string;
  tagline: string;
  color: string; // fundo da página do projeto e da transição
  stack: string[];
  platforms: string;
  /** the open source project this one is built on, credited next to the facts */
  basedOn?: { name: string; by: string; href: string };
  body: string[];
  /** O que a app faz, em pontos curtos. */
  features: Feature[];
  /** Como funciona por dentro ou como foi feita. */
  how: { title: string; text: string; steps?: string[] };
  cover: string;
  /** "contain" for covers drawn on the project colour, so the hero never crops them */
  heroFit?: "contain";
  media: Media[];
  links: { label: string; href: string }[];
  /** English version of the texts (same order as media and links). */
  en: {
    kind: string;
    tagline: string;
    platforms?: string;
    body: string[];
    features: Feature[];
    how: { title: string; text: string; steps?: string[] };
    media: { alt: string; caption?: string }[];
    links: string[];
  };
};

/** The project with its texts in the given language. */
export const localize = (p: Project, lang: "pt" | "en"): Project => {
  if (lang === "pt") return p;
  const e = p.en;
  return {
    ...p,
    kind: e.kind,
    tagline: e.tagline,
    platforms: e.platforms ?? p.platforms,
    body: e.body,
    features: e.features,
    how: e.how,
    media: p.media.map((m, i) => ({ ...m, ...e.media[i] })),
    links: p.links.map((l, i) => ({ ...l, label: e.links[i] ?? l.label })),
  };
};

const gh = (repo: string) => `https://github.com/Luziferri/${repo}`;

/** Contact shown in the footer. With an email the button opens it; without one it points to GitHub. */
export const CONTACT: { email: string; github: string } = {
  email: "",
  github: "https://github.com/Luziferri",
};

export const projects: Project[] = [
  {
    slug: "snowglade",
    name: "Snowglade",
    year: "2026",
    kind: "App de Mac",
    tagline: "Neve que assenta no topo das janelas do Mac.",
    color: "#1b2340",
    stack: ["Swift", "AppKit"],
    platforms: "macOS",
    basedOn: { name: "Griswold", by: "Chris Kearney", href: "https://github.com/chriskearney/griswold" },
    body: [
      "A neve cai sobre o ambiente de trabalho e acumula no topo de cada janela. Abanas uma janela e a neve cai; arrastas e ela leva a neve consigo.",
      "Tem limpa-neve, boneco de neve, guerra de bolas de neve, globo de neve, tempo real e onze papéis de parede. Corre a 30 fps em bateria e para sozinha em ecrã inteiro.",
    ],
    features: [
      { title: "Neve que assenta", text: "Acumula no topo de cada janela. Abanas a janela e a neve cai; arrastas e ela vai junto." },
      { title: "Tempo real", text: "Neve, chuva, nevoeiro, trovoada ou noite limpa, conforme o tempo lá fora." },
      { title: "Extras de inverno", text: "Limpa-neve, boneco de neve, guerra de bolas de neve, globo de neve, geada e lareira." },
      { title: "Onze papéis de parede", text: "Oito à vista e três secretos, com modo animado e doze ícones de pasta a condizer." },
      { title: "Leve na bateria", text: "Desce para 30 fps em bateria, em Low Power ou com o Mac quente, e para em ecrã inteiro." },
      { title: "Sem permissões", text: "Não pede acesso a nada. Dá para pausar 15 minutos, uma hora ou até amanhã." },
    ],
    how: {
      title: "Como foi feita",
      text: "Em Swift com AppKit, por cima do Griswold, a app de código aberto de Chris Kearney (licença MIT). A base é dele: a neve que assenta nas janelas, as luzes e a poupança de bateria. Eu acrescentei o tempo real, o limpa-neve, a guerra de bolas de neve, o globo de neve e os papéis de parede. A app lê a posição das janelas abertas e desenha a neve numa camada transparente por cima de tudo, sem tocar nas outras apps. Os extras desbloqueiam com uma licença assinada.",
    },
    cover: "snowglade/cover.jpg",
    media: [
      { type: "video", src: "snowglade/demo.mp4", poster: "snowglade/demo-poster.jpg", alt: "Vídeo: neve a acumular no topo das janelas", caption: "Dez segundos de neve a assentar e a cair.", wide: true },
      { type: "image", src: "snowglade/plough.jpg", alt: "O limpa-neve a atravessar o ecrã", caption: "O limpa-neve a passar pelo ambiente de trabalho." },
      { type: "image", src: "snowglade/clear.jpg", alt: "Noite limpa, com luzes à volta das janelas", caption: "Noite limpa, com as luzes ligadas." },
    ],
    links: [{ label: "Código no GitHub", href: gh("snowglade") }],
    en: {
      kind: "Mac app",
      tagline: "Snow that settles on top of your Mac's windows.",
      body: [
        "Snow falls over the desktop and piles up on top of every window. Shake a window and the snow drops off; drag it and the snow comes along.",
        "It has a snow plough, a snowman, snowball fights, a snow globe, live weather and eleven wallpapers. It runs at 30 fps on battery and pauses by itself in full screen.",
      ],
      features: [
        { title: "Snow that settles", text: "It builds up on top of every window. Shake the window and it falls; drag it and the snow goes with it." },
        { title: "Live weather", text: "Snow, rain, fog, thunderstorms or a clear night, matching the weather outside." },
        { title: "Winter extras", text: "Snow plough, snowman, snowball fights, snow globe, frost and a fireplace." },
        { title: "Eleven wallpapers", text: "Eight in plain sight and three secret ones, with an animated mode and twelve matching folder icons." },
        { title: "Light on battery", text: "Drops to 30 fps on battery, in Low Power mode or when the Mac runs hot, and stops in full screen." },
        { title: "No permissions", text: "It asks for no access at all. Pause it for 15 minutes, an hour or until tomorrow." },
      ],
      how: {
        title: "How it was built",
        text: "In Swift with AppKit, on top of Griswold, the open source app by Chris Kearney (MIT licence). The base is his: the snow that settles on windows, the lights and the battery saving. I added the live weather, the snow plough, the snowball fights, the snow globe and the wallpapers. The app reads where the open windows are and draws the snow on a transparent layer above everything, without touching other apps. The extras unlock with a signed licence.",
      },
      media: [
        { alt: "Video: snow piling up on top of windows", caption: "Ten seconds of snow settling and falling." },
        { alt: "The snow plough crossing the screen", caption: "The snow plough passing across the desktop." },
        { alt: "Clear night, with lights around the windows", caption: "A clear night, with the lights on." },
      ],
      links: ["Code on GitHub"],
    },
  },
  {
    slug: "movieline",
    name: "MovieLine",
    year: "2026",
    kind: "Jogo de grupo",
    tagline: "A TV mostra o filme, os telemóveis dizem o ano.",
    color: "#8fd3f2",
    stack: ["TypeScript", "React", "Three.js", "Socket.IO"],
    platforms: "Browser: TV, computador e telemóvel",
    body: [
      "A televisão mostra um excerto de um filme, série, anime ou videojogo. Cada jogador decide no telemóvel em que ano saiu e cola o cromo no sítio certo da sua caderneta.",
      "Joga-se a solo ou até quatro equipas, sem instalar nada: os telemóveis entram por código QR.",
    ],
    features: [
      { title: "Sete modos de jogo", text: "Do clássico à vez ao Em Cena, com provas de mímica, desenho e palavras proibidas." },
      { title: "Tabuleiro 3D", text: "Um livro aberto com casas de atalho, duelo e surpresa. O peão só anda se o cromo for bem colado." },
      { title: "Dado no telemóvel", text: "Atira-se com o dedo e cai na TV, na direção e com a força do gesto." },
      { title: "Várias casas", text: "A mesma partida em até nove televisões, com o mesmo excerto em todas." },
      { title: "Comando da TV", text: "Joga-se com as setas do comando. Sem WebGL 2, o tabuleiro passa a plano com as mesmas regras." },
    ],
    how: {
      title: "Como foi feito",
      text: "TypeScript de ponta a ponta: React e Three.js nos ecrãs, Express e Socket.IO no servidor. O alojamento é gratuito, por isso a primeira abertura pode demorar cerca de um minuto.",
      steps: [
        "O estado de cada sala vive no servidor, e é lá que o dado é sorteado.",
        "As televisões de casas diferentes esperam pelo ecrã mais lento antes de começar a contagem.",
        "O catálogo junta milhares de obras de várias fontes, sem duplicados, e exclui vídeos que mostram o título ou a data.",
        "As fotografias dos jogadores são reduzidas no telemóvel e perdem os metadados no servidor.",
      ],
    },
    cover: "movieline/cover.jpg",
    heroFit: "contain",
    media: [
      { type: "image", src: "movieline/room.jpg", alt: "MovieLine: sala de espera na TV, com código QR, dois jogadores e os modos de jogo", caption: "A sala na TV: os jogadores entram pelo código QR e escolhe-se o modo.", wide: true },
      { type: "image", src: "movieline/phone.jpg", alt: "MovieLine no telemóvel: dado 3D para atirar para a TV", caption: "O telemóvel é o comando: o dado atira-se para a TV.", portrait: true },
    ],
    links: [{ label: "Jogar no browser", href: "https://movieline.onrender.com/" }],
    en: {
      kind: "Party game",
      tagline: "The TV plays the film, the phones guess the year.",
      platforms: "Browser: TV, computer and phone (in Portuguese)",
      body: [
        "The television plays a clip from a film, series, anime or video game. Each player decides on their phone what year it came out and sticks the sticker in the right place in their album.",
        "Play solo or in up to four teams, with nothing to install: phones join with a QR code.",
      ],
      features: [
        { title: "Seven game modes", text: "From classic turns to On Stage, with charades, drawing and forbidden words." },
        { title: "3D board", text: "An open book with shortcut, duel and surprise spaces. Your piece only moves if the sticker is in the right place." },
        { title: "Dice on the phone", text: "Flick it with a finger and it lands on the TV, with the direction and strength of the gesture." },
        { title: "Several homes", text: "The same match on up to nine televisions, all showing the same clip." },
        { title: "TV remote", text: "Playable with the arrows on the remote. Without WebGL 2 the board turns flat, with the same rules." },
      ],
      how: {
        title: "How it was built",
        text: "TypeScript end to end: React and Three.js on the screens, Express and Socket.IO on the server. Hosting is free, so the first load can take about a minute.",
        steps: [
          "The state of each room lives on the server, which is also where the dice is rolled.",
          "Televisions in different homes wait for the slowest screen before the countdown starts.",
          "The catalogue merges thousands of works from several sources, without duplicates, and leaves out videos that show the title or the date.",
          "Players' photos are shrunk on the phone and stripped of metadata on the server.",
        ],
      },
      media: [
        { alt: "MovieLine: waiting room on the TV, with a QR code, two players and the game modes", caption: "The room on the TV: players join with the QR code and pick a mode." },
        { alt: "MovieLine on the phone: a 3D dice to throw at the TV", caption: "The phone is the controller: throw the dice at the TV." },
      ],
      links: ["Play in the browser"],
    },
  },
  {
    slug: "pocketbook",
    name: "Pocketbook",
    year: "2026",
    kind: "App Android e web",
    tagline: "Um binder de cartas Pokémon no bolso.",
    color: "#a9d4f5",
    stack: ["JavaScript", "Capacitor", "Tesseract.js"],
    platforms: "Android, browser",
    body: [
      "Marcas as cartas que tens, vês o preço no Cardmarket e no TCGplayer e a lista do que falta para fechar a coleção.",
      "As páginas viram como num binder a sério, com bolsas de 2×2 a 4×4, e dá para ler cartas com a câmara. Funciona sem internet nos binders já abertos e não pede conta.",
    ],
    features: [
      { title: "Binders a sério", text: "Páginas que viram, capa personalizada e bolsas de 2×2 a 4×4." },
      { title: "Preços ao lado de cada carta", text: "Cardmarket e TCGplayer, com o valor do que tens e do que falta." },
      { title: "Coleções inteiras", text: "Procura por coleção completa, por cor ou por Pokémon, e vê a lista do que falta." },
      { title: "Scan com a câmara", text: "Aponta para a carta e ela é encontrada e adicionada ao binder." },
      { title: "Funciona sem internet", text: "Os binders já abertos ficam no telemóvel, sem conta e sem servidor." },
      { title: "Português e inglês", text: "Com modo claro e escuro, e cópia de segurança num ficheiro." },
    ],
    how: {
      title: "Como foi feita",
      text: "Uma app web em JavaScript, empacotada para Android com Capacitor. As cartas, imagens e preços vêm da TCGdex e o scan usa Tesseract.js no próprio telemóvel. Os dados ficam guardados localmente.",
    },
    cover: "pocketbook/cover.jpg",
    media: [
      { type: "image", src: "pocketbook/phone.jpg", alt: "Pocketbook no telemóvel em modo escuro: capa do binder Blaziken", caption: "No telemóvel, em modo escuro, a capa do binder antes de abrir.", portrait: true },
      { type: "image", src: "pocketbook/binder.jpg", alt: "Pocketbook no computador em modo escuro: capa do binder", caption: "A mesma coleção no computador, em modo escuro." },
    ],
    links: [
      { label: "Descarregar o APK", href: `${gh("pocketbook")}/releases/latest` },
      { label: "Código no GitHub", href: gh("pocketbook") },
    ],
    en: {
      kind: "Android and web app",
      tagline: "A Pokémon card binder in your pocket.",
      body: [
        "Mark the cards you own, see their price on Cardmarket and TCGplayer, and get the list of what's missing to complete a set.",
        "Pages turn like a real binder, with 2×2 to 4×4 pockets, and cards can be scanned with the camera. Binders you've opened work offline, and no account is needed.",
      ],
      features: [
        { title: "Real binders", text: "Turning pages, a custom cover and pockets from 2×2 to 4×4." },
        { title: "Prices next to every card", text: "Cardmarket and TCGplayer, with the value of what you own and what's missing." },
        { title: "Whole sets", text: "Browse by full set, by colour or by Pokémon, and see the list of what's missing." },
        { title: "Camera scan", text: "Point at a card and it is found and added to the binder." },
        { title: "Works offline", text: "Binders you've opened stay on the phone, with no account and no server." },
        { title: "Portuguese and English", text: "With light and dark mode, and backup to a file." },
      ],
      how: {
        title: "How it was built",
        text: "A JavaScript web app, packaged for Android with Capacitor. Cards, images and prices come from TCGdex, and the scan runs Tesseract.js on the phone itself. Data is stored locally.",
      },
      media: [
        { alt: "Pocketbook on a phone in dark mode: Blaziken binder cover", caption: "On the phone, in dark mode, the binder cover before opening it." },
        { alt: "Pocketbook on a computer in dark mode: binder cover", caption: "The same collection on a computer, in dark mode." },
      ],
      links: ["Download the APK", "Code on GitHub"],
    },
  },
  {
    slug: "lecturenote",
    name: "LectureNote",
    year: "2026",
    kind: "App de desktop",
    tagline: "Um gravador de aulas que transcreve sem internet.",
    color: "#24262b",
    stack: ["Electron", "React", "whisper.cpp", "SQLite"],
    platforms: "macOS, Windows",
    body: [
      "Fi-lo porque as apps deste género limitam os minutos por mês ou cobram subscrição. Aqui a transcrição corre no teu computador, com whisper.cpp, e o texto aparece enquanto o professor fala.",
      "Depois da aula há resumos, esquemas e chat sobre o que foi dito, com IA gratuita ou offline. Distingue vozes, pesquisa em todas as aulas com ⌘K e exporta para Markdown ou PDF.",
    ],
    features: [
      { title: "Transcrição em tempo real", text: "O texto aparece enquanto o professor fala, sem internet, com whisper.cpp." },
      { title: "Segunda passagem", text: "Cada parágrafo é transcrito outra vez com um modelo maior quando fecha, o que melhora muito o português." },
      { title: "Quem está a falar", text: "Separa as vozes para distinguir o professor das perguntas da sala." },
      { title: "Resumos e chat", text: "Resumos, esquemas e perguntas sobre uma aula ou sobre todas, com IA gratuita ou offline." },
      { title: "Notas durante a aula", text: "Destaca momentos, escreve notas e captura slides do ecrã." },
      { title: "Pesquisa em tudo", text: "⌘K procura em todas as transcrições; exporta para Markdown ou PDF." },
    ],
    how: {
      title: "Como transcreve",
      text: "Electron e React por fora, whisper.cpp e SQLite por dentro.",
      steps: [
        "O microfone é cortado em blocos de cerca de três segundos, sempre no ponto mais silencioso.",
        "Cada bloco vai para um servidor whisper que mantém o modelo em memória, por isso a resposta é rápida.",
        "Quando um parágrafo fecha, é transcrito outra vez com um modelo maior e o texto provisório é substituído.",
        "O idioma é detetado nos primeiros segundos: português, inglês ou neerlandês.",
      ],
    },
    cover: "lecturenote/cover.jpg",
    media: [{ type: "image", src: "lecturenote/cover.jpg", alt: "LectureNote: lista de aulas gravadas", caption: "Todas as aulas de um semestre, por data e com a duração.", wide: true }],
    links: [{ label: "Código no GitHub", href: gh("LectureNote") }],
    en: {
      kind: "Desktop app",
      tagline: "A lecture recorder that transcribes offline.",
      body: [
        "I built it because apps like this cap your minutes per month or charge a subscription. Here transcription runs on your own computer, with whisper.cpp, and the text appears while the lecturer speaks.",
        "After class there are summaries, outlines and chat about what was said, with free or offline AI. It tells voices apart, searches every lecture with ⌘K and exports to Markdown or PDF.",
      ],
      features: [
        { title: "Real-time transcription", text: "Text appears while the lecturer speaks, offline, with whisper.cpp." },
        { title: "Second pass", text: "Each paragraph is transcribed again with a larger model once it closes, which greatly improves Portuguese." },
        { title: "Who's speaking", text: "Separates voices to tell the lecturer apart from questions in the room." },
        { title: "Summaries and chat", text: "Summaries, outlines and questions about one lecture or all of them, with free or offline AI." },
        { title: "Notes during class", text: "Highlight moments, write notes and capture slides from the screen." },
        { title: "Search everything", text: "⌘K searches every transcript; export to Markdown or PDF." },
      ],
      how: {
        title: "How it transcribes",
        text: "Electron and React on the outside, whisper.cpp and SQLite on the inside.",
        steps: [
          "The microphone is cut into chunks of about three seconds, always at the quietest point.",
          "Each chunk goes to a whisper server that keeps the model in memory, so responses are fast.",
          "When a paragraph closes, it is transcribed again with a larger model and the draft text is replaced.",
          "The language is detected in the first few seconds: Portuguese, English or Dutch.",
        ],
      },
      media: [{ alt: "LectureNote: list of recorded lectures", caption: "Every lecture of a semester, by date and with its length." }],
      links: ["Code on GitHub"],
    },
  },
  {
    slug: "erp-stock",
    name: "ERP Stock",
    year: "2026",
    kind: "App web",
    tagline: "O stock dos fornecedores, lido dos Excel deles.",
    color: "#0f5c4d",
    stack: ["Python", "Flask", "SQLite", "Docker"],
    platforms: "TrueNAS, via Tailscale",
    body: [
      "Os fornecedores mandam o stock em ficheiros Excel. O ERP Stock importa-os e compara com a importação anterior: o que foi reposto, o que esgotou, o que é novo e o que desapareceu.",
      "Está em produção num contentor Docker, num servidor TrueNAS, e só se chega a ele por Tailscale.",
    ],
    features: [
      { title: "Importar o Excel", text: "Arrastas o ficheiro do fornecedor (xlsx, xls ou csv) e as colunas são reconhecidas sozinhas." },
      { title: "Verificação", text: "Compara as duas últimas importações: reposições, ruturas, novos e desaparecidos." },
      { title: "Produtos monitorizados", text: "Escolhes os produtos que importam e um limite; avisa quando o stock desce abaixo dele." },
      { title: "Histórico", text: "Cada importação fica guardada, para ver como o stock mudou ao longo do tempo." },
    ],
    how: {
      title: "Como está montada",
      text: "Python com Flask e SQLite, a correr num contentor Docker num servidor TrueNAS da loja. Não está aberta à internet: só se chega a ela pela rede privada Tailscale.",
    },
    cover: "erp-stock/cover.jpg",
    media: [
      { type: "image", src: "erp-stock/cover.jpg", alt: "ERP Stock: verificação entre duas importações", caption: "Verificação: o que mudou entre a importação de novembro e a de dezembro (dados de exemplo).", wide: true },
      { type: "image", src: "erp-stock/stock.jpg", alt: "ERP Stock: lista de produtos importados", caption: "Todos os produtos do último ficheiro, com pesquisa e filtros.", wide: true },
    ],
    links: [{ label: "Código no GitHub", href: gh("erp-stock") }],
    en: {
      kind: "Web app",
      tagline: "Supplier stock, read from their own Excel files.",
      platforms: "TrueNAS, via Tailscale",
      body: [
        "Suppliers send their stock as Excel files. ERP Stock imports them and compares each one with the previous import: what was restocked, what sold out, what's new and what disappeared.",
        "It runs in production in a Docker container on a TrueNAS server, reachable only through Tailscale.",
      ],
      features: [
        { title: "Excel import", text: "Drop in the supplier's file (xlsx, xls or csv) and the columns are recognised automatically." },
        { title: "Check", text: "Compares the last two imports: restocks, stock-outs, new and missing items." },
        { title: "Watched products", text: "Pick the products that matter and a threshold; you're alerted when stock drops below it." },
        { title: "History", text: "Every import is kept, to see how stock changed over time." },
      ],
      how: {
        title: "How it's set up",
        text: "Python with Flask and SQLite, running in a Docker container on the shop's TrueNAS server. It isn't exposed to the internet: it's only reachable through the private Tailscale network.",
      },
      media: [
        { alt: "ERP Stock: check between two imports", caption: "Check: what changed between the November and December imports (sample data)." },
        { alt: "ERP Stock: list of imported products", caption: "Every product from the latest file, with search and filters." },
      ],
      links: ["Code on GitHub"],
    },
  },
  {
    slug: "poke-idle",
    name: "Poké Idle",
    year: "2026",
    kind: "Extensão do Chrome",
    tagline: "Um jogo que avança enquanto navegas.",
    color: "#f2d64b",
    stack: ["JavaScript", "Manifest V3"],
    platforms: "Chrome",
    body: [
      "Apanhas, treinas e evoluis criaturas enquanto usas a web. O jogo guarda tudo no armazenamento do Chrome e corre num service worker.",
      "Está publicado na Chrome Web Store. Em março de 2026 tinha 18 jogadores por dia, quase metade nos Estados Unidos.",
    ],
    features: [
      { title: "Joga sozinho", text: "As criaturas aparecem e são apanhadas enquanto navegas, sem teres de estar a olhar." },
      { title: "Pokédex", text: "Coleção com shinies, evoluções e o que ainda falta, com a percentagem de cada região." },
      { title: "Loja e melhorias", text: "Bolas especiais, Rare Candy, Incenso e Mega Stone, pagos com o que vais ganhando." },
      { title: "Ginásios", text: "Líderes e Elite 4 para enfrentar quando a equipa está pronta." },
    ],
    how: {
      title: "Como foi feita",
      text: "JavaScript sem frameworks, em Manifest V3. Um service worker corre o jogo em segundo plano e o estado fica no armazenamento do Chrome, por isso nada se perde entre sessões.",
    },
    cover: "poke-idle/cover.jpg",
    media: [],
    links: [
      { label: "Abrir na Chrome Web Store", href: "https://chromewebstore.google.com/detail/pok%C3%A9-idle/palkkgkdplpcnlnjmebaihbjgmijooon" },
      { label: "Código no GitHub", href: gh("Poke-Idle") },
    ],
    en: {
      kind: "Chrome extension",
      tagline: "A game that plays on while you browse.",
      body: [
        "Catch, train and evolve creatures while you use the web. The game keeps everything in Chrome storage and runs in a service worker.",
        "It's published on the Chrome Web Store. In March 2026 it had 18 daily players, almost half of them in the United States.",
      ],
      features: [
        { title: "Plays by itself", text: "Creatures appear and get caught while you browse, without you having to watch." },
        { title: "Pokédex", text: "A collection with shinies, evolutions and what's still missing, with each region's percentage." },
        { title: "Shop and upgrades", text: "Special balls, Rare Candy, Incense and Mega Stones, paid for with what you earn." },
        { title: "Gyms", text: "Leaders and the Elite 4 to take on when the team is ready." },
      ],
      how: {
        title: "How it was built",
        text: "Framework-free JavaScript on Manifest V3. A service worker runs the game in the background and state lives in Chrome storage, so nothing is lost between sessions.",
      },
      media: [],
      links: ["Open in the Chrome Web Store", "Code on GitHub"],
    },
  },
  {
    slug: "floatpng",
    name: "FloatPNG",
    year: "2026",
    kind: "App de Mac e Windows",
    tagline: "Um PNG a flutuar por cima de todas as janelas.",
    color: "#ff8a5c",
    stack: ["Electron"],
    platforms: "macOS, Windows",
    body: [
      "Escolhes uma imagem e ela fica por cima de todas as janelas, onde a puseres. Clicas e salta, a roda do rato muda o tamanho.",
      "Serve para referências, lembretes ou só para ter companhia no ecrã.",
    ],
    features: [
      { title: "Sempre por cima", text: "A imagem fica à frente de todas as janelas, onde a puseres, e volta ao mesmo sítio quando abres a app." },
      { title: "Cliques passam", text: "As partes transparentes do PNG deixam passar os cliques para o que está por baixo." },
      { title: "Brilho e movimento", text: "Brilho lilás, branco, dourado ou ciano, sombra, flutuar, espelhar e fixar." },
      { title: "Roda do rato", text: "Muda o tamanho; um clique faz a imagem saltar." },
    ],
    how: {
      title: "Como foi feita",
      text: "Electron, com uma janela transparente para cada imagem e um painel pequeno para as gerir. Há versões para Mac (Apple e Intel) e Windows, com instalador ou portátil.",
    },
    cover: "floatpng/cover.jpg",
    media: [
      { type: "image", src: "floatpng/panel.jpg", alt: "Painel do FloatPNG com três imagens a flutuar", caption: "O painel: tamanho, brilho, flutuar, espelhar e fixar, por imagem.", portrait: true },
    ],
    links: [
      { label: "Descarregar", href: `${gh("floatpng")}/releases/latest` },
      { label: "Código no GitHub", href: gh("floatpng") },
    ],
    en: {
      kind: "Mac and Windows app",
      tagline: "A PNG floating above every window.",
      body: [
        "Pick an image and it stays above every window, wherever you put it. Click it and it bounces; the mouse wheel changes its size.",
        "Useful for references, reminders or just some company on screen.",
      ],
      features: [
        { title: "Always on top", text: "The image stays in front of every window, wherever you put it, and comes back to the same spot when you open the app." },
        { title: "Click-through", text: "Transparent parts of the PNG let clicks through to whatever is underneath." },
        { title: "Glow and motion", text: "Lilac, white, gold or cyan glow, shadow, float, mirror and pin." },
        { title: "Mouse wheel", text: "Changes the size; a click makes the image bounce." },
      ],
      how: {
        title: "How it was built",
        text: "Electron, with a transparent window for each image and a small panel to manage them. There are builds for Mac (Apple silicon and Intel) and Windows, as an installer or portable.",
      },
      media: [{ alt: "FloatPNG panel with three floating images", caption: "The panel: size, glow, float, mirror and pin, per image." }],
      links: ["Download", "Code on GitHub"],
    },
  },
];

export const getProject = (slug: string) => projects.find((p) => p.slug === slug);
