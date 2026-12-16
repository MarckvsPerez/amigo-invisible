/**
 * Fichas de los participantes.
 *
 * - `id` es estable y enlaza la ficha con la base de datos: no lo cambies después de generar códigos.
 * - `image` apunta a un archivo de `public/` (jpg, png, webp o svg). Mejor en vertical (3:4).
 * - `focus` dice dónde está la cara en la foto (en % del ancho y del alto) y cuánto acercarla
 *   en las miniaturas. Sin `focus` se centra la parte de arriba.
 * - Marca con `isAdmin: true` a quien pueda lanzar el sorteo y la entrega.
 */

export type Character = {
  id: string;
  name: string;
  image: string;
  /** Color principal de la ficha (hex). */
  color: string;
  /** Posición de la cara (0-100 %) y zoom de las miniaturas (1 = sin zoom). */
  focus?: { x: number; y: number; zoom?: number };
  isAdmin?: boolean;
};

export const characters: Character[] = [
  {
    id: "marc",
    name: "Marc",
    image: "/characters/marc.jpg",
    color: "#ff3b30",
    focus: { x: 50, y: 26, zoom: 2.2 },
    isAdmin: true,
  },
  {
    id: "adri",
    name: "Adri",
    image: "/characters/adri.jpg",
    color: "#ff9f0a",
    focus: { x: 33, y: 55 },
  },
  {
    id: "alejandro-moreno",
    name: "Alejandro Moreno",
    image: "/characters/alejandro-moreno.jpg",
    color: "#ffd60a",
    focus: { x: 46, y: 13, zoom: 2.4 },
  },
  {
    id: "angel",
    name: "Ángel",
    image: "/characters/angel.webp",
    color: "#30d158",
    focus: { x: 50, y: 47, zoom: 2.8 },
  },
  {
    id: "claudia",
    name: "Claudia",
    image: "/characters/claudia.jpg",
    color: "#7c83ff",
    focus: { x: 50, y: 36, zoom: 1.6 },
  },
  {
    id: "dani",
    name: "Dani",
    image: "/characters/dani.jpg",
    color: "#64d2ff",
    focus: { x: 46, y: 35, zoom: 1.9 },
  },
  {
    id: "ivan",
    name: "Iván",
    image: "/characters/ivan.webp",
    color: "#0a84ff",
    focus: { x: 42, y: 36 },
  },
  {
    id: "javi",
    name: "Javi",
    image: "/characters/javi.png",
    color: "#bf5af2",
    focus: { x: 16, y: 31, zoom: 3.2 },
  },
  {
    id: "neila",
    name: "Neila",
    image: "/characters/neila.webp",
    color: "#ff8fd8",
    focus: { x: 52, y: 23, zoom: 3 },
  },
  {
    id: "paulix",
    name: "Paulix",
    image: "/characters/paulix.jpg",
    color: "#d1d5db",
    focus: { x: 41, y: 43, zoom: 2.6 },
  },
  {
    id: "pipo",
    name: "Pipo",
    image: "/characters/pipo.jpg",
    color: "#ff375f",
    focus: { x: 54, y: 39 },
  },
  {
    id: "prieto",
    name: "Prieto",
    image: "/characters/prieto.jpg",
    color: "#d4a373",
    focus: { x: 52, y: 43, zoom: 3.2 },
  },
  {
    id: "raul",
    name: "Raúl",
    image: "/characters/raul.jpg",
    color: "#66d4cf",
    focus: { x: 50, y: 18, zoom: 1.9 },
  },
  {
    id: "sergio",
    name: "Sergio",
    image: "/characters/sergio.jpg",
    color: "#a3e635",
    focus: { x: 41, y: 19, zoom: 3.2 },
  },
  {
    id: "toro",
    name: "Toro",
    image: "/characters/toro.jpg",
    color: "#ff6b35",
    focus: { x: 33, y: 18, zoom: 2.2 },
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
