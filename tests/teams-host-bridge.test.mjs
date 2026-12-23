import test from 'node:test';
import assert from 'node:assert/strict';
import { createHostMessageHandler } from '../src/teams-host-bridge.js';

function setup({ renew } = {}) {
  const messages = [];
  const child = { location: { pathname: '/test/index.html' }, postMessage: (...args) => messages.push(args) };
  const frame = { contentWindow: child };
  let signOuts = 0;
  let sessionId = 1;
  let credential = { token: 'test-token', server: 'https://example.test/sharing/rest', ssl: true, expires: Date.now() + 60000, userId: 'test-user' };
  // Like the real host, signing out starts a new session.
  const signOut = () => { signOuts++; sessionId++; };
  const handle = createHostMessageHandler({
    frame, origin: 'https://example.test', allowedPaths: ['/test/index.html', '/test/settings.html'],
    getCredential: () => credential.expires > Date.now() + 30000 || !renew ? credential : renew(),
    getSessionId: () => sessionId,
    signOut
  });
  return {
    child, frame, messages, handle, signOut,
    event: { origin: 'https://example.test', source: child, data: { type: 'arcgis:auth:requestCredential' } },
    expire: () => { credential = { ...credential, expires: Date.now() }; },
    newSession: () => { sessionId++; },
    get signOuts() { return signOuts; }
  };
}

test('shares the credential only with the approved child window and page', async () => {
  const s = setup();
  await s.handle(s.event);
  assert.equal(s.messages.length, 1);
  assert.equal(s.messages[0][0].type, 'arcgis:auth:credential');
  assert.equal(s.messages[0][0].credential.token, 'test-token');
  assert.equal(s.messages[0][1], 'https://example.test');
  s.messages.length = 0;
  await s.handle({ ...s.event, origin: 'https://other.test' });
  await s.handle({ ...s.event, source: { location: s.child.location } });
  s.child.location.pathname = '/other/index.html';
  await s.handle(s.event);
  s.child.location.pathname = '/test/index.html';
  await s.handle({ ...s.event, data: null });
  await s.handle({ ...s.event, data: { type: 'unexpected' } });
  assert.equal(s.messages.length, 0);
  assert.equal(s.signOuts, 0);
});

test('expires the host session and accepts sign-out only from the approved child', async () => {
  const s = setup();
  s.expire();
  await s.handle(s.event);
  assert.equal(s.messages[0][0].type, 'arcgis:auth:error');
  assert.equal(s.signOuts, 1);
  await s.handle({ ...s.event, origin: 'https://other.test', data: { type: 'mission-insights-test:sign-out' } });
  assert.equal(s.signOuts, 1);
  await s.handle({ ...s.event, data: { type: 'mission-insights-test:sign-out' } });
  assert.equal(s.signOuts, 2);
});

test('answers an expired-credential request with a renewed credential instead of signing out', async () => {
  const s = setup({ renew: async () => ({ token: 'renewed-token', server: 'https://example.test/sharing/rest', ssl: true, expires: Date.now() + 1800000, userId: 'test-user' }) });
  s.expire();
  await s.handle(s.event);
  assert.equal(s.messages.length, 1);
  assert.equal(s.messages[0][0].type, 'arcgis:auth:credential');
  assert.equal(s.messages[0][0].credential.token, 'renewed-token');
  assert.equal(s.signOuts, 0);
});

test('ignores a late renewal result after the session changed, without signing out the new session', async () => {
  let s;
  s = setup({ renew: async () => {
    s.newSession();
    return null;
  } });
  s.expire();
  await s.handle(s.event);
  assert.equal(s.messages.length, 0);
  assert.equal(s.signOuts, 0);
});

test('signs out only once when the host signs out after ArcGIS refuses renewal', async () => {
  let s;
  s = setup({ renew: async () => {
    s.signOut('expired');
    return null;
  } });
  s.expire();
  await s.handle(s.event);
  assert.equal(s.signOuts, 1);
  assert.equal(s.messages.length, 0);
});

test('keeps the session when renewal cannot reach ArcGIS', async () => {
  const s = setup({ renew: async () => { throw new Error('network'); } });
  s.expire();
  await s.handle(s.event);
  assert.equal(s.messages.length, 1);
  assert.equal(s.messages[0][0].type, 'arcgis:auth:error');
  assert.equal(s.messages[0][0].error.name, 'CredentialUnavailable');
  assert.equal(s.signOuts, 0);
});
