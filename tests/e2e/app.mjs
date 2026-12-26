// What Folio's browser-test runner needs to know about Aale Spiele (folio/e2e/README.md). From development/:
//   node folio/e2e/run.mjs aale-spiele            [--grep words] [--browser webkit]
// Local only, never in CI. The games' own sites are never opened.
import assert from 'node:assert/strict';

async function open(t, options = {}) {
  const page = await t.page({ ...t.DESK, ...options });
  const tabs = [];
  page.context().on('page', (tab) => tabs.push(tab));
  await page.goto(t.base);
  await page.locator('.picker .go').waitFor();
  return { page, tabs };
}
const landed = (page) => page.locator('.picker .again:not(:disabled)').waitFor({ timeout: 6000 });
const shown = (page) => page.locator('ewo-slot-reel .row .title').innerText();

export default {
  align: ['.bar', 'main'],
  pages: [{ name: 'home', path: '/', ready: '.picker .go' }],
  sheets: [{ name: 'settings', opener: (page) => page.locator('ewo-settings-button button') }],

  // The hosts and the games' names are the same everywhere.
  sameWords: /^Guess the Price$/,

  tests: {
    'the draw shows a game, marks its card and links to it': async (t) => {
      const { page } = await open(t);
      await page.locator('.go').click();
      await landed(page);
      const name = await shown(page);
      assert.equal(await page.locator('.card.chosen .name').innerText(), name);
      assert.equal(await page.locator('.play').getAttribute('href'), await page.locator('.card.chosen').getAttribute('href'));
      await page.waitForTimeout(600);
      await page.locator('.again').click();
      await page.waitForTimeout(300);
      await landed(page);
      assert.notEqual(await shown(page), name, 'the same game twice in a row');
    },
    'by keyboard: Enter draws, and the next Enter draws again': async (t) => {
      const { page, tabs } = await open(t);
      await page.locator('.go').focus();
      await page.keyboard.press('Enter');
      await page.waitForTimeout(300);
      await landed(page);
      const first = await shown(page);
      await page.waitForTimeout(100);
      await page.keyboard.press('Enter');
      await page.waitForTimeout(300);
      await landed(page);
      assert.notEqual(await shown(page), first, 'the second Enter went nowhere');
      assert.equal(tabs.length, 0);
    },
    'a held Enter draws once': async (t) => {
      const { page } = await open(t, { reducedMotion: 'reduce' });
      await page.locator('.go').focus();
      await page.keyboard.down('Enter');
      await landed(page);
      await page.waitForTimeout(100);
      const first = await shown(page);
      const names = new Set();
      for (let i = 0; i < 8; i++) {
        await page.keyboard.down('Enter');
        await page.waitForTimeout(60);
        names.add(await shown(page));
      }
      assert.deepEqual([...names], [first]);
    },
    'another kind picked while the reel runs: the draw ends on its game, the next one is of that kind': async (t) => {
      const { page } = await open(t);
      await page.locator('.go').click();
      await page.locator('.tools ewo-segmented button').nth(3).click();
      await landed(page);
      assert.ok(await shown(page));
      await page.waitForTimeout(600);
      for (let i = 0; i < 2; i++) {
        await page.locator('.again').click();
        await page.waitForTimeout(300);
        await landed(page);
        const name = await shown(page);
        assert.ok((await page.locator('.card .name').allInnerTexts()).includes(name), `${name} isn’t of this kind`);
        await page.waitForTimeout(500);
      }
    },
    'every game’s name fits the reel at 320 px': async (t) => {
      const { page } = await open(t, { ...t.PHONE, viewport: { width: 320, height: 568 }, reducedMotion: 'reduce' });
      const names = await page.locator('.card .name').allInnerTexts();
      await page.locator('.go').click();
      await landed(page);
      const cut = [];
      for (const name of names) {
        const over = await page.evaluate((n) => {
          const title = document.querySelector('ewo-slot-reel .row .title');
          title.textContent = n;
          const reel = document.querySelector('ewo-slot-reel').getBoundingClientRect();
          const box = title.getBoundingClientRect();
          return box.right > reel.right + 0.5;
        }, name);
        if (over) cut.push(name);
      }
      assert.deepEqual(cut, []);
    },
  },
};
