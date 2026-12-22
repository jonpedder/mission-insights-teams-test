import { initializeTeams, signInToTeams } from './teams-auth.js';
import { teamsOAuth } from './teams-oauth.js';
import { createHostMessageHandler } from './teams-host-bridge.js';

export function startTeamsHost(identityManager) {
  const gate = document.getElementById('gate');
  const frame = document.getElementById('app');
  const button = document.getElementById('signIn');
  const error = document.getElementById('error');
  const base = new URL('../', import.meta.url);
  const paths = ['index.html', 'approval.html', 'settings.html'].map(name => new URL(name, base).pathname);
  let expiryTimer;
  let suspensionWarning = '';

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
    error.textContent = reason === 'expired' ? 'Your session expired. Please sign in again.' : '';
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
    gate.hidden = true;
    frame.hidden = false;
  }

  button.addEventListener('click', async () => {
    button.disabled = true;
    error.textContent = suspensionWarning;
    try {
      const credential = await signInToTeams(identityManager);
      openApp(credential);
    } catch {
      error.textContent = [suspensionWarning, 'Sign-in failed or was cancelled. Please try again.'].filter(Boolean).join(' ');
    } finally {
      button.disabled = false;
    }
  });

  initializeTeams().then(isTeams => {
    if (!isTeams) throw new Error('Open this test app in Microsoft Teams.');
    registerSuspensionHandlers();
    window.addEventListener('message', createHostMessageHandler({
      frame, origin: location.origin, allowedPaths: paths,
      getCredential: () => identityManager.findCredential(`${teamsOAuth.portalUrl}/sharing`),
      signOut
    }));
    button.disabled = false;
  }).catch(() => {
    error.textContent = 'Unable to initialize the Teams test application. Open it in Teams and try again.';
  });
}
