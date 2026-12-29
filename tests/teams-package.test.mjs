import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const read = path => readFile(new URL(path, root), 'utf8');

test('personal and channel tabs open the isolated persistent host', async () => {
  const manifest = JSON.parse(await read('teams-app/manifest.json'));
  const config = await read('teams-config.html');
  const base = 'https://jonpedder.github.io/mission-insights-teams-test/';
  assert.equal(manifest.staticTabs[0].contentUrl, `${base}teams-host.html`);
  assert.equal(manifest.configurableTabs[0].configurationUrl, `${base}teams-config.html`);
  assert.ok(config.includes(`contentUrl: "${base}teams-host.html"`));
  assert.equal(manifest.supportsChannelFeatures, 'tier1');
});

test('all pages start blocked and hosted pages signal host sign-out', async () => {
  for (const page of ['index.html', 'approval.html']) {
    const html = await read(page);
    assert.match(html, /<div class="app" inert>/);
    assert.match(html, /notifyHostSignOut\(\)/);
    assert.match(html, /document\.querySelector\('\.app'\)\.inert=false/);
  }
  const settings = await read('settings.html');
  assert.match(settings, /id="authGate"/);
  assert.match(settings, /id="appContent" inert/);
  assert.match(settings, /src="\.\/src\/settings-auth\.js(\?v=[\w-]+)?"/);
});
