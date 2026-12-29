import test from 'node:test';
import assert from 'node:assert/strict';

const elements = Object.fromEntries(['authGate', 'appContent', 'authGateButton', 'authGateError'].map(id => [id, {}]));
elements.authGate.dataset = { state: 'checking' };
globalThis.document = { getElementById: id => elements[id] };
const { configureGate, showSignedIn, showSignedOut } = await import('../src/auth-gate.js');

test('keeps content inert until signed in and restores the gate on sign-out', () => {
  showSignedOut('Sign in required.');
  assert.equal(elements.authGate.dataset.state, 'signed-out');
  assert.equal(elements.appContent.inert, true);
  assert.equal(elements.authGate.hidden, false);
  assert.equal(elements.authGateError.textContent, 'Sign in required.');
  showSignedIn();
  assert.equal(elements.appContent.inert, false);
  assert.equal(elements.authGate.hidden, true);
  assert.equal(elements.authGateError.textContent, '');
});

test('reports failed sign-in and allows retry', async () => {
  configureGate(async () => { throw new Error('test failure'); });
  await elements.authGateButton.onclick();
  assert.equal(elements.appContent.inert, true);
  assert.match(elements.authGateError.textContent, /failed or was cancelled/);
  assert.equal(elements.authGateButton.disabled, false);
});
