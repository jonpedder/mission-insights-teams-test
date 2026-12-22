# Mission Insights Teams Test

This is a test-only integration. The app owner approved the test privacy and terms notices on December 19, 2026. The GitHub repository is public; review all files and history before publishing.

## Configuration

- Test app: `https://jonpedder.github.io/mission-insights-teams-test/index.html`
- ArcGIS portal: `https://publicsafety.maps.arcgis.com`
- The dedicated test OAuth registration must allow the site root URL, the exact Operations, Approval, and Settings page URLs, and the Teams callback URL. The owner confirmed the Settings URL was added.
- The Teams manifest supports a personal app and a channel tab, including private and shared channels. `teams-config.html` configures the channel tab. Private and shared channel support has not yet been live-tested; channel members still need their own authorized ArcGIS access.
- Teams opens a persistent host that authenticates once and passes its credential in memory to Operations, Approval, and Settings. Each page is gated until authentication. The standalone app retains ArcGIS browser redirect sign-in; Settings now requires authentication.
- Each personal or channel tab has its own initial sign-in. The test host opts into TeamsJS app suspension to try to retain its in-memory session across tab switches. This beta feature is best-effort; host termination, expiry, restart, or memory pressure can still require signing in again. No credentials are persisted by this feature, and SDK-managed persistence is unverified.
- Test browser storage keys, the ArcGIS SDK auth namespace, and workflow broadcast channel differ from production. GitHub Pages paths still share an origin; namespacing is not a security boundary.
- The production screenshot-refresh workflow is not included in this test repository because it targets the production site.
- Help uses illustrative diagrams rather than inherited live screenshots, which may contain identifying or operational information.

## Read-only test limitations

The test uses the existing operational services. Workflow Manager writes and Teams notifications are blocked by the test application's request guard and corresponding controls are disabled. The demographics action that writes audit comments is also disabled. This client-side guard is not an authorization boundary: use an account without edit or notification privileges for testing and confirm its access with an administrator. Other explicitly requested ArcGIS analysis or report functions may consume credits or access live data.

## Deployment and validation

1. Review the changes and public repository contents and history. Obtain approval before committing, pushing, enabling GitHub Pages, or uploading the Teams package.
2. Verify the approved notice URLs, manifest, icon files, and OAuth redirect registration. Publish the test site separately from production.
3. Package `teams-app/manifest.json`, `teams-app/color.png`, and `teams-app/outline.png` at the root of a ZIP. Install the test app according to the organization's Teams policy.
4. Update the installed test app using the versioned Teams package, then use an authorized read-only account to test the personal app and channel tab in Teams desktop and Teams browser. Verify initial sign-in, private alert data, Operations, Approval, Settings, no repeat sign-in during navigation, tab switching with app suspension, sign-out, and blocked write controls. Record whether tab switching requires sign-in; suspension isn't guaranteed. Test private and shared channels separately as appropriate, including external-member access.
5. Test standalone browser sign-in, navigation, sign-out, and refresh. Record prompts, errors, and untested cases without recording credentials or tokens.

Automated tests do not establish that live Teams sign-in, hosted redirects, permissions, the package, or private services work. The test flow does not promise silent sign-in or credential persistence.

## Test results

Before the persistent-host prototype, the app owner confirmed standalone Operations sign-in and Approval loading, and personal-app and standard-channel sign-in and Approval navigation in Teams desktop and browser. The owner also confirmed desktop and browser channel-tab sign-out and refresh, disabled Approval and Demographics controls, and loaded Operations map and alert information. The new persistent-host prototype still requires live testing.

Private and shared channels, including external-member access, remain untested. The account used for testing was not confirmed to be read-only; the test app's client-side safeguards do not replace service permissions.
