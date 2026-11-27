/**
 * magnetic.spec.ts
 * Test dei bottoni magnetici (hooks/useMagnetic): con Motion On un bottone con
 * data-magnetic si sposta un poco verso il mouse quando il mouse gli arriva vicino,
 * e torna al suo posto quando il mouse va lontano; con Motion Off resta fermo.
 * Prova il primo link dei Contatti, che non ha altri movimenti legati al mouse.
 * Lo spostamento si legge dalla proprietà translate calcolata dal browser, non dalla
 * posizione sullo schermo: vicino ai Contatti le sezioni sopra si disegnano mentre si
 * scorre (content-visibility) e la pagina può sistemarsi di qualche decina di pixel,
 * cosa che in GitHub Actions ha confuso la prima versione del test.
 */
import { expect, test, type Locator, type Page } from '@playwright/test'
import { setMotion } from './preferences.ts'

const button = (page: Page) => page.locator('#contatti [data-magnetic]').first()

/** Lo spostamento del magnete in pixel, dalla proprietà translate calcolata («12px 4px» o «none»). */
async function shift(el: Locator) {
  const value = await el.evaluate((node) => getComputedStyle(node).translate)
  const [x = '0', y = '0'] = value === 'none' ? [] : value.split(' ')
  return { x: parseFloat(x) || 0, y: parseFloat(y) || 0 }
}

/** Porta il bottone a metà schermo, il mouse lontano, e aspetta che la pagina stia ferma. */
async function bringIntoView(page: Page) {
  const el = button(page)
  await el.scrollIntoViewIfNeeded()
  await el.evaluate((node) => node.scrollIntoView({ block: 'center' }))
  await page.mouse.move(5, 5)
  await page.waitForTimeout(800)
  await el.evaluate((node) => node.scrollIntoView({ block: 'center' }))
}

/**
 * Il mouse appena fuori dal bordo sinistro del bottone, alla sua altezza, dal riquadro di
 * adesso. A sinistra perché a destra, a 10 px, c'è LinkedIn: il mouse sarebbe già sopra
 * l'altro bottone, che diventerebbe il più vicino.
 */
async function moveNextTo(page: Page) {
  const box = await button(page).boundingBox()
  if (!box) throw new Error('il bottone non ha un riquadro')
  await page.mouse.move(box.x - 20, box.y + box.height / 2, { steps: 5 })
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
})

test('con Motion On il bottone si sposta verso il mouse vicino e poi torna', async ({ page }) => {
  await setMotion(page, 'On')
  await bringIntoView(page)
  expect((await shift(button(page))).x).toBe(0)

  // Il mouse a sinistra del bottone: il bottone va verso sinistra.
  await moveNextTo(page)
  await expect.poll(async () => (await shift(button(page))).x, { timeout: 3000 }).toBeLessThan(-3)

  // Il mouse lontano: il bottone torna al suo posto.
  await page.mouse.move(5, 5, { steps: 5 })
  await expect
    .poll(async () => {
      const s = await shift(button(page))
      return Math.hypot(s.x, s.y)
    }, { timeout: 3000 })
    .toBeLessThan(0.5)
})

test('con il mouse tra due bottoni vicini se ne muove uno solo e non si sovrappongono', async ({ page }) => {
  // GitHub e LinkedIn nei Contatti stanno a 10 px: se si muovessero tutti e due verso il
  // mouse in mezzo, fino a 12 px ciascuno, si coprirebbero (14 px, visto il 27 novembre 2026).
  await setMotion(page, 'On')
  await bringIntoView(page)
  const links = page.locator('#contatti [data-magnetic]')
  const [a, b] = [links.nth(0), links.nth(1)]
  const boxA = await a.boundingBox()
  const boxB = await b.boundingBox()
  if (!boxA || !boxB) throw new Error('i link dei Contatti non hanno un riquadro')

  // Il mouse nello spazio tra i due, un pixel più vicino al secondo.
  const gapMiddle = (boxA.x + boxA.width + boxB.x) / 2
  await page.mouse.move(gapMiddle + 1, boxA.y + boxA.height / 2, { steps: 5 })
  await expect.poll(async () => (await shift(b)).x, { timeout: 3000 }).toBeLessThan(-3)

  // Il primo resta fermo, e a movimento finito i due non si toccano.
  await page.waitForTimeout(600)
  expect(Math.hypot((await shift(a)).x, (await shift(a)).y)).toBe(0)
  const endA = await a.boundingBox()
  const endB = await b.boundingBox()
  expect(endB!.x - (endA!.x + endA!.width)).toBeGreaterThanOrEqual(3.5)

  // Anche col mouse sopra il secondo, vicino al bordo verso il primo, dove lo spostamento
  // sarebbe il più grande (12 px su 10 di spazio): tra i due restano almeno 4 px.
  await page.mouse.move(boxB.x + 3, boxB.y + boxB.height / 2, { steps: 5 })
  await page.waitForTimeout(700)
  const overA = await a.boundingBox()
  const overB = await b.boundingBox()
  expect(overB!.x - (overA!.x + overA!.width)).toBeGreaterThanOrEqual(3.5)
})

test('ogni bottone magnetico rimbalza: translate ha la curva Out back', async ({ page }) => {
  // La curva Out back (--ease-out-back in styles/tokens.css) supera la meta e torna,
  // come una molla. Si guarda la curva della sola proprietà translate, bottone per
  // bottone: un CSS Module con una sua transition prenderebbe il posto di quella
  // globale, e lì il bottone scatterebbe senza animazione (è successo ai Contatti).
  await setMotion(page, 'On')
  for (let y = 0; y < 20000; y += 500) {
    await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y)
  }
  const curves = await page.locator('[data-magnetic]').evaluateAll((nodes) =>
    nodes.map((node) => {
      const style = getComputedStyle(node)
      const props = style.transitionProperty.split(',').map((p) => p.trim())
      // Le curve si separano solo alle virgole fuori dalle parentesi di cubic-bezier.
      const timings = style.transitionTimingFunction.split(/,(?![^(]*\))/).map((t) => t.trim())
      const i = props.indexOf('translate')
      return i < 0 ? 'manca translate' : timings[i % timings.length]
    }),
  )
  expect(curves.length).toBeGreaterThan(5)
  for (const curve of curves) expect(curve).toBe('cubic-bezier(0.34, 1.56, 0.64, 1)')
})

test('con Motion Off il bottone resta fermo', async ({ page }) => {
  await setMotion(page, 'Off')
  await bringIntoView(page)

  await moveNextTo(page)
  // Si aspetta più della transizione, poi si misura: nessuno spostamento.
  await page.waitForTimeout(600)
  const s = await shift(button(page))
  expect(Math.hypot(s.x, s.y)).toBe(0)
})
