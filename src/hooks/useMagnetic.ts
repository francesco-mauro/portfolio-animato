/**
 * useMagnetic.ts
 * I bottoni magnetici: ogni elemento con l'attributo data-magnetic si sposta un poco
 * verso il mouse quando il mouse gli arriva vicino (entro RANGE pixel dal suo bordo),
 * e torna al suo posto quando il mouse si allontana. Si muove solo il più vicino al
 * mouse, così due bottoni vicini non si vanno incontro, e si ferma MIN_GAP pixel prima
 * di un altro bottone magnetico, così non lo copre nemmeno dove sono vicinissimi.
 * Come gli altri hook che muovono qualcosa, scrive solo le variabili CSS --mag-x e
 * --mag-y sull'elemento: lo spostamento lo fa il CSS con la proprietà translate
 * (styles/global.css), che si somma a un eventuale transform senza toccarlo.
 * Un solo ascoltatore per tutta la pagina e un solo calcolo per fotogramma.
 *
 * @param enabled false per spegnerlo (modalità Off o schermo touch): le variabili
 *                vengono tolte e i bottoni tornano fermi al loro posto.
 */
import { useEffect } from 'react'

/** Fin dove arriva il magnete, in pixel dal bordo del bottone. */
const RANGE = 60
/** Quanta parte della distanza dal centro il bottone percorre verso il mouse. */
const STRENGTH = 0.3
/** Lo spostamento più grande, in pixel, per non far scappare il bottone dal suo posto. */
const MAX_SHIFT = 12

/**
 * Lo spostamento di un bottone dato il suo riquadro e il mouse: zero fuori dal raggio,
 * dentro una frazione della distanza dal centro, al massimo MAX_SHIFT per asse.
 * Il riquadro va misurato senza lo spostamento già applicato, altrimenti il bottone
 * inseguirebbe sé stesso.
 */
type Rect = { left: number; top: number; width: number; height: number }

/** Quanto il mouse è lontano dal bordo del bottone, in pixel; 0 se ci sta sopra. */
export function distanceFromEdge(rect: Rect, x: number, y: number) {
  const outsideX = Math.max(rect.left - x, 0, x - (rect.left + rect.width))
  const outsideY = Math.max(rect.top - y, 0, y - (rect.top + rect.height))
  return Math.hypot(outsideX, outsideY)
}

export function magneticShift(rect: Rect, x: number, y: number) {
  if (distanceFromEdge(rect, x, y) > RANGE) return { x: 0, y: 0 }
  const clamp = (v: number) => Math.max(-MAX_SHIFT, Math.min(MAX_SHIFT, v))
  return {
    x: clamp((x - (rect.left + rect.width / 2)) * STRENGTH),
    y: clamp((y - (rect.top + rect.height / 2)) * STRENGTH),
  }
}

/** Lo spazio che resta sempre tra un bottone che si sposta e un altro bottone magnetico. */
const MIN_GAP = 4

/**
 * Accorcia lo spostamento perché il bottone non arrivi a meno di MIN_GAP pixel da un
 * altro bottone: serve dove i bottoni stanno più vicini di MAX_SHIFT (GitHub e LinkedIn
 * nei Contatti, a 10 px). Guarda solo i vicini che stanno di fianco (per x) o sopra e
 * sotto (per y), cioè quelli che lo spostamento su quell'asse potrebbe toccare.
 */
export function limitByNeighbours(rect: Rect, shift: { x: number; y: number }, others: Rect[]) {
  let { x, y } = shift
  const right = rect.left + rect.width
  const bottom = rect.top + rect.height
  for (const o of others) {
    const oRight = o.left + o.width
    const oBottom = o.top + o.height
    const sameRow = o.top < bottom && oBottom > rect.top
    const sameColumn = o.left < right && oRight > rect.left
    if (sameRow && x > 0 && o.left >= right) x = Math.min(x, Math.max(0, o.left - right - MIN_GAP))
    if (sameRow && x < 0 && oRight <= rect.left) x = Math.max(x, -Math.max(0, rect.left - oRight - MIN_GAP))
    if (sameColumn && y > 0 && o.top >= bottom) y = Math.min(y, Math.max(0, o.top - bottom - MIN_GAP))
    if (sameColumn && y < 0 && oBottom <= rect.top) y = Math.max(y, -Math.max(0, rect.top - oBottom - MIN_GAP))
  }
  return { x, y }
}

export function useMagnetic(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return

    const pointer = { x: -1e6, y: -1e6 }
    const raf = { id: 0 }

    const update = () => {
      raf.id = 0
      const buttons = [...document.querySelectorAll<HTMLElement>('[data-magnetic]')].map((el) => {
        const box = el.getBoundingClientRect()
        // Il riquadro misurato contiene già lo spostamento di adesso, anche a metà
        // transizione: lo si legge dallo stile calcolato («12px 4px» o «none») e si toglie.
        const [tx = '0', ty = '0'] = getComputedStyle(el).translate.split(' ')
        const current = { x: parseFloat(tx) || 0, y: parseFloat(ty) || 0 }
        const rect = { left: box.left - current.x, top: box.top - current.y, width: box.width, height: box.height }
        return { el, rect, distance: distanceFromEdge(rect, pointer.x, pointer.y) }
      })
      // Si muove solo il bottone più vicino al mouse: due bottoni vicini che andassero
      // tutti e due verso un mouse in mezzo si coprirebbero (GitHub e LinkedIn nei
      // Contatti stanno a 10 px, e ciascuno si sposta fino a 12).
      const nearest = buttons.reduce<(typeof buttons)[number] | null>(
        (best, b) => (b.distance <= RANGE && (!best || b.distance < best.distance) ? b : best),
        null,
      )
      const others = buttons.filter((b) => b !== nearest).map((b) => b.rect)
      buttons.forEach(({ el, rect }) => {
        const shift =
          el === nearest?.el ? limitByNeighbours(rect, magneticShift(rect, pointer.x, pointer.y), others) : { x: 0, y: 0 }
        el.style.setProperty('--mag-x', `${shift.x}px`)
        el.style.setProperty('--mag-y', `${shift.y}px`)
      })
    }

    const schedule = () => {
      if (!raf.id) raf.id = requestAnimationFrame(update)
    }
    const onMove = (event: PointerEvent) => {
      pointer.x = event.clientX
      pointer.y = event.clientY
      schedule()
    }
    // Con lo scroll il bottone passa sotto un mouse fermo: si ricalcola anche lì.
    window.addEventListener('pointermove', onMove)
    window.addEventListener('scroll', schedule, { passive: true })

    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('scroll', schedule)
      cancelAnimationFrame(raf.id)
      document.querySelectorAll<HTMLElement>('[data-magnetic]').forEach((el) => {
        el.style.removeProperty('--mag-x')
        el.style.removeProperty('--mag-y')
      })
    }
  }, [enabled])
}
