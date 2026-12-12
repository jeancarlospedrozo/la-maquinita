// Datos de ejemplo del portal. Reemplazar por la API / base de datos real.

import type { EngineKey } from "@/lib/games/engine";

export type Category =
  "Shooter" | "Plataformas" | "Puzzle" | "Carreras" | "Lucha" | "Clásicos";

export type Difficulty = "Fácil" | "Media" | "Difícil";
export type Players = "1 jugador" | "2 jugadores" | "4 jugadores";
export type Duration = "< 3 min" | "3–10 min" | "> 10 min";

export type Badge = { label: "HOT" | "NUEVO" | "RÉCORD"; color: string };

export type Game = {
  slug: string;
  name: string;
  category: Category;
  /** Récord de catálogo (ejemplo). TODO: el récord real de los juegos con motor está en Supabase. */
  record: string;
  badge?: Badge;
  difficulty: Difficulty;
  players: Players;
  duration: Duration;
  rating: number;
  votes: string;
  plays: string;
  popularity: number;
  releasedAt: string; // ISO
  tagline: string;
  /** Versión corta del tagline para móvil. */
  taglineShort?: string;
  description: string;
  /** Motor real del juego. Sin él, la pantalla de juego usa el modo demo. */
  engine?: EngineKey;
  /** Textos de controles. Por defecto, `defaultControls`. */
  controls?: GameControls;
};

export type GameControls = {
  /** Filas del recuadro "CONTROLES" (pantalla de juego y ficha). */
  desktop: { keys: string[]; label: string }[];
  /** Líneas cortas del recuadro "CONTROLES" de la pantalla de juego. */
  hud: string[];
  /** Frase de controles táctiles de la ficha en móvil. */
  touch: string;
  /** Consejo de la pantalla de carga. */
  tip: string;
  /** Botones visibles de la cruceta táctil (▲▼ y "B"). */
  pad: { vertical: boolean; b: boolean };
};

// TODO: los controles vendrán de la API junto con el resto del catálogo.
export const defaultControls: GameControls = {
  desktop: [
    { keys: ["←", "↑", "↓", "→"], label: "Mover la nave" },
    { keys: ["ESPACIO"], label: "Disparar" },
    { keys: ["X", "P"], label: "Escudo · Pausa" },
  ],
  hud: ["← ↑ → ↓ mover", "ESPACIO disparar", "X escudo · P pausa"],
  touch: "Táctil: D-pad para mover, A disparar, B escudo.",
  tip: "Consejo: el escudo (X) se recarga recogiendo chatarra.",
  pad: { vertical: true, b: true },
};

export const getControls = (game: Game) => game.controls ?? defaultControls;

const HOT: Badge = { label: "HOT", color: "#FF2E88" };
const NEW: Badge = { label: "NUEVO", color: "#39FF14" };
const REC: Badge = { label: "RÉCORD", color: "#FFD60A" };

