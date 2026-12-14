import Image from "next/image";
import type { PublicCharacter } from "@/content/characters";

const DEFAULT_FOCUS = { x: 50, y: 25, zoom: 1 };
/** Dónde queremos la cara dentro de la miniatura (fracción del ancho y del alto). */
const FACE_TARGET = { x: 0.5, y: 0.38 };

/**
 * Desplazamiento (fracción de la caja) que lleva la cara de `face` a `target` tras escalar `zoom`
 * alrededor de la propia cara, limitado para que la foto no deje bordes vacíos.
 * Tras el zoom la foto cubre [face - face·zoom, face + (1 - face)·zoom]; para seguir cubriendo
 * [0, 1] el desplazamiento tiene que quedar entre -(1 - face)·(zoom - 1) y face·(zoom - 1).
 */
function shiftTowards(face: number, target: number, zoom: number): number {
  const min = -(1 - face) * (zoom - 1);
  const max = face * (zoom - 1);
  return Math.min(max, Math.max(min, target - face));
}

/**
 * Foto de un participante que rellena su contenedor (que debe ser `relative` y `overflow-hidden`).
 * Encuadra la cara según `focus`; con `zoomed` además la acerca y la recoloca en el mismo sitio
 * para todas las miniaturas (centrada y algo por encima de la mitad), sin cortar la cabeza aunque
 * en la foto original esté pegada al borde.
 */
export function CharacterPhoto({
  character,
  alt = "",
  sizes,
  zoomed = false,
  priority = false,
  className = "",
}: {
  character: PublicCharacter;
  alt?: string;
  sizes: string;
  zoomed?: boolean;
  priority?: boolean;
  className?: string;
}) {
  const { x, y, zoom = 1 } = { ...DEFAULT_FOCUS, ...character.focus };
  // Con object-position p% el punto p% de la imagen cae en el p% de la caja,
  // así que usar el mismo punto como origen del zoom acerca justo la cara.
  const origin = `${x}% ${y}%`;
  const scale = zoomed ? zoom : 1;
  const dx = shiftTowards(x / 100, FACE_TARGET.x, scale) * 100;
  const dy = shiftTowards(y / 100, FACE_TARGET.y, scale) * 100;

  return (
    <span
      className="absolute inset-0 block"
      style={
        scale !== 1 ? { transform: `translate(${dx}%, ${dy}%) scale(${scale})`, transformOrigin: origin } : undefined
      }
    >
      <Image
        src={character.image}
        alt={alt}
        fill
        priority={priority}
        sizes={sizes}
        unoptimized={character.image.endsWith(".svg")}
        className={`object-cover ${className}`}
        style={{ objectPosition: origin }}
      />
    </span>
  );
}
