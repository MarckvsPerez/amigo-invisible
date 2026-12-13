/**
 * Fichas de los luchadores.
 *
 * Contenido de EJEMPLO: sustitúyelo por el de tus amigos.
 * - `id` es estable y enlaza la ficha con la base de datos: no lo cambies después de generar códigos.
 * - `image` apunta a un archivo de `public/` (jpg, png, webp o svg). Recomendado: 600x800, retrato.
 * - Marca con `isAdmin: true` a quien pueda lanzar el sorteo y la entrega.
 */

export type Stat = { label: string; value: number }; // value: 0..10

export type Character = {
  id: string;
  name: string;
  nickname: string;
  tagline: string;
  description: string;
  jokes: string[];
  giftIdeas: string[];
  image: string;
  /** Color principal de la ficha (hex). */
  color: string;
  stats: Stat[];
  isAdmin?: boolean;
};

export const characters: Character[] = [
  {
    id: "marc",
    name: "Marc",
    nickname: "El Organizador",
    tagline: "«Ya os mando el enlace por el grupo»",
    description:
      "Maestro del Excel y de los recordatorios a las 23:59. Ha montado esta web en lugar de comprar los regalos con tiempo.",
    jokes: [
      "Lleva desde octubre preguntando el presupuesto.",
      "Su especial: el combo «¿quién falta por pagar?».",
    ],
    giftIdeas: ["Taza «Yo lo organicé»", "Calcetines con estampado absurdo", "Un juego de mesa"],
    image: "/characters/marc.svg",
    color: "#ff3b30",
    stats: [
      { label: "Puntualidad", value: 9 },
      { label: "Paciencia", value: 4 },
      { label: "Nivel de friki", value: 10 },
    ],
    isAdmin: true,
  },
  {
    id: "laura",
    name: "Laura",
    nickname: "La Crítica",
    tagline: "«Esto ya lo tenía»",
    description:
      "Detecta un regalo de última hora a diez metros. Si no le gusta, lo sabrás por su cara antes que por sus palabras.",
    jokes: ["Devuelve regalos con ticket regalo como deporte olímpico.", "Su golpe final: la ceja levantada."],
    giftIdeas: ["Una planta difícil de matar", "Libro de su autora favorita", "Velas aromáticas"],
    image: "/characters/laura.svg",
    color: "#ff9f0a",
    stats: [
      { label: "Exigencia", value: 10 },
      { label: "Sinceridad", value: 9 },
      { label: "Paciencia", value: 3 },
    ],
  },
  {
    id: "javi",
    name: "Javi",
    nickname: "El Último Minuto",
    tagline: "«Tranquilos, que llego»",
    description:
      "Compra los regalos de camino a la cena. Domina la técnica secreta del envoltorio con papel de periódico.",
    jokes: ["Su combo: llegar tarde + traer patatas.", "Cree que el 24 de diciembre es el día 26."],
    giftIdeas: ["Un reloj (por si acaso)", "Agenda", "Altavoz bluetooth"],
    image: "/characters/javi.svg",
    color: "#30d158",
    stats: [
      { label: "Puntualidad", value: 1 },
      { label: "Carisma", value: 9 },
      { label: "Improvisación", value: 10 },
    ],
  },
  {
    id: "nuria",
    name: "Núria",
    nickname: "La Estratega",
    tagline: "«Tengo una lista»",
    description:
      "Tiene una hoja de cálculo para cada cumpleaños desde 2014. Nunca pierde a los juegos de mesa (nunca).",
    jokes: ["Ha calculado la probabilidad de que le toques tú.", "Su golpe especial: el «te lo dije»."],
    giftIdeas: ["Puzzle de 1000 piezas", "Juego de estrategia", "Cuaderno bonito"],
    image: "/characters/nuria.svg",
    color: "#0a84ff",
    stats: [
      { label: "Estrategia", value: 10 },
      { label: "Competitividad", value: 10 },
      { label: "Humildad", value: 2 },
    ],
  },
  {
    id: "pau",
    name: "Pau",
    nickname: "El Chef",
    tagline: "«Esto con un poco de sal...»",
    description:
      "Convierte cualquier quedada en una cena de cinco platos. Opina de tu tortilla aunque no le preguntes.",
    jokes: ["Lleva su propio cuchillo a las barbacoas.", "Su ataque final: el aceite de trufa."],
    giftIdeas: ["Especias raras", "Delantal", "Libro de recetas"],
    image: "/characters/pau.svg",
    color: "#bf5af2",
    stats: [
      { label: "Cocina", value: 10 },
      { label: "Modestia", value: 2 },
      { label: "Hambre", value: 9 },
    ],
  },
  {
    id: "sara",
    name: "Sara",
    nickname: "La Viajera",
    tagline: "«Este finde me voy a...»",
    description:
      "Ha estado en más países que en cenas del grupo. Siempre trae un imán de recuerdo, aunque nadie tenga nevera libre.",
    jokes: ["Responde al grupo con tres días de desfase horario.", "Su combo: escala + retraso + selfie."],
    giftIdeas: ["Organizador de maleta", "Guía de viaje", "Adaptador universal"],
    image: "/characters/sara.svg",
    color: "#64d2ff",
    stats: [
      { label: "Kilómetros", value: 10 },
      { label: "Cobertura", value: 2 },
      { label: "Buen rollo", value: 9 },
    ],
  },
];

export type PublicCharacter = Omit<Character, "isAdmin">;

export function getCharacter(id: string): Character | undefined {
  return characters.find((c) => c.id === id);
}

export function isAdminCharacter(id: string): boolean {
  return getCharacter(id)?.isAdmin === true;
}

export function toPublicCharacter(character: Character): PublicCharacter {
  const { isAdmin: _isAdmin, ...rest } = character;
  return rest;
}

export const characterIds = characters.map((c) => c.id);
