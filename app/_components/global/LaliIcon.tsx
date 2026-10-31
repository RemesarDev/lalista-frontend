import type { SVGProps } from 'react';

type Variante = 'color' | 'linea';

interface LaliIconProps extends SVGProps<SVGSVGElement> {
  /**
   * - `color` (por defecto): cuaderno violeta con contorno y sombra negros,
   *   igual que el logo.
   * - `linea`: solo el contorno, en el color del texto (`currentColor`). Es la
   *   versión "inactiva" de la barra de navegación (gris, como los otros
   *   íconos) y la que va sobre fondos de color, por ejemplo en un botón.
   */
  variante?: Variante;
}

/**
 * Lali, la mascota de LALIsta, como ícono vectorial. Representa "Mi lista".
 *
 * Está dibujado en SVG a partir del logo para que se vea nítido a cualquier
 * tamaño y sin fondo: los PNG de /public (icon-192x192, lali-triste) tienen
 * fondo y a 24px se ven borrosos.
 *
 * Se usa como los íconos de Phosphor: el tamaño va por `className`
 * (`w-6 h-6`) o por `width`/`height`; sin nada, mide 1em, como ellos.
 * El violeta sale de --color-primary-400, el mismo del header.
 */
export function LaliIcon({ variante = 'color', width = '1em', height = '1em', ...props }: LaliIconProps) {
  const enColor = variante === 'color';
  const trazo = enColor ? '#111111' : 'currentColor';
  // En línea el trazo es un poco más grueso para igualar el peso de los
  // íconos de Phosphor que tiene al lado.
  const grosor = enColor ? 9 : 11;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      // Recortado al dibujo (no al cuadrado de 256 de Phosphor): el cuaderno
      // es angosto y así ocupa todo el alto del ícono.
      viewBox="41 15 176 235"
      width={width}
      height={height}
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {/* Sombra: el mismo cuaderno corrido hacia abajo a la izquierda. En línea
          queda solo su borde izquierdo e inferior, para mantener el volumen. */}
      {enColor ? (
        <rect x="52" y="50" width="130" height="196" rx="14" fill={trazo} />
      ) : (
        <path
          d="M64 50 H64 Q52 50 52 62 V234 Q52 246 64 246 H170 Q182 246 182 236"
          fill="none"
          stroke={trazo}
          strokeWidth={grosor}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {/* Tapa */}
      <rect
        x="64"
        y="38"
        width="130"
        height="198"
        rx="14"
        style={{ fill: enColor ? 'var(--color-primary-400)' : 'none' }}
        stroke={trazo}
        strokeWidth={grosor}
      />

      <g fill="none" stroke={trazo} strokeWidth={grosor} strokeLinecap="round" strokeLinejoin="round">
        {/* Anillos del espiral */}
        <path d="M88 56 A12 16 0 1 1 103 58" />
        <path d="M120 56 A12 16 0 1 1 135 58" />
        <path d="M152 56 A12 16 0 1 1 167 58" />

        {/* Anteojos: lentes, puente y patillas que salen de la tapa */}
        <circle cx="100" cy="146" r="24" />
        <circle cx="158" cy="146" r="24" />
        <path d="M124 140 Q129 131 134 140" />
        <path d="M50 146 H76" />
        <path d="M182 146 H208" />

        {/* Sonrisa */}
        <path d="M123 168 q6 9 12 0" />
      </g>

      {/* Pupilas, mirando hacia el centro */}
      <circle cx="106" cy="152" r="6" fill={trazo} />
      <circle cx="152" cy="152" r="6" fill={trazo} />
    </svg>
  );
}
