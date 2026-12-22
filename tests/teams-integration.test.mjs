import test from "node:test";
import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import { assertReadOnlyWorkflowRequest } from "../src/read-only.js";
import { authenticateTeamsOAuth, consumeTeamsOAuthResult, prepareTeamsOAuthPopup, teamsOAuth } from "../src/teams-oauth.js";
import { signInToTeams } from "../src/teams-auth.js";

function storage() {
  const records = new Map();
  return {
    records,
    setItem(key, value) { records.set(key, value); },
    getItem(key) { return records.get(key) ?? null; },
    removeItem(key) { records.delete(key); }
  };
}

test("read-only workflow guard allows searches and rejects edits and notification jobs", () => {
  for (const [path, method] of [["jobs/search", "POST"], ["jobs/abc-123?extProps=true", "GET"], ["jobs/abc/comments", "GET"], ["jobs/abc/history", "GET"]]) {
    assert.doesNotThrow(() => assertReadOnlyWorkflowRequest(path, method));
  }
  for (const [path, method] of [["jobs/abc/update", "POST"], ["jobs/abc/comments", "POST"], ["jobTemplates/template/job", "POST"], ["jobs/search", "DELETE"], ["jobs/../admin", "GET"]]) {
    assert.throws(() => assertReadOnlyWorkflowRequest(path, method), /disabled/);
  }
});

test("Teams OAuth exchanges the code in the initiating tab without storing the verifier or tokens", async () => {
  const parent = storage();
  const popup = storage();
  let challenge;
  const credential = await authenticateTeamsOAuth({
    storage: parent,
    crypto: webcrypto,
    origin: new URL(teamsOAuth.redirectUri).origin,
    teams: { authentication: { authenticate: async ({ url }) => {
      const state = prepareTeamsOAuthPopup(popup, new URL(url).hash);
      const record = JSON.parse([...parent.records.values()][0]);
      challenge = record.challenge;
      assert.deepEqual(Object.keys(record).sort(), ["challenge", "createdAt", "state"]);
      return consumeTeamsOAuthResult(popup, new URLSearchParams({ state, code: "test-code" }).toString());
    } } },
    fetcher: async (_url, options) => {
      const verifier = options.body.get("code_verifier");
      const digest = await webcrypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
      assert.equal(Buffer.from(digest).toString("base64url"), challenge);
      assert.ok([...parent.records.values()].every(value => !value.includes(verifier)));
      return { ok: true, json: async () => ({ access_token: "test-token", expires_in: 3600 }) };
    }
  });
  assert.equal(credential.accessToken, "test-token");
  assert.equal(parent.records.size, 0);
  assert.equal(popup.records.size, 0);
});

test("cancelled Teams authentication clears its attempt", async () => {
  const parent = storage();
  await assert.rejects(authenticateTeamsOAuth({
    storage: parent,
    crypto: webcrypto,
    origin: new URL(teamsOAuth.redirectUri).origin,
    teams: { authentication: { authenticate: async () => { throw new Error("cancelled"); } } },
    fetcher: async () => { throw new Error("unexpected exchange"); }
  }), /cancelled/);
  assert.equal(parent.records.size, 0);
});

test("Teams credential verification supplies the authenticated username and destroys rejected credentials", async () => {
  const originalWindow = globalThis.window;
  const originalTeams = globalThis.microsoftTeams;
  const originalFetch = globalThis.fetch;
  try {
    for (const valid of [true, false]) {
      const parent = storage();
      const popup = storage();
      let credential;
      const identity = {
        registerToken(options) {
          credential = { ...options, destroyed: false, destroy() { this.destroyed = true; } };
        },
        findCredential() { return credential; }
      };
      globalThis.microsoftTeams = { authentication: { authenticate: async ({ url }) => {
        const state = prepareTeamsOAuthPopup(popup, new URL(url).hash);
        return consumeTeamsOAuthResult(popup, new URLSearchParams({ state, code: "test-code" }).toString());
      } } };
      globalThis.fetch = async (url) => url.endsWith("/token")
        ? { ok: true, json: async () => ({ access_token: "test-token", expires_in: 3600 }) }
        : { ok: valid, json: async () => ({ username: "test-user" }) };
      globalThis.window = {
        localStorage: parent,
        crypto: webcrypto,
        fetch: globalThis.fetch,
        location: { origin: new URL(teamsOAuth.redirectUri).origin }
      };
      if (valid) {
        assert.equal((await signInToTeams(identity)).userId, "test-user");
      } else {
        await assert.rejects(signInToTeams(identity), /could not be verified/);
        assert.equal(credential.destroyed, true);
      }
    }
  } finally {
    globalThis.window = originalWindow;
    globalThis.microsoftTeams = originalTeams;
    globalThis.fetch = originalFetch;
  }
});

test("both application pages use hosted authentication and enforce test read-only mode", async () => {
  for (const name of ["index.html", "approval.html"]) {
    const text = await readFile(new URL(`../${name}`, import.meta.url), "utf8");
    assert.match(text, /assertReadOnlyWorkflowRequest\(path,method\)/);
    assert.match(text, /isHostedPage\(\)\?Promise\.resolve\(false\):initializeTeams\(\)/);
    assert.match(text, /teamsMode\?await signInToTeams\(IdentityManager\)/);
    assert.match(text, /TEST · READ ONLY/);
    assert.match(text, /authNamespace:'mission-insights-teams-test'/);
  }
});

test("hosted Operations starts the map after authentication without waiting for the profile", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const start = html.indexOf("async function authenticate(");
  const end = html.indexOf("function createAnalysisPanel(", start);
  const elements = { authScreen: { hidden: false }, authError: {}, authLoading: {}, signInBtn: {} };
  const app = { inert: true };
  let resolveCredential;
  const credential = new Promise(resolve => { resolveCredential = resolve; });
  let resolveProfile;
  const profile = new Promise(resolve => { resolveProfile = resolve; });
  let mapStarted = false;
  const authenticate = runInNewContext(`${html.slice(start, end)}\nauthenticate;`, {
    $: id => elements[id],
    document: { querySelector: () => app },
    teamsMode: false,
    IdentityManager: { checkSignInStatus: () => credential },
    PORTAL: "https://example.com",
    startupMark: () => {},
    state: {},
    isHostedPage: () => true,
    loadAuthenticatedUser: () => profile,
    init: () => { mapStarted = true; }
  });
  const signIn = authenticate();
  assert.equal(app.inert, true);
  assert.equal(mapStarted, false);
  resolveCredential({});
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements.authScreen.hidden, true);
  assert.equal(app.inert, false);
  assert.equal(mapStarted, true);
  resolveProfile();
  await signIn;
});

test("channel configuration points to the isolated test application", async () => {
  const text = await readFile(new URL("../teams-config.html", import.meta.url), "utf8");
  assert.match(text, /pages\.config\.registerOnSaveHandler/);
  assert.match(text, /contentUrl: "https:\/\/jonpedder\.github\.io\/mission-insights-teams-test\/teams-host\.html"/);
  assert.doesNotMatch(text, /github\.io\/ca_security_ops/);
});