export const games: Game[] = [
  {
    slug: "cometa-loca",
    name: "Cometa Loca",
    category: "Shooter",
    // TODO: `record` es dato de catálogo de ejemplo; el récord real está en Supabase (lib/leaderboard.ts).
    record: "12.480",
    engine: "cometa-loca",
    badge: HOT,
    difficulty: "Media",
    players: "1 jugador",
    duration: "< 3 min",
    rating: 4.8,
    votes: "8.912",
    plays: "2,4M",
    popularity: 100,
    releasedAt: "2026-03-02",
    tagline:
      "Esquiva lluvia de asteroides, recoge chatarra espacial y encadena combos hasta que la nave no aguante más. Partidas de 3 minutos.",
    taglineShort: "Esquiva asteroides, encadena combos. Partidas de 3 minutos.",
    description:
      "Un cometa se partió en mil pedazos y todos vienen hacia tu nave. Cada ola acelera el ritmo; cada fragmento de chatarra recogido sube el multiplicador y carga el escudo. Pierdes una vida por impacto: tienes tres. Aguanta seis olas y ganas.",
    controls: {
      desktop: [
        { keys: ["←", "↑", "↓", "→"], label: "Mover la nave (o W A S D)" },
        { keys: ["ESPACIO"], label: "Disparar (mantener)" },
        { keys: ["X", "P"], label: "Escudo · Pausa" },
      ],
      hud: ["← ↑ ↓ → · WASD mover", "ESPACIO disparar", "X escudo · P pausa"],
      touch: "Táctil: cruceta para mover, mantén A para disparar, B escudo.",
      tip: "Consejo: el escudo (X) se recarga recogiendo chatarra.",
      pad: { vertical: true, b: true },
    },
  },
  {
    slug: "salto-pixel",
    name: "Salto Pixel",
    category: "Plataformas",
    // TODO: `record` es dato de catálogo de ejemplo; el récord real está en Supabase (lib/leaderboard.ts).
    record: "8.640",
    engine: "salto-pixel",
    badge: NEW,
    difficulty: "Fácil",
    players: "1 jugador",
    duration: "< 3 min",
    rating: 4.5,
    votes: "2.140",
    plays: "310K",
    popularity: 88,
    releasedAt: "2026-10-28",
    tagline: "Salta, rebota y no mires abajo.",
    description:
      "Un pixel perdido intenta volver a su pantalla. Rebota solo de plataforma en plataforma: unas se desmoronan, otras son resortes, y hay monedas escondidas en cada rincón. Sube cinco tramos con tres vidas; si caes por debajo de la pantalla, pierdes una.",
    controls: {
      desktop: [
        { keys: ["←", "→", "A", "D"], label: "Moverse (mantener)" },
        { keys: ["ESPACIO"], label: "Salto extra (uno en el aire)" },
        { keys: ["P"], label: "Pausa" },
      ],
      hud: ["← → · A D mover", "ESPACIO salto extra", "P pausa"],
      touch: "Táctil: ◀ ▶ para moverte, A para el salto extra.",
      tip: "Consejo: las plataformas que se desmoronan solo aguantan un rebote.",
      pad: { vertical: false, b: false },
    },
  },
  {
    slug: "bloques-bravos",
    name: "Bloques Bravos",
    category: "Puzzle",
    // TODO: `record` es dato de catálogo de ejemplo; el récord real está en Supabase (lib/leaderboard.ts).
    record: "456.900",
    engine: "bloques-bravos",
    difficulty: "Media",
    players: "1 jugador",
    duration: "3–10 min",
    rating: 4.6,
    votes: "5.031",
    plays: "1,1M",
    popularity: 92,
    releasedAt: "2025-11-12",
    tagline: "Encaja piezas antes de que se enfaden.",
    description:
      "Ocho piezas caen sin parar, y una es la tuerca: un anillo con un hueco que no se rellena. Completa líneas para limpiarlas; cada 10 líneas sube el nivel y todo cae más rápido.",
    controls: {
      desktop: [
        { keys: ["←", "→", "↓"], label: "Mover · bajar rápido" },
        { keys: ["↑", "X", "P"], label: "Rotar · Pausa" },
        { keys: ["ESPACIO"], label: "Caída instantánea" },
      ],
      hud: ["← → mover · ↓ bajar", "↑ X rotar", "ESPACIO caer · P pausa"],
      touch: "Táctil: ◀ ▶ mover, ▲ rotar, ▼ bajar, A caída instantánea.",
      tip: "Consejo: el hueco de la tuerca no se rellena; colócala donde no tape una línea.",
      pad: { vertical: true, b: false },
    },
  },
  {
    slug: "turbo-taco",
    name: "Turbo Taco",
    category: "Carreras",
    record: "02:14.37",
    badge: HOT,
    difficulty: "Media",
    players: "2 jugadores",
    duration: "< 3 min",
    rating: 4.7,
    votes: "4.410",
    plays: "980K",
    popularity: 95,
    releasedAt: "2026-06-18",
    tagline: "Carreras callejeras a toda salsa.",
    description:
      "Derrapa por las calles de la ciudad en un carrito de tacos con turbo. Atajos, picante extra y rivales sin escrúpulos.",
  },
  {
    slug: "puno-neon",
    name: "Puño Neón",
    category: "Lucha",
    record: "312.000",
    difficulty: "Difícil",
    players: "2 jugadores",
    duration: "3–10 min",
    rating: 4.4,
    votes: "3.287",
    plays: "640K",
    popularity: 80,
    releasedAt: "2026-01-20",
    tagline: "Combos de luz en la azotea.",
    description:
      "Luchadores de neón se enfrentan bajo la lluvia. Aprende combos, bloquea a tiempo y remata con el especial.",
  },
  {
    slug: "ladrillazo",
    name: "Ladrillazo",
    category: "Clásicos",
    // TODO: `record` es dato de catálogo de ejemplo; el récord real está en Supabase (lib/leaderboard.ts).
    record: "1.380",
    engine: "ladrillazo",
    badge: REC,
    difficulty: "Media",
    players: "1 jugador",
    duration: "3–10 min",
    rating: 4.7,
    votes: "6.902",
    plays: "1,8M",
    popularity: 90,
    releasedAt: "2025-08-05",
    tagline: "Rompe el muro, salva la pelota.",
    description:
      "El clásico de paleta y ladrillos en tres niveles: el muro, la pirámide y el ajedrez. En cada nivel la pelota va más rápido, y solo tienes 3 vidas para romperlo todo.",
    controls: {
      desktop: [
        { keys: ["←", "→", "A", "D"], label: "Mover la paleta (o el ratón)" },
        { keys: ["ESPACIO"], label: "Lanzar · continuar" },
        { keys: ["P"], label: "Pausa" },
      ],
      hud: [
        "← → · A D mover",
        "RATÓN mover · CLIC lanzar",
        "ESPACIO lanzar · P pausa",
      ],
      touch: "Táctil: ◀ ▶ o arrastra para mover, A o toca para lanzar.",
      tip: "Consejo: el borde de la paleta desvía más la pelota.",
      pad: { vertical: false, b: false },
    },
  },
  {
    slug: "la-culebrita",
    name: "La Culebrita",
    category: "Clásicos",
    // TODO: `record` es dato de catálogo de ejemplo; el récord real está en Supabase (lib/leaderboard.ts).
    record: "4.820",
    engine: "la-culebrita",
    badge: NEW,
    difficulty: "Media",
    players: "1 jugador",
    duration: "3–10 min",
    rating: 4.5,
    votes: "214",
    plays: "8K",
    popularity: 74,
    releasedAt: "2026-12-02",
    tagline: "Come, crece y no te muerdas la cola.",
    taglineShort: "Come y crece.",
    description:
      "Una culebrita de neón con hambre de sobra. Cada fruta la alarga y, cada 10, sube el nivel y corre más; entonces aparece una fruta dorada que solo dura 5 segundos. Si chocas con la pared o con tu cola, se acabó; si llenas todo el tablero, ganas.",
    controls: {
      desktop: [
        { keys: ["←", "↑", "↓", "→"], label: "Girar (o W A S D)" },
        { keys: ["ESPACIO"], label: "Acelerar (mantener)" },
        { keys: ["P"], label: "Pausa" },
      ],
      hud: ["← ↑ ↓ → · WASD girar", "ESPACIO acelerar", "P pausa"],
      touch: "Táctil: cruceta para girar, mantén A para acelerar.",
      tip: "Consejo: la fruta dorada dura 5 segundos; no te la juegues contra la pared.",
      pad: { vertical: true, b: false },
    },
  },
  {
    slug: "rana-turbo",
    name: "Rana Turbo",
    category: "Clásicos",
    record: "58.300",
    badge: NEW,
    difficulty: "Fácil",
    players: "1 jugador",
    duration: "< 3 min",
    rating: 4.2,
    votes: "980",
    plays: "120K",
    popularity: 70,
    releasedAt: "2026-11-01",
    tagline: "Cruza la autopista sin ser panqueque.",
    description:
      "Una rana con prisa cruza carriles, ríos y troncos. Cada cruce sube la velocidad del tráfico.",
  },
  {
    slug: "galaxia-chicle",
    name: "Galaxia Chicle",
    category: "Shooter",
    record: "204.880",
    difficulty: "Media",
    players: "1 jugador",
    duration: "3–10 min",
    rating: 4.3,
    votes: "1.760",
    plays: "410K",
    popularity: 84,
    releasedAt: "2026-02-14",
    tagline: "Invasores dulces, disparos pegajosos.",
    description:
      "Oleadas de alienígenas de chicle descienden en formación. Revienta burbujas para conseguir mejoras de disparo.",
  },
  {
    slug: "mina-magica",
    name: "Mina Mágica",
    category: "Puzzle",
    record: "77.150",
    badge: NEW,
    difficulty: "Difícil",
    players: "1 jugador",
    duration: "> 10 min",
    rating: 4.1,
    votes: "640",
    plays: "88K",
    popularity: 60,
    releasedAt: "2026-10-30",
    tagline: "Excava gemas, esquiva rocas.",
    description:
      "Cava túneles, empuja rocas y recoge gemas antes de que el derrumbe te alcance. 40 niveles de lógica subterránea.",
  },
  {
    slug: "dino-derrape",
    name: "Dino Derrape",
    category: "Carreras",
    record: "01:58.02",
    difficulty: "Fácil",
    players: "4 jugadores",
    duration: "< 3 min",
    rating: 4.0,
    votes: "1.120",
    plays: "230K",
    popularity: 66,
    releasedAt: "2026-05-09",
    tagline: "Karts jurásicos para toda la familia.",
    description:
      "Dinosaurios al volante en circuitos prehistóricos. Hasta cuatro jugadores en pantalla compartida.",
  },
  {
    slug: "fantasmin",
    name: "Fantasmín",
    category: "Plataformas",
    record: "133.400",
    difficulty: "Media",
    players: "1 jugador",
    duration: "3–10 min",
    rating: 4.4,
    votes: "1.980",
    plays: "350K",
    popularity: 74,
    releasedAt: "2026-04-01",
    tagline: "Atraviesa paredes, no lámparas.",
    description:
      "Un fantasma tímido recorre una mansión encantada. Vuélvete intangible para cruzar muros, pero evita la luz.",
  },
  {
    slug: "robo-rumba",
    name: "Robo Rumba",
    category: "Lucha",
    record: "189.920",
    difficulty: "Difícil",
    players: "2 jugadores",
    duration: "< 3 min",
    rating: 4.2,
    votes: "1.410",
    plays: "270K",
    popularity: 72,
    releasedAt: "2026-07-22",
    tagline: "Robots que bailan a golpes.",
    description:
      "Robots de chatarra pelean al ritmo de la música. Golpea en el compás para cargar el super.",
  },
];

