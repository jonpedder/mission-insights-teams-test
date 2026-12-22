import { initializeTeams, restoreTeamsCredential, signInToTeams } from './teams-auth.js';
import { teamsOAuth } from './teams-oauth.js';
import { createHostMessageHandler } from './teams-host-bridge.js';

const identityStorageKey = 'mission-insights-teams-test-identity-v1';

export function startupMark(step) {
  console.info(`[Mission host startup] ${step} at ${Math.round(performance.now())} ms`);
}

export function startTeamsHost(identityManager) {
  const gate = document.getElementById('gate');
  const frame = document.getElementById('app');
  const button = document.getElementById('signIn');
  const error = document.getElementById('error');
  const base = new URL('../', import.meta.url);
  const paths = ['index.html', 'approval.html', 'settings.html'].map(name => new URL(name, base).pathname);
  let expiryTimer;
  let suspensionWarning = '';

  function readStoredIdentity() {
    const serialized = window.localStorage.getItem(identityStorageKey);
    if (serialized === null) return null;
    let state;
    try {
      state = JSON.parse(serialized);
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      window.localStorage.removeItem(identityStorageKey);
      return null;
    }
    if (!state || typeof state !== 'object' || Array.isArray(state)) {
      window.localStorage.removeItem(identityStorageKey);
      return null;
    }
    return state;
  }

  function saveIdentity() {
    const serialized = JSON.stringify(identityManager.toJSON());
    if (!serialized) throw new Error('ArcGIS credential state could not be serialized.');
    window.localStorage.setItem(identityStorageKey, serialized);
  }

  function registerSuspensionHandlers() {
    const lifecycle = microsoftTeams.app.lifecycle;
    if (typeof lifecycle?.registerBeforeSuspendOrTerminateHandler !== 'function' ||
        typeof lifecycle?.registerOnResumeHandler !== 'function') {
      suspensionWarning = 'This Teams client may require sign-in again after switching tabs.';
      error.textContent = suspensionWarning;
      return;
    }
    try {
      lifecycle.registerBeforeSuspendOrTerminateHandler(() => {});
      lifecycle.registerOnResumeHandler(() => {
        registerSuspensionHandlers();
        microsoftTeams.app.notifySuccess();
      });
      suspensionWarning = '';
    } catch {
      suspensionWarning = 'Teams could not enable app suspension; switching tabs may require sign-in again.';
      error.textContent = suspensionWarning;
    }
  }

  function signOut(reason) {
    clearTimeout(expiryTimer);
    frame.hidden = true;
    frame.removeAttribute('src');
    identityManager.destroyCredentials();
    let storageError = false;
    try {
      window.localStorage.removeItem(identityStorageKey);
    } catch {
      storageError = true;
    }
    error.textContent = storageError
      ? 'Signed out in this tab, but the saved ArcGIS session could not be cleared from browser storage.'
      : reason === 'expired' ? 'Your session expired. Please sign in again.' : '';
    gate.hidden = false;
    button.disabled = false;
  }

  function openApp(credential) {
    const checkExpiry = () => {
      const remaining = credential.expires - Date.now() - 30000;
      if (remaining <= 0) {
        signOut('expired');
        return false;
      }
      expiryTimer = setTimeout(checkExpiry, Math.min(remaining, 2147483647));
      return true;
    };
    if (!checkExpiry()) return;
    const url = new URL('index.html', base);
    url.searchParams.set('arcgis-auth-origin', location.origin);
    url.searchParams.set('arcgis-auth-portal', `${teamsOAuth.portalUrl}/sharing/rest`);
    frame.src = url.href;
    startupMark('Operations iframe requested');
    gate.hidden = true;
    frame.hidden = false;
  }

  frame.addEventListener('load', () => {
    if (frame.getAttribute('src')) startupMark('Operations iframe loaded');
  });

  button.addEventListener('click', async () => {
    button.disabled = true;
    error.textContent = suspensionWarning;
    try {
      const credential = await signInToTeams(identityManager);
      saveIdentity();
      openApp(credential);
    } catch {
      identityManager.destroyCredentials();
      error.textContent = [suspensionWarning, 'Sign-in failed or the browser could not save the session. Please try again.'].filter(Boolean).join(' ');
    } finally {
      button.disabled = false;
    }
  });

  initializeTeams().then(async isTeams => {
    startupMark('Teams initialized');
    if (!isTeams) throw new Error('Open this test app in Microsoft Teams.');
    registerSuspensionHandlers();
    window.addEventListener('message', createHostMessageHandler({
      frame, origin: location.origin, allowedPaths: paths,
      getCredential: () => identityManager.findCredential(`${teamsOAuth.portalUrl}/sharing`),
      signOut
    }));
    try {
      const state = readStoredIdentity();
      if (state) {
        const credential = await restoreTeamsCredential(identityManager, state, window.fetch.bind(window));
        startupMark('saved credential verified');
        if (credential) {
          openApp(credential);
        } else {
          identityManager.destroyCredentials();
          window.localStorage.removeItem(identityStorageKey);
        }
      }
    } catch {
      error.textContent = 'The saved ArcGIS session could not be verified. Sign in again or retry.';
    }
    button.disabled = false;
  }).catch(() => {
    error.textContent = 'Unable to initialize the Teams test application. Open it in Teams and try again.';
  });
}
