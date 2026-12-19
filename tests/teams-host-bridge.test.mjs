import test from 'node:test';
import assert from 'node:assert/strict';
import { createHostMessageHandler } from '../src/teams-host-bridge.js';

function setup() {
  const messages = [];
  const child = { location: { pathname: '/test/index.html' }, postMessage: (...args) => messages.push(args) };
  const frame = { contentWindow: child };
  let signOuts = 0;
  let credential = { token: 'test-token', server: 'https://example.test/sharing/rest', ssl: true, expires: Date.now() + 60000, userId: 'test-user' };
  const handle = createHostMessageHandler({
    frame, origin: 'https://example.test', allowedPaths: ['/test/index.html', '/test/settings.html'],
    getCredential: () => credential, signOut: () => { signOuts++; }
  });
  return {
    child, frame, messages, handle,
    event: { origin: 'https://example.test', source: child, data: { type: 'arcgis:auth:requestCredential' } },
    expire: () => { credential = { ...credential, expires: Date.now() }; },
    get signOuts() { return signOuts; }
  };
}

test('shares the credential only with the approved child window and page', () => {
  const s = setup();
  s.handle(s.event);
  assert.equal(s.messages.length, 1);
  assert.equal(s.messages[0][0].type, 'arcgis:auth:credential');
  assert.equal(s.messages[0][0].credential.token, 'test-token');
  assert.equal(s.messages[0][1], 'https://example.test');
  s.messages.length = 0;
  s.handle({ ...s.event, origin: 'https://other.test' });
  s.handle({ ...s.event, source: { location: s.child.location } });
  s.child.location.pathname = '/other/index.html';
  s.handle(s.event);
  s.child.location.pathname = '/test/index.html';
  s.handle({ ...s.event, data: null });
  s.handle({ ...s.event, data: { type: 'unexpected' } });
  assert.equal(s.messages.length, 0);
  assert.equal(s.signOuts, 0);
});

test('expires the host session and accepts sign-out only from the approved child', () => {
  const s = setup();
  s.expire();
  s.handle(s.event);
  assert.equal(s.messages[0][0].type, 'arcgis:auth:error');
  assert.equal(s.signOuts, 1);
  s.handle({ ...s.event, origin: 'https://other.test', data: { type: 'mission-insights-test:sign-out' } });
  assert.equal(s.signOuts, 1);
  s.handle({ ...s.event, data: { type: 'mission-insights-test:sign-out' } });
  assert.equal(s.signOuts, 2);
});
