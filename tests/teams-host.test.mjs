import test from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import { consumeTeamsOAuthResult, getTeamsAuthorizeUrl, prepareTeamsOAuthPopup, storeTeamsRefreshSession, teamsOAuth } from '../src/teams-oauth.js';

function storage() {
  const entries = new Map();
  return {
    getItem: key => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, value),
    removeItem: key => entries.delete(key)
  };
}

test('host saves and restores SDK credentials, then closes the app when the credential expires', async () => {
  const original = {
    window: globalThis.window, document: globalThis.document, location: globalThis.location,
    microsoftTeams: globalThis.microsoftTeams, fetch: globalThis.fetch,
    setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout, now: Date.now
  };
  const timers = new Map();
  const savedSessions = storage();
  let time = 1700000000000;
  let nextTimer = 0;
  let credential;
  let beforeSuspend;
  let onResume;
  let beforeSuspendRegistrations = 0;
  let onResumeRegistrations = 0;
  let resumeNotifications = 0;
  let visibilityHandler;
  const identityManager = {
    registerToken(token) { credential = { ...token, destroy() { credential = null; } }; },
    findCredential() { return credential; },
    destroyCredentials() { credential = null; },
    toJSON() { return credential ? { credential: { ...credential, destroy: undefined } } : {}; },
    initialize(state) {
      credential = state.credential ? { ...state.credential, destroy() { credential = null; } } : null;
    }
  };
  const button = { disabled: true, addEventListener(type, handler) { this.handler = handler; } };
  const frame = { hidden: true, addEventListener() {}, getAttribute(name) { return this[name]; }, removeAttribute(name) { if (name === 'src') delete this.src; } };
  const elements = { gate: { hidden: false, dataset: {} }, app: frame, signIn: button, error: { textContent: '' } };
  const popup = storage();
  const teams = {
    app: {
      async initialize() {},
      lifecycle: {
        registerBeforeSuspendOrTerminateHandler(handler) {
          beforeSuspend = handler;
          beforeSuspendRegistrations += 1;
        },
        registerOnResumeHandler(handler) {
          onResume = handler;
          onResumeRegistrations += 1;
        }
      },
      notifySuccess() { resumeNotifications += 1; }
    },
    authentication: { async authenticate({ url }) {
      const state = prepareTeamsOAuthPopup(popup, new URL(url).hash);
      return consumeTeamsOAuthResult(popup, `?state=${state}&code=test-code`);
    } }
  };
  let refreshResponse = { access_token: 'renewed-token', expires_in: 1800 };
  let networkDown = false;
  const fetcher = async (url, options) => {
    if (url.endsWith('/oauth2/token')) {
      if (networkDown) throw new TypeError('Failed to fetch');
      const grant = options.body.get('grant_type');
      return { ok: true, json: async () => grant === 'refresh_token'
        ? refreshResponse
        : { access_token: 'test-token', expires_in: 3600, refresh_token: 'test-refresh', refresh_token_expires_in: 43200 } };
    }
    if (url.endsWith('/oauth2/revokeToken')) return { ok: true, json: async () => ({ success: true }) };
    return { ok: true, json: async () => ({ username: 'test-user' }) };
  };
  try {
    globalThis.location = new URL('https://jonpedder.github.io/mission-insights-teams-test/teams-host.html');
    globalThis.document = {
      getElementById: id => elements[id],
      visibilityState: 'visible',
      addEventListener(type, handler) { if (type === 'visibilitychange') visibilityHandler = handler; }
    };
    globalThis.microsoftTeams = teams;
    globalThis.fetch = fetcher;
    globalThis.window = {
      self: {}, top: {}, location, localStorage: savedSessions, crypto: webcrypto, fetch: fetcher,
      require: (modules, resolve) => resolve(identityManager), addEventListener() {}
    };
    globalThis.setTimeout = (fn, delay) => { const id = ++nextTimer; timers.set(id, { fn, delay }); return id; };
    globalThis.clearTimeout = id => timers.delete(id);
    Date.now = () => time;
    const { startTeamsHost } = await import('../src/teams-host.js');
    startTeamsHost(identityManager);
    assert.equal(elements.gate.dataset.state, 'signed-out');
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(button.disabled, false);
    assert.equal(typeof beforeSuspend, 'function');
    assert.equal(typeof onResume, 'function');
    assert.equal(beforeSuspendRegistrations, 1);
    assert.equal(onResumeRegistrations, 1);
    await button.handler();
    assert.equal(frame.hidden, false);
    assert.equal(elements.gate.hidden, true);
    assert.match(frame.src, /arcgis-auth-origin=/);
    assert.ok(savedSessions.getItem('mission-insights-teams-test-identity-v1'));

    credential = null;
    timers.clear();
    frame.hidden = true;
    elements.gate.hidden = false;
    button.disabled = true;
    startTeamsHost(identityManager);
    assert.equal(elements.gate.dataset.state, 'restoring');
    await new Promise(resolve => setImmediate(resolve));
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(frame.hidden, false);
    assert.equal(elements.gate.hidden, true);

    const activeFrameUrl = frame.src;
    const resume = onResume;
    resume({ contentUrl: location.href, entityId: 'mission-insights-teams-test' });
    assert.equal(frame.src, activeFrameUrl);
    assert.equal(frame.hidden, false);
    assert.equal(elements.gate.hidden, true);
    assert.equal(resumeNotifications, 1);
    assert.equal(beforeSuspendRegistrations, 3);
    assert.equal(onResumeRegistrations, 3);
    assert.ok(savedSessions.getItem('mission-insights-teams-test-arcgis-refresh-v1'));

    // Five minutes before expiry the host swaps in a renewed token without reloading Operations.
    const renewal = [...timers.values()].find(entry => entry.delay === 3300000);
    assert.ok(renewal);
    timers.clear();
    time += renewal.delay;
    await renewal.fn();
    assert.equal(credential.token, 'renewed-token');
    assert.equal(credential.userId, 'test-user');
    assert.equal(frame.src, activeFrameUrl);
    assert.match(savedSessions.getItem('mission-insights-teams-test-identity-v1'), /renewed-token/);

    // A frozen background tab can miss the renewal timer; returning after expiry renews instead of signing out.
    timers.clear();
    time = credential.expires + 60000;
    refreshResponse = { access_token: 'late-renewed-token', expires_in: 1800 };
    visibilityHandler();
    await new Promise(resolve => setImmediate(resolve));
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(credential.token, 'late-renewed-token');
    assert.equal(frame.src, activeFrameUrl);
    assert.equal(frame.hidden, false);
    assert.equal(elements.gate.hidden, true);
    assert.equal(elements.error.textContent, '');

    // If ArcGIS cannot be reached on return, the host keeps the session and retries a minute later.
    timers.clear();
    time = credential.expires + 60000;
    networkDown = true;
    visibilityHandler();
    await new Promise(resolve => setImmediate(resolve));
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(elements.gate.hidden, true);
    assert.equal(frame.src, activeFrameUrl);
    assert.ok(savedSessions.getItem('mission-insights-teams-test-arcgis-refresh-v1'));
    const retry = [...timers.values()].find(entry => entry.delay === 60000);
    assert.ok(retry);
    timers.clear();
    networkDown = false;
    refreshResponse = { access_token: 'retried-token', expires_in: 1800 };
    retry.fn();
    await new Promise(resolve => setImmediate(resolve));
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(credential.token, 'retried-token');
    assert.equal(elements.gate.hidden, true);

    // When ArcGIS refuses the refresh token, the session ends at expiry.
    refreshResponse = { error: { code: 400, error: 'invalid_grant' } };
    const failedRenewal = [...timers.values()].find(entry => entry.delay === 1500000);
    assert.ok(failedRenewal);
    timers.clear();
    time += failedRenewal.delay;
    await failedRenewal.fn();
    assert.equal(savedSessions.getItem('mission-insights-teams-test-arcgis-refresh-v1'), null);
    const timer = [...timers.values()].find(entry => entry.delay === 270000);
    assert.ok(timer);
    time += timer.delay;
    timer.fn();
    assert.equal(frame.hidden, true);
    assert.equal(frame.src, undefined);
    assert.equal(elements.gate.hidden, false);
    assert.equal(elements.gate.dataset.state, 'signed-out');
    assert.match(elements.error.textContent, /session expired/i);
    assert.equal(credential, null);
    assert.equal(savedSessions.getItem('mission-insights-teams-test-identity-v1'), null);
  } finally {
    Object.assign(globalThis, {
      window: original.window, document: original.document, location: original.location,
      microsoftTeams: original.microsoftTeams, fetch: original.fetch,
      setTimeout: original.setTimeout, clearTimeout: original.clearTimeout
    });
    Date.now = original.now;
  }
});

test('Teams sign-in asks ArcGIS for a 12-hour refresh token and never saves a longer one', () => {
  const popup = storage();
  const state = 'a'.repeat(43);
  prepareTeamsOAuthPopup(popup, `#${state}.${'b'.repeat(43)}.${Date.now()}`);
  assert.equal(new URL(getTeamsAuthorizeUrl(popup, state)).searchParams.get('expiration'), '720');

  const saved = storage();
  assert.equal(storeTeamsRefreshSession(saved, {
    portalUrl: teamsOAuth.portalUrl, clientId: teamsOAuth.clientId,
    refreshToken: 'test-refresh', refreshExpiresAt: Date.now() + 14 * 24 * 3600000
  }), true);
  const { expiresAt } = JSON.parse(saved.getItem('mission-insights-teams-test-arcgis-refresh-v1'));
  assert.ok(expiresAt <= Date.now() + 12 * 3600000);
});