// El panel de controles de la ficha no puede pasar de 3 filas: su altura fija la de la
// columna de información y, con el tráiler 16:9, el ancho de las columnas (ver
// specs/003-instant-game-pages/research.md R5). Más filas desbordan la página a 1440 px.
if (process.env.NODE_ENV !== "production") {
  for (const g of games) {
    if ((g.controls?.desktop.length ?? 0) > 3)
      throw new Error(
        `${g.name}: el panel de controles admite como máximo 3 filas`,
      );
  }
}

export function getGame(slug: string) {
  return games.find((g) => g.slug === slug);
}

export function gamesByCategory(category: Category) {
  return games.filter((g) => g.category === category);
}

export const featuredGame = games[0];

// Selecciones editoriales de la Home (mismo orden que el diseño).
// TODO: sustituir por los endpoints de "populares" y "novedades".
const pick = (slugs: string[]) => slugs.map((s) => getGame(s)!);

export const popularGames = pick([
  "cometa-loca",
  "salto-pixel",
  "bloques-bravos",
  "turbo-taco",
]);

export const newReleases = pick([
  "puno-neon",
  "ladrillazo",
  "rana-turbo",
  "galaxia-chicle",
  "mina-magica",
  "dino-derrape",
]);

export const categories: { name: Category; color: string }[] = [
  { name: "Shooter", color: "#FF2E88" },
  { name: "Plataformas", color: "#00E5FF" },
  { name: "Puzzle", color: "#FFD60A" },
  { name: "Carreras", color: "#39FF14" },
  { name: "Lucha", color: "#FF3B3B" },
  { name: "Clásicos", color: "#A59FC7" },
];

