import { configureGate, showSignedIn, showSignedOut } from './auth-gate.js?v=20261229-1';
import { isHostedPage } from './teams-child.js';
import { initializeTeams, signInToTeams } from './teams-auth.js';
import { teamsOAuth } from './teams-oauth.js';

async function initialize() {
  const [{ default: identityManager }, { default: OAuthInfo }] = await Promise.all([
    import('https://js.arcgis.com/5.0/@arcgis/core/identity/IdentityManager.js'),
    import('https://js.arcgis.com/5.0/@arcgis/core/identity/OAuthInfo.js')
  ]);
  identityManager.registerOAuthInfos([new OAuthInfo({
    appId: teamsOAuth.clientId,
    portalUrl: teamsOAuth.portalUrl,
    popup: false,
    authNamespace: 'mission-insights-teams-test'
  })]);
  const teamsMode = isHostedPage() ? false : await initializeTeams();
  const resource = `${teamsOAuth.portalUrl}/sharing`;
  configureGate(async () => {
    if (teamsMode) await signInToTeams(identityManager);
    else await identityManager.getCredential(resource);
    showSignedIn();
  });
  try {
    await identityManager.checkSignInStatus(resource);
    showSignedIn();
  } catch {
    showSignedOut('Sign in to open Settings & Help.');
  }
}

initialize().catch(() => {
  showSignedOut('Unable to initialize ArcGIS sign-in. Reload the page or contact the app owner.');
});
