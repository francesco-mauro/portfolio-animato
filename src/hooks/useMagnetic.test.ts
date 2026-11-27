/**
 * useMagnetic.test.ts
 * I calcoli puri dei bottoni magnetici (hooks/useMagnetic.ts), senza browser:
 * quanto è lontano il mouse dal bordo, quanto si sposta il bottone, e il limite che
 * lo ferma prima di un bottone vicino. Il comportamento nella pagina vera lo prova
 * tests/magnetic.spec.ts con Playwright.
 */
import { describe, expect, it } from 'vitest'
import { distanceFromEdge, limitByNeighbours, magneticShift } from './useMagnetic.ts'

// Un bottone di 80 × 40 in alto a sinistra a (100, 100): centro in (140, 120).
const button = { left: 100, top: 100, width: 80, height: 40 }

describe('distanceFromEdge', () => {
  it('vale 0 col mouse sopra il bottone', () => {
    expect(distanceFromEdge(button, 140, 120)).toBe(0)
  })
  it('misura dal bordo, non dal centro', () => {
    expect(distanceFromEdge(button, 200, 120)).toBe(20)
    expect(distanceFromEdge(button, 140, 70)).toBe(30)
  })
})

describe('magneticShift', () => {
  it('non sposta il bottone col mouse oltre i 60 px dal bordo', () => {
    expect(magneticShift(button, 250, 120)).toEqual({ x: 0, y: 0 })
  })
  it('va verso il mouse per il 30% della distanza dal centro', () => {
    expect(magneticShift(button, 160, 130)).toEqual({ x: 6, y: 3 })
  })
  it('non supera i 12 px per asse', () => {
    expect(magneticShift(button, 220, 120).x).toBe(12)
  })
})

describe('limitByNeighbours', () => {
  // Un vicino a destra, sulla stessa riga, a 10 px: come GitHub e LinkedIn nei Contatti.
  const right = { left: 190, top: 100, width: 90, height: 40 }

  it('si ferma 4 px prima del vicino', () => {
    expect(limitByNeighbours(button, { x: 12, y: 0 }, [right])).toEqual({ x: 6, y: 0 })
  })
  it('lascia stare lo spostamento che va dalla parte opposta', () => {
    expect(limitByNeighbours(button, { x: -12, y: 0 }, [right])).toEqual({ x: -12, y: 0 })
  })
  it('ignora un vicino che non sta sulla stessa riga', () => {
    const below = { left: 190, top: 300, width: 90, height: 40 }
    expect(limitByNeighbours(button, { x: 12, y: 0 }, [below])).toEqual({ x: 12, y: 0 })
  })
  it('vale anche in verticale, per i link uno sopra l\'altro', () => {
    const under = { left: 100, top: 148, width: 80, height: 20 }
    expect(limitByNeighbours(button, { x: 0, y: 10 }, [under])).toEqual({ x: 0, y: 4 })
  })
})