// Conteos de catálogo completo (148 juegos) del diseño.
export const categoryCounts: Record<Category, number> = {
  Shooter: 24,
  Plataformas: 31,
  Puzzle: 27,
  Carreras: 18,
  Lucha: 12,
  Clásicos: 36,
};

export const CATALOG_TOTAL = 148;

export const difficulties: Difficulty[] = ["Fácil", "Media", "Difícil"];
export const playerOptions: Players[] = [
  "1 jugador",
  "2 jugadores",
  "4 jugadores",
];
export const durations: Duration[] = ["< 3 min", "3–10 min", "> 10 min"];

/**
 * Juegos que guardan puntuaciones reales: los que tienen motor. Debe coincidir con la tabla
 * `leaderboard_games` de Supabase (supabase/migrations/*_leaderboard.sql).
 */
export const acceptsScores = (game: Game) => game.engine !== undefined;

/** Color de la posición en rankings: oro, cian, rosa; resto apagado. */
export function positionColor(index: number) {
  return ["#FFD60A", "#00E5FF", "#FF2E88"][index] ?? "#A59FC7";
}

export const pad2 = (n: number) => String(n).padStart(2, "0");

// ---------- Rankings ----------

export type RankRow = {
  initials: string;
  name: string;
  game: string;
  score: string;
};

