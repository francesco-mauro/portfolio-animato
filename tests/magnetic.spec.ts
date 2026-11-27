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

/** Il mouse appena fuori dal bordo destro del bottone, alla sua altezza, dal riquadro di adesso. */
async function moveNextTo(page: Page) {
  const box = await button(page).boundingBox()
  if (!box) throw new Error('il bottone non ha un riquadro')
  await page.mouse.move(box.x + box.width + 20, box.y + box.height / 2, { steps: 5 })
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
})

test('con Motion On il bottone si sposta verso il mouse vicino e poi torna', async ({ page }) => {
  await setMotion(page, 'On')
  await bringIntoView(page)
  expect((await shift(button(page))).x).toBe(0)

  // Il mouse a destra del bottone: il bottone va verso destra.
  await moveNextTo(page)
  await expect.poll(async () => (await shift(button(page))).x, { timeout: 3000 }).toBeGreaterThan(3)

  // Il mouse lontano: il bottone torna al suo posto.
  await page.mouse.move(5, 5, { steps: 5 })
  await expect
    .poll(async () => {
      const s = await shift(button(page))
      return Math.hypot(s.x, s.y)
    }, { timeout: 3000 })
    .toBeLessThan(0.5)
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
