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
  | { type: "image"; src: string; alt: string; wide?: boolean }
  | { type: "video"; src: string; poster: string; alt: string; wide?: boolean };

export type Project = {
  slug: string;
  name: string;
  year: string;
  kind: string;
  tagline: string;
  color: string; // fundo da página do projeto e da transição
  stack: string[];
  platforms: string;
  body: string[];
  cover: string;
  /** "contain" for covers drawn on the project colour, so the hero never crops them */
  heroFit?: "contain";
  media: Media[];
  links: { label: string; href: string }[];
};

const gh = (repo: string) => `https://github.com/Luziferri/${repo}`;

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
    body: [
      "A neve cai sobre o ambiente de trabalho e acumula no topo de cada janela. Abanas uma janela e a neve cai; arrastas e ela leva a neve consigo.",
      "Tem limpa-neve, boneco de neve, guerra de bolas de neve, globo de neve, tempo real e onze papéis de parede. Corre a 30 fps em bateria e para sozinha em ecrã inteiro. Baseado no Griswold (MIT).",
    ],
    cover: "snowglade/cover.jpg",
    media: [
      { type: "video", src: "snowglade/demo.mp4", poster: "snowglade/demo-poster.jpg", alt: "Vídeo: neve a acumular no topo das janelas", wide: true },
      { type: "image", src: "snowglade/plough.jpg", alt: "O limpa-neve a atravessar o ecrã" },
      { type: "image", src: "snowglade/clear.jpg", alt: "Noite limpa, com luzes à volta das janelas" },
    ],
    links: [{ label: "Código no GitHub", href: gh("snowglade") }],
  },
  {
    slug: "pocketbook",
    name: "Pocketbook",
    year: "2026",
    kind: "App Android e web",
    tagline: "Um binder de cartas Pokémon no bolso.",
    color: "#e8692c",
    stack: ["JavaScript", "Capacitor", "Tesseract.js"],
    platforms: "Android, browser",
    body: [
      "Marcas as cartas que tens, vês o preço no Cardmarket e no TCGplayer e a lista do que falta para fechar a coleção.",
      "As páginas viram como num binder a sério, com bolsas de 2×2 a 4×4, e dá para ler cartas com a câmara. Funciona sem internet nos binders já abertos e não pede conta.",
    ],
    cover: "pocketbook/cover.jpg",
    media: [
      { type: "image", src: "pocketbook/cover.jpg", alt: "Pocketbook no computador, binder Blaziken", wide: true },
      { type: "image", src: "pocketbook/phone.jpg", alt: "Pocketbook no telemóvel" },
    ],
    links: [
      { label: "Descarregar o APK", href: `${gh("pocketbook")}/releases/latest` },
      { label: "Código no GitHub", href: gh("pocketbook") },
    ],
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
    cover: "lecturenote/cover.jpg",
    media: [{ type: "image", src: "lecturenote/cover.jpg", alt: "LectureNote: lista de aulas gravadas", wide: true }],
    links: [{ label: "Código no GitHub", href: gh("LectureNote") }],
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
    cover: "erp-stock/cover.jpg",
    media: [
      { type: "image", src: "erp-stock/cover.jpg", alt: "ERP Stock: verificação entre duas importações", wide: true },
      { type: "image", src: "erp-stock/stock.jpg", alt: "ERP Stock: lista de produtos importados", wide: true },
    ],
    links: [{ label: "Código no GitHub", href: gh("erp-stock") }],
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
    cover: "poke-idle/cover.jpg",
    heroFit: "contain",
    media: [],
    links: [
      { label: "Abrir na Chrome Web Store", href: "https://chromewebstore.google.com/detail/pok%C3%A9-idle/palkkgkdplpcnlnjmebaihbjgmijooon" },
      { label: "Código no GitHub", href: gh("Poke-Idle") },
    ],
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
    cover: "floatpng/cover.jpg",
    heroFit: "contain",
    media: [{ type: "image", src: "floatpng/panel.jpg", alt: "Painel do FloatPNG" }],
    links: [
      { label: "Descarregar", href: `${gh("floatpng")}/releases/latest` },
      { label: "Código no GitHub", href: gh("floatpng") },
    ],
  },
];

export const getProject = (slug: string) => projects.find((p) => p.slug === slug);
export const nextProject = (slug: string) => {
  const i = projects.findIndex((p) => p.slug === slug);
  return projects[(i + 1) % projects.length];
};