// TODO: sustituir por get_global_records (lib/leaderboard.ts) cuando el catálogo pase al backend.
// Hasta entonces, el "Top 5" de la portada es contenido de ejemplo.
export const top5: RankRow[] = [
  { initials: "LUZ", name: "luzbel.exe", game: "Robo Rumba", score: "742.110" },
  { initials: "MOX", name: "moxie", game: "Bloques Bravos", score: "456.900" },
  { initials: "ZEP", name: "zeppo_77", game: "Puño Neón", score: "312.000" },
  {
    initials: "NIA",
    name: "nia.pix",
    game: "Galaxia Chicle",
    score: "204.880",
  },
  // Cometa Loca: cota 17.550 (leaderboard_games); una partida real no pasa de unos 16.870.
  {
    initials: "KAI",
    name: "kaiser_88",
    game: "Cometa Loca",
    score: "15.880",
  },
];

// TODO: el jugador llegará con las cuentas; por ahora solo lo usa la navegación.
export const currentPlayer = {
  handle: "pixel_pao",
  coins: "2.450",
};

export const achievements = [
  {
    icon: "★",
    name: "Primer despegue",
    desc: "Completa la ola 1",
    locked: false,
  },
  {
    icon: "x10",
    name: "Combo loco",
    desc: "Encadena 10 fragmentos",
    locked: false,
  },
  {
    icon: "◆",
    name: "Intocable",
    desc: "Ola 5 sin perder vidas",
    locked: true,
  },
  { icon: "∞", name: "Leyenda", desc: "Supera 15.000 pts", locked: true },
];

// ---------- Torneo ----------

export const tournament = {
  name: "Copa Ladrillazo de Otoño",
  shortName: "Copa Ladrillazo",
  entrants: "1.204",
  prize: "50.000 monedas e insignia exclusiva",
  endsAt: "2026-11-30T23:59:59-05:00",
};
