/**
 * print.spec.ts
 * La pagina stampata o salvata in PDF. Le schede dei progetti entrano con lo scroll
 * (animation-timeline: view(), sections/Projects) e i titoli con la classe .reveal
 * (useReveal, styles/global.css): sullo schermo, finché non ci si arriva, restano
 * trasparenti. Nella stampa non c'è nessuno scroll che le faccia entrare, quindi tutto
 * deve essere già pieno e al suo posto, anche con Motion On e la pagina mai scorsa.
 * La stampa si emula con page.emulateMedia({ media: 'print' }): il CSS vede @media print
 * come quando si stampa davvero, ma il layout resta quello della finestra. Il PDF vero
 * (page.pdf) non si può leggere elemento per elemento, quindi qui non si prova.
 */
import { expect, test, type Page } from '@playwright/test'
import { setMotion } from './preferences.ts'

/** Opacità e trasformazione calcolate di ogni elemento che il selettore trova. */
const looks = (page: Page, selector: string) =>
  page.locator(selector).evaluateAll((els) =>
    els.map((el) => {
      const style = getComputedStyle(el)
      return { opacity: Number(style.opacity), transform: style.transform }
    }),
  )

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await setMotion(page, 'On')
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  await page.emulateMedia({ media: 'print' })
})

test('nella stampa tutte le schede dei progetti sono piene e al loro posto', async ({ page }) => {
  const cards = await looks(page, '#progetti > ul > li')
  expect(cards.length).toBe(6)
  for (const card of cards) expect(card).toEqual({ opacity: 1, transform: 'none' })
})

test('nella stampa i pezzi che entrano con .reveal sono pieni, anche mai scorsi', async ({ page }) => {
  const revealed = await looks(page, '.reveal')
  expect(revealed.length).toBeGreaterThan(0)
  for (const el of revealed) expect(el).toEqual({ opacity: 1, transform: 'none' })
})
