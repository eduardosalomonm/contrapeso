import assert from 'node:assert/strict';
import {chromium, firefox, webkit} from 'playwright';

const game = new URL('../index.html', import.meta.url).href;
const engines = {chromium, firefox, webkit};
const names = (process.env.CONTRAPESO_BROWSERS || 'chromium,firefox,webkit').split(',');
const channel = process.env.CONTRAPESO_CHROME_CHANNEL;

async function verify(browserName) {
  const browser = await engines[browserName].launch(browserName === 'chromium' && channel ? {channel} : {});
  try {
    const page = await browser.newPage({ viewport: {width: 390, height: 844}, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => {
      const callbacks = new Map();
      let id = 0;
      let time = 100;
      window.requestAnimationFrame = callback => {
        callbacks.set(++id, callback);
        return id;
      };
      window.cancelAnimationFrame = id => callbacks.delete(id);
      window.advanceFrame = () => {
        const frame = [...callbacks];
        for (const [id] of frame) callbacks.delete(id);
        time += 80;
        for (const [, callback] of frame) callback(time);
      };
    });
    await page.goto(game);
    const results = await page.evaluate(() => {
      function run(i, moves, instantTest) {
        loadLevel(i);
        for (const [key, n] of Object.entries(moves)) {
          if (!n) continue;
          const [part, id] = mixed() ? key.split('/') : ['0', key];
          if (+part !== activePart) $('stageTabs').children[part].click();
          const tile = [...$('keys').children].find(button => button.dataset.id === id);
          for (let turn = 0; turn < n; turn++) tile.click();
        }
        const start = performance.now();
        if (instantTest && mixed()) $('finish').click();
        else {
          $('action').click();
          if (instantTest) $('finish').click();
        }
        const wallTime = performance.now() - start;
        // Feed the frame callbacks a deterministic clock while the real browser renders each frame.
        for (let n = 0; phase === 'run' && n < 3000; n++) advanceFrame();
        if (phase === 'run') throw Error('Timeout en '+levels[i].name);
        return {
          wallTime,
          result: {
            phase, launches, lastAward, delivered, activePart, completedParts, relayBit,
            inputBit, arrivals, pulseOutputs,
            stages: stageReports.map(report => ({
              state: report.state, delivered: report.delivered,
              output: report.signalBit,
              received: report.lightResult?.received,
              broken: report.broken?.id,
            })),
            received: lightResult?.received, failure: failure?.message, broken: broken?.id,
            emitter: lightResult?.emitter
          }
        };
      }
      const cases = levels.map((lvl, i) => {
        const record = compiled[i];
        const moves = lvl.parts ? record.steps : turnPlan(record.parts[0]);
        return {
          name: lvl.name,
          par: pars[i],
          instant: run(i, moves, true),
          animated: run(i, moves, false),
          failedInstant: run(i, {}, true),
          failedAnimated: run(i, {}, false),
        };
      });
      const variants = [
        ['Sensor de paso', '1/D3'],
        ['Motor del prisma', '1/E4'],
        ['Pulso azul', '0/D3'],
        ['Espectro binario', '0/D4'],
      ].map(([name, omitted]) => {
        const i = levels.findIndex(level => level.name === name);
        const moves = {...compiled[i].steps, [omitted]: 0};
        return { name, instant: run(i, moves, true).result, animated: run(i, moves, false).result };
      });
      return {cases, variants};
    });
    const {cases, variants} = results;
    assert.equal(cases.length, 50);
    for (const {name, instant, animated, failedInstant, failedAnimated} of cases) {
      assert.equal(instant.result.phase, 'won', name);
      assert.equal(instant.result.launches, 1, name);
      assert.equal(instant.result.lastAward, 3, name);
      assert.deepEqual(animated.result, instant.result, name);
      assert.equal(failedInstant.result.phase, 'lost', name+' · montaje inicial');
      assert.deepEqual(failedAnimated.result, failedInstant.result, name+' · montaje inicial');
    }
    for (const {name, instant, animated} of variants) {
      assert.equal(instant.phase, 'lost', name);
      assert.deepEqual(animated, instant, name);
    }
    assert.match(variants[0].instant.failure, /recibió 1/);
    assert.equal(variants[2].instant.emitter.at, 'H1');
    assert.equal(variants[3].instant.emitter.at, 'A4');
    assert.equal(await page.evaluate(() => totalStars()), 150);
    assert.equal(cases.find(item => item.name === 'Sensor de paso').instant.result.inputBit, 1);
    assert.equal(cases.find(item => item.name === 'Motor del prisma').instant.result.arrivals, 3);
    assert.equal(cases.find(item => item.name === 'Pulso azul').instant.result.emitter.at, 'H5');
    const checksum = cases.find(item => item.name === 'Doble relevo').instant.result;
    assert.notEqual(checksum.relayBit, checksum.pulseOutputs.at(-1));
    const finale = cases.find(item => item.name === 'Máquina completa').instant.result;
    assert.equal(finale.relayBit, finale.pulseOutputs.reduce((a,b) => a ^ b, 0));
    assert.equal(finale.completedParts, 3);

    await page.reload();
    assert.equal(await page.evaluate(() => totalStars()), 150);
    await page.evaluate(() => {
      loadLevel(levels.findIndex(lvl => lvl.name === 'Selector de luz'));
      $('stageTabs').children[1].click();
      $('keys').firstElementChild.click();
      $('finish').click();
    });
    assert.match(await page.locator('#status').textContent(), /recibe azul/);
    await page.locator('#diagnosticJump').click();
    assert.equal(await page.evaluate(() => activePart), 0);
    assert.equal(await page.evaluate(() => document.activeElement.dataset.id), 'E3');
    await page.reload();
    await page.locator('#continue').click();
    assert.equal(await page.evaluate(() => activePart), 0);
    await page.locator('#stageTabs button').last().click();
    assert.match(await page.locator('#status').textContent(), /recibe azul/);
    assert.equal(await page.evaluate(() => launches), 1);
    assert.deepEqual(errors, []);

    const max = Math.max(...cases.map(item => item.instant.wallTime));
    console.log(`${browserName} ${browser.version()} · 50 soluciones y 54 fallos equivalentes en ambos modos · máximo rápido ${max.toFixed(1)} ms`);
  } finally {
    await browser.close();
  }
}

for (const name of names) await verify(name);
