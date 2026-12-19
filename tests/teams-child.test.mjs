import test from 'node:test';
import assert from 'node:assert/strict';

const origin = 'https://example.test';
const portal = 'https://publicsafety.maps.arcgis.com/sharing/rest';
const basePath = new URL('../', new URL('../src/teams-child.js', import.meta.url)).pathname;
const messages = [];
let click;
globalThis.location = new URL(`${origin}${basePath}index.html?arcgis-auth-origin=${encodeURIComponent(origin)}&arcgis-auth-portal=${encodeURIComponent(portal)}`);
globalThis.window = { parent: { postMessage: (...args) => messages.push(args) } };
globalThis.document = { addEventListener: (type, handler) => { if (type === 'click') click = handler; } };
const { isHostedPage, notifyHostSignOut } = await import('../src/teams-child.js');

test('preserves host parameters and fragments only on approved internal links', () => {
  const anchor = { href: `${origin}${basePath}settings.html?view=help#help-example` };
  click({ target: { closest: () => anchor } });
  const url = new URL(anchor.href);
  assert.equal(url.searchParams.get('view'), 'help');
  assert.equal(url.searchParams.get('arcgis-auth-origin'), origin);
  assert.equal(url.searchParams.get('arcgis-auth-portal'), portal);
  assert.equal(url.hash, '#help-example');
  const external = { href: 'https://elsewhere.test/index.html' };
  click({ target: { closest: () => external } });
  assert.equal(external.href, 'https://elsewhere.test/index.html');
});

test('notifies the expected host on sign-out', () => {
  assert.equal(isHostedPage(), true);
  assert.equal(notifyHostSignOut(), true);
  assert.deepEqual(messages[0], [{ type: 'mission-insights-test:sign-out' }, origin]);
});
