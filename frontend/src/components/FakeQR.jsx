import { useI18n } from '../i18n.jsx'

// QR FALSO para la demo: dibuja un patrón fijo a partir del código de la cita.
// No codifica ningún dato y no sirve para pagar.

const SIZE = 25
const FINDER = 7

function seededRandom(seedText) {
  // hash FNV-1a + xorshift: el mismo código siempre da el mismo patrón
  let h = 2166136261
  for (let i = 0; i < seedText.length; i++) {
    h ^= seedText.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  let state = h >>> 0 || 1
  return () => {
    state ^= state << 13
    state ^= state >>> 17
    state ^= state << 5
    return ((state >>> 0) % 1000) / 1000
  }
}

function inFinder(x, y) {
  const corners = [
    [0, 0],
    [SIZE - FINDER, 0],
    [0, SIZE - FINDER],
  ]
  return corners.some(([cx, cy]) => x >= cx - 1 && x <= cx + FINDER && y >= cy - 1 && y <= cy + FINDER)
}

function Finder({ x, y }) {
  return (
    <g>
      <rect x={x} y={y} width={7} height={7} fill="#1a1a2e" />
      <rect x={x + 1} y={y + 1} width={5} height={5} fill="#fff" />
      <rect x={x + 2} y={y + 2} width={3} height={3} fill="#1a1a2e" />
    </g>
  )
}

export default function FakeQR({ code, size = 168 }) {
  const { t } = useI18n()
  const random = seededRandom(code)
  const cells = []
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const value = random()
      if (!inFinder(x, y) && value < 0.48) cells.push(<rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} />)
    }
  }

  return (
    <figure className="fake-qr">
      <svg
        width={size}
        height={size}
        viewBox={`-2 -2 ${SIZE + 4} ${SIZE + 4}`}
        role="img"
        aria-label={t('qr.aria')}
        shapeRendering="crispEdges"
      >
        <rect x={-2} y={-2} width={SIZE + 4} height={SIZE + 4} fill="#fff" />
        <g fill="#1a1a2e">{cells}</g>
        <Finder x={0} y={0} />
        <Finder x={SIZE - FINDER} y={0} />
        <Finder x={0} y={SIZE - FINDER} />
      </svg>
      <figcaption>{t('qr.caption')}</figcaption>
    </figure>
  )
}
