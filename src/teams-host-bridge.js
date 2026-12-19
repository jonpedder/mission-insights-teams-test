const requestType = 'arcgis:auth:requestCredential';
const signOutType = 'mission-insights-test:sign-out';

export function createHostMessageHandler({ frame, origin, allowedPaths, getCredential, signOut }) {
  return event => {
    if (event.origin !== origin || !frame.contentWindow || event.source !== frame.contentWindow) return;
    let path;
    try { path = event.source.location.pathname; } catch { return; }
    if (!allowedPaths.includes(path)) return;
    if (event.data?.type === signOutType) {
      signOut();
      return;
    }
    if (event.data?.type !== requestType) return;
    const credential = getCredential();
    if (!credential?.token || !Number.isFinite(credential.expires) || credential.expires <= Date.now() + 30000) {
      event.source.postMessage({ type: 'arcgis:auth:error', error: { name: 'SessionExpired', message: 'Sign in again.' } }, origin);
      signOut('expired');
      return;
    }
    event.source.postMessage({
      type: 'arcgis:auth:credential',
      credential: {
        server: credential.server, ssl: credential.ssl, expires: credential.expires,
        token: credential.token, userId: credential.userId
      }
    }, origin);
  };
}
