/**
 * magnetic.spec.ts
 * Test dei bottoni magnetici (hooks/useMagnetic): con Motion On un bottone con
 * data-magnetic si sposta un poco verso il mouse quando il mouse gli arriva vicino,
 * e torna al suo posto quando il mouse va lontano; con Motion Off resta fermo.
 * Prova il primo link dei Contatti, che non ha altri movimenti legati al mouse
 * (la scheda della prima schermata invece si inclina, e confonderebbe la misura).
 * La posizione si legge dal centro del riquadro, con expect.poll perché lo
 * spostamento ha una transizione breve.
 */
import { expect, test, type Locator, type Page } from '@playwright/test'
import { setMotion } from './preferences.ts'

const button = (page: Page) => page.locator('#contatti [data-magnetic]').first()

async function center(el: Locator) {
  const box = await el.boundingBox()
  if (!box) throw new Error('il bottone non ha un riquadro')
  return { x: box.x + box.width / 2, y: box.y + box.height / 2, right: box.x + box.width }
}

/** Porta il bottone a metà schermo e il mouse lontano, poi dà la posizione di riposo. */
async function restingPosition(page: Page) {
  const el = button(page)
  await el.scrollIntoViewIfNeeded()
  await el.evaluate((node) => node.scrollIntoView({ block: 'center' }))
  await page.mouse.move(5, 5)
  // La sezione entra con il reveal: si aspetta che il bottone smetta di muoversi.
  let last = await center(el)
  await expect
    .poll(async () => {
      const now = await center(el)
      const moved = Math.hypot(now.x - last.x, now.y - last.y)
      last = now
      return moved
    }, { timeout: 5000 })
    .toBeLessThan(0.5)
  return last
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
})

test('con Motion On il bottone si sposta verso il mouse vicino e poi torna', async ({ page }) => {
  await setMotion(page, 'On')
  const rest = await restingPosition(page)

  // Il mouse a destra del bottone, appena fuori, alla stessa altezza.
  await page.mouse.move(rest.right + 20, rest.y, { steps: 5 })
  await expect.poll(async () => (await center(button(page))).x - rest.x, { timeout: 3000 }).toBeGreaterThan(3)

  // Il mouse lontano: il bottone torna al suo posto.
  await page.mouse.move(5, 5, { steps: 5 })
  await expect
    .poll(async () => {
      const now = await center(button(page))
      return Math.hypot(now.x - rest.x, now.y - rest.y)
    }, { timeout: 3000 })
    .toBeLessThan(1)
})

test('con Motion Off il bottone resta fermo', async ({ page }) => {
  await setMotion(page, 'Off')
  const rest = await restingPosition(page)

  await page.mouse.move(rest.right + 20, rest.y, { steps: 5 })
  // Si aspetta più della transizione, poi si misura: nessuno spostamento.
  await page.waitForTimeout(600)
  const now = await center(button(page))
  expect(Math.hypot(now.x - rest.x, now.y - rest.y)).toBeLessThan(0.5)
})
