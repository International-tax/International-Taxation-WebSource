import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";

const root = resolve(import.meta.dirname, "..");
const work = resolve(root, "output/chapter-browser");
await mkdir(work, { recursive: true });
process.env.TMPDIR = work;
const browser = await chromium.launch({ channel: "chrome", downloadsPath: work });
const errors = [];
const file = (locale, name) => pathToFileURL(resolve(root, locale, name)).href;
const tabSelector = "nav button[data-tab]";

function observe() {
  const shown = node => node.getClientRects().length > 0;
  const fields = [...document.querySelectorAll("main input, main select")].map(node =>
    [node.id, node.value, node.checked ?? null]);
  const numericCells = [...document.querySelectorAll("td, output, .v, .value")]
    .filter(shown).map(node => node.textContent.trim())
    .map(text => text.replace(/USD|美元|\$/g, "").trim())
    .filter(text => /^[−+–\d.,%\s-]+$/.test(text) && /\d/.test(text));
  const paths = [...document.querySelectorAll("main svg path")].map(path => path.getAttribute("d"));
  return { fields, numericCells, paths };
}

async function checkPage(page, locale) {
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, page.url());
  if (locale === "en") {
    const untranslated = await page.evaluate(() => {
      const content = (document.querySelector("main ol") ?? document.querySelector("main")).innerText + document.querySelector("h1").innerText;
      return content.match(/[\u3400-\u9fff]{1,}/g);
    });
    assert.equal(untranslated, null, page.url() + " " + untranslated);
  }
}

try {
  const locales = ["cn", "en"];
  const pages = await Promise.all(locales.map(() => browser.newPage({ viewport: { width: 390, height: 844 } })));
  for (const page of pages) page.on("pageerror", err => errors.push(err.message));
  for (const [i, locale] of locales.entries()) {
    const page = pages[i];
    await page.goto(file(locale, "index.html"));
    assert.deepEqual(await page.locator("ol a").evaluateAll(links => links.map(a => a.getAttribute("href"))),
      Array.from({ length: 12 }, (_, i) => `chapter-${i + 1}.html`));
    await checkPage(page, locale);
    await page.locator(".language-switch").click();
    assert.equal(page.url(), file(locales[1 - i], "index.html"));
  }
  let modules = 0;
  let scenarios = 0;
  for (let n = 1; n <= 12; n++) {
    const name = `chapter-${n}.html`;
    for (const [i, page] of pages.entries()) {
      await page.goto(file(locales[i], "index.html"));
      await page.locator(`a[href="${name}"]`).click();
      assert.equal(page.url(), file(locales[i], name));
    }
    const keys = await pages[0].locator(tabSelector).evaluateAll(buttons => buttons.map(b => b.dataset.tab));
    assert.ok(keys.length >= 3);
    for (const key of keys) {
      const tab = `${tabSelector}[data-tab="${key}"]`;
      for (const [i, page] of pages.entries()) {
        await page.locator(tab).click();
        await checkPage(page, locales[i]);
      }
      assert.deepEqual(await pages[1].evaluate(observe), await pages[0].evaluate(observe), name + " " + key);
      for (const page of pages) {
        const field = page.locator('main select:visible:enabled, main input:visible:enabled').first();
        if (await field.count()) {
          await field.evaluate(el => {
            if (el.tagName === "SELECT") el.selectedIndex = (el.selectedIndex + 1) % el.options.length;
            else if (el.type === "checkbox" || el.type === "radio") { el.click(); return; }
            else if (el.type === "range" || el.type === "number") {
              if (el.max && Number(el.value) >= Number(el.max)) el.stepDown();
              else el.stepUp();
            }
            el.dispatchEvent(new Event("input", { bubbles: true }));
            el.dispatchEvent(new Event("change", { bubbles: true }));
          });
        }
      }
      await checkPage(pages[1], "en");
      assert.deepEqual(await pages[1].evaluate(observe), await pages[0].evaluate(observe), name + " " + key + " input");
      const preset = ".presets button:visible, button.preset:visible, button[data-preset]:visible, button[data-q]:visible";
      const count = await pages[0].locator(preset).count();
      for (let j = 0; j < count; j++) {
        for (const page of pages) {
          await page.locator(tab).click();
          await page.locator(preset).nth(j).click();
        }
        await checkPage(pages[1], "en");
        assert.deepEqual(await pages[1].evaluate(observe), await pages[0].evaluate(observe), name + " scenario " + j);
        scenarios++;
      }
      for (const page of pages) await page.locator(tab).click();
      modules++;
    }
    await pages[1].locator(".language-switch").click();
    const selected = await pages[1].locator(`${tabSelector}[data-tab="${keys.at(-1)}"]`).evaluate(node =>
      node.matches('[aria-selected="true"], .active, .on'));
    assert.equal(selected, true, name + " language switch");
    await pages[1].locator(".home-link").click();
    assert.equal(pages[1].url(), file("cn", "index.html"));
  }
  assert.deepEqual(errors, []);
  for (const [i, locale] of locales.entries()) {
    await pages[i].goto(file(locale, "chapter-2.html") + "?selftest");
    assert.match(await pages[i].locator("#selftest-out").innerText(), /^SELFTEST PASS/);
  }
  console.log(`12 bilingual chapters, ${modules} modules and ${scenarios} paired scenario checks passed.`);
} finally {
  await browser.close();
}
