import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import playwright from 'playwright';

const site = new URL('../EXT-urusel-career-2027/index.html', import.meta.url);
const captures = new URL('../../../screenshots/', import.meta.url);
await mkdir(captures, { recursive: true });

const browser = await playwright.chromium.launch({ channel: 'chrome' });
try {
  for (const [width, height] of [[320, 568], [390, 844], [768, 1024], [1024, 768], [1440, 900]]) {
    const page = await browser.newPage({
      viewport: { width, height }, reducedMotion: 'reduce', javaScriptEnabled: false,
    });
    await page.goto(site.href);
    for (const img of await page.locator('img').all()) {
      await img.evaluate(element => { element.loading = 'eager'; return element.decode(); });
    }
    const heading = page.getByRole('heading', { level: 1 });
    assert.match((await heading.innerText()).replace(/\s+/g, ' '), /в карьере и финансах в 2027 году/);
    assert.match(await page.locator('.hero-copy p').innerText(), /Я Юлия Урусэль/);
    assert.match(await page.locator('.intro').innerText(), /Я подготовила/);
    assert.equal(await page.locator('.audience-list li').count(), 6);
    assert.equal(await page.locator('.steps > li').count(), 4);
    assert.match(await page.locator('#about').innerText(), /Полярная Звезда/);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    const cta = page.getByRole('link', { name: 'Купить инструкцию за 21 € / 1 599 ₽' });
    assert.equal(await cta.count(), 1);
    const box = await cta.boundingBox();
    assert.ok(box && box.x >= 0 && box.x + box.width <= width && box.height >= 44);
    assert.ok(await page.locator('.intro').evaluate(el => el.getBoundingClientRect().top < innerHeight), 'Introduction should peek below the hero');
    if (width === 320 || width === 390 || width === 1440) {
      await page.screenshot({ path: fileURLToPath(new URL('urusel-career-2027-' + width + '.png', captures)) });
    }
    await cta.press('Enter');
    assert.equal(new URL(page.url()).hash, '#purchase');
    assert.equal(await page.locator('#purchase').evaluate(el => el === document.activeElement), true);
    assert.match((await page.locator('.offer-price').innerText()).replace(/\s+/g, ' '), /^21 € \/ 1 599 ₽$/);
    assert.equal(await page.locator('a[href^="http"]').count(), 0, 'Do not use another offer’s checkout');
    await page.close();
  }
} finally {
  await browser.close();
}
console.log('Career guide: layout, content, and purchase section passed at five widths');
