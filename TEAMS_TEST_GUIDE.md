# Mission Insights Teams Test

This is a test-only integration. The app owner approved the test privacy and terms notices on December 19, 2026. The GitHub repository is public; review all files and history before publishing.

## Configuration

- Test app: `https://jonpedder.github.io/mission-insights-teams-test/index.html`
- ArcGIS portal: `https://publicsafety.maps.arcgis.com`
- The dedicated test OAuth registration must allow the site root URL, the exact Operations and Approval page URLs, and the Teams callback URL.
- The Teams manifest supports a personal app and a channel tab, including private and shared channels. `teams-config.html` configures the channel tab. Private and shared channel support has not yet been live-tested; channel members still need their own authorized ArcGIS access.
- The Operations and Approval pages use the Teams popup flow inside Teams and preserve browser redirect sign-in outside Teams. Navigation between pages may require another explicit sign-in.
- Test browser storage keys, the ArcGIS SDK auth namespace, and workflow broadcast channel differ from production. GitHub Pages paths still share an origin; namespacing is not a security boundary.
- The production screenshot-refresh workflow is not included in this test repository because it targets the production site.
- Help uses illustrative diagrams rather than inherited live screenshots, which may contain identifying or operational information.

## Read-only test limitations

The test uses the existing operational services. Workflow Manager writes and Teams notifications are blocked by the test application's request guard and corresponding controls are disabled. The demographics action that writes audit comments is also disabled. This client-side guard is not an authorization boundary: use an account without edit or notification privileges for testing and confirm its access with an administrator. Other explicitly requested ArcGIS analysis or report functions may consume credits or access live data.

## Deployment and validation

1. Review the changes and public repository contents and history. Obtain approval before committing, pushing, enabling GitHub Pages, or uploading the Teams package.
2. Verify the approved notice URLs, manifest, icon files, and OAuth redirect registration. Publish the test site separately from production.
3. Package `teams-app/manifest.json`, `teams-app/color.png`, and `teams-app/outline.png` at the root of a ZIP. Install the test app according to the organization's Teams policy.
4. With an authorized read-only account, test the personal app and channel tab in Teams desktop and Teams browser. Test standard, private, and shared channels as appropriate, including access by external members where applicable. Verify the test URL, sign-in, private alert data, Operations and Approval navigation, explicit reauthentication, sign-out, and blocked write controls.
5. Test standalone browser sign-in, navigation, sign-out, and refresh. Record prompts, errors, and untested cases without recording credentials or tokens.

Automated tests do not establish that live Teams sign-in, hosted redirects, permissions, the package, or private services work. The test flow does not promise silent sign-in or credential persistence.

## Test results

On December 19, 2026, the app owner confirmed standalone Operations sign-in and Approval loading, and personal-app and standard-channel sign-in and Approval navigation in Teams desktop and browser. The owner also confirmed desktop and browser channel-tab sign-out and refresh, disabled Approval and Demographics controls, and loaded Operations map and alert information.

Private and shared channels, including external-member access, remain untested. The account used for testing was not confirmed to be read-only; the test app's client-side safeguards do not replace service permissions.
