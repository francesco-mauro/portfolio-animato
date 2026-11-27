/**
 * useMagnetic.ts
 * I bottoni magnetici: ogni elemento con l'attributo data-magnetic si sposta un poco
 * verso il mouse quando il mouse gli arriva vicino (entro RANGE pixel dal suo bordo),
 * e torna al suo posto quando il mouse si allontana.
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
export function magneticShift(rect: { left: number; top: number; width: number; height: number }, x: number, y: number) {
  const outsideX = Math.max(rect.left - x, 0, x - (rect.left + rect.width))
  const outsideY = Math.max(rect.top - y, 0, y - (rect.top + rect.height))
  if (Math.hypot(outsideX, outsideY) > RANGE) return { x: 0, y: 0 }
  const clamp = (v: number) => Math.max(-MAX_SHIFT, Math.min(MAX_SHIFT, v))
  return {
    x: clamp((x - (rect.left + rect.width / 2)) * STRENGTH),
    y: clamp((y - (rect.top + rect.height / 2)) * STRENGTH),
  }
}

export function useMagnetic(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return

    const pointer = { x: -1e6, y: -1e6 }
    const raf = { id: 0 }

    const update = () => {
      raf.id = 0
      document.querySelectorAll<HTMLElement>('[data-magnetic]').forEach((el) => {
        const box = el.getBoundingClientRect()
        // Il riquadro misurato contiene già lo spostamento di adesso, anche a metà
        // transizione: lo si legge dallo stile calcolato («12px 4px» o «none») e si toglie.
        const [tx = '0', ty = '0'] = getComputedStyle(el).translate.split(' ')
        const current = { x: parseFloat(tx) || 0, y: parseFloat(ty) || 0 }
        const rect = { left: box.left - current.x, top: box.top - current.y, width: box.width, height: box.height }
        const shift = magneticShift(rect, pointer.x, pointer.y)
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
