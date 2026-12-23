# Mission Insights Teams Test

This is a test-only integration. The app owner approved the test privacy and terms notices on December 19, 2026. The GitHub repository is public; review all files and history before publishing.

## Configuration

- Test app: `https://jonpedder.github.io/mission-insights-teams-test/index.html`
- ArcGIS portal: `https://publicsafety.maps.arcgis.com`
- The dedicated test OAuth registration must allow the site root URL, the exact Operations, Approval, and Settings page URLs, and the Teams callback URL. The owner confirmed the Settings URL was added.
- The Teams manifest supports a personal app and a channel tab, including private and shared channels. `teams-config.html` configures the channel tab. Private and shared channel support has not yet been live-tested; channel members still need their own authorized ArcGIS access.
- Teams opens a persistent host that authenticates once and passes its credential in memory to Operations, Approval, and Settings. Each page is gated until authentication. The standalone app retains ArcGIS browser redirect sign-in; Settings now requires authentication.
- Each personal or channel tab has its own initial sign-in. The test host persists the ArcGIS IdentityManager state using its documented `toJSON()`/`initialize()` APIs so it can restore a still-valid credential after a Teams tab reload. This state contains sensitive credential material and is stored in browser `localStorage`; scripts served from other paths on the shared `jonpedder.github.io` origin can access it. Sign-out and detected expiration clear the saved state. ArcGIS access tokens from this sign-in flow last only 30 minutes, so the host also keeps the ArcGIS refresh token in `localStorage` (`mission-insights-teams-test-arcgis-refresh-v1`). Anything that can run script on the shared origin could use it to get new ArcGIS access until it expires. Sign-in asks ArcGIS for a 12-hour refresh token (`expiration=720`), and the host never saves one for longer. The host renews the access token 5 minutes before it expires and after a Teams tab reload, so you sign in about once a day. Browsers can delay or freeze timers in background tabs, so if the access token has already expired when the tab becomes visible, Teams resumes it, or Operations asks for a credential, the host first tries the refresh token and shows the sign-in screen only if renewal fails. Signing out deletes the refresh token and asks ArcGIS to revoke it.
- The test host also opts into TeamsJS app suspension, which is best-effort and may still be evicted. App suspension is not the credential persistence mechanism. Test browser storage keys and workflow broadcast channels differ from production, but GitHub Pages paths still share an origin; namespacing is not a security boundary.
- The production screenshot-refresh workflow is not included in this test repository because it targets the production site.
- Help uses illustrative diagrams rather than inherited live screenshots, which may contain identifying or operational information.

## Read-only test limitations

The test uses the existing operational services. Workflow Manager writes and Teams notifications are blocked by the test application's request guard and corresponding controls are disabled. The demographics action that writes audit comments is also disabled. This client-side guard is not an authorization boundary: use an account without edit or notification privileges for testing and confirm its access with an administrator. Other explicitly requested ArcGIS analysis or report functions may consume credits or access live data.

## Deployment and validation

1. Review the changes and public repository contents and history. Obtain approval before committing, pushing, enabling GitHub Pages, or uploading the Teams package.
2. Verify the approved notice URLs, manifest, icon files, and OAuth redirect registration. Publish the test site separately from production.
3. Package `teams-app/manifest.json`, `teams-app/color.png`, and `teams-app/outline.png` at the root of a ZIP. Install the test app according to the organization's Teams policy.
4. Update the installed test app using the versioned Teams package, then use an authorized read-only account to test the personal app and channel tab in Teams desktop and Teams browser. Verify initial sign-in, private alert data, Operations, Approval, Settings, restore after switching away and back while the credential is valid, reload recovery, sign-out clearing saved state, and sign-in after credential expiry. Record results; Teams app suspension is best-effort. Test private and shared channels separately as appropriate, including external-member access.
5. Test standalone browser sign-in, navigation, sign-out, and refresh. Record prompts, errors, and untested cases without recording credentials or tokens.

Automated tests do not establish that live Teams sign-in, hosted redirects, permissions, the package, private services, or ArcGIS SDK serialization in the hosted browser work. The host restores a serialized credential only when ArcGIS verifies it and it has not expired; an expired credential is replaced only through the saved refresh token.

## Test results

Before the persistent-host prototype, the app owner confirmed standalone Operations sign-in and Approval loading, and personal-app and standard-channel sign-in and Approval navigation in Teams desktop and browser. The owner also confirmed desktop and browser channel-tab sign-out and refresh, disabled Approval and Demographics controls, and loaded Operations map and alert information.

With the SDK-backed restore deployed, the app owner signed in on new Teams desktop and confirmed Mission Insights reopened without another sign-in on repeated switches to Asset Management Test and back. Mission Insights took longer to load than Asset Management and showed a blue spinner for about eight seconds on a repeat switch. The apps showed different reload indicators; the source of the delay was not measured. Sign-out, expiry, full Teams restart, and Teams browser recovery have not yet been retested with SDK-backed restore.

The hosted Operations page starts loading its map after authentication without waiting for the display-name lookup. Compare time to the Operations screen and time to the first alerts separately when retesting; this change does not remove Teams startup, ArcGIS credential verification, or map and alert requests.

The Operations map now applies its saved incident-time filter to the Web Map before creating the view, and its incident-list query requests only the fields used for the queue. This is intended to prevent initial drawing of out-of-range points; live performance with the authorized service still needs retesting.

After that change, the app owner reported fast loading of the map layers and alert data, and a blue spinner lasting about 5 seconds. Temporary console timing marks are enabled to locate the remaining delay: the host page logs `[Mission host startup]` lines, and the Operations iframe logs `[Mission startup]` lines. Each document measures from its own start, so add the host's "Operations iframe requested" time to the Operations times.

A restored-session run measured about 1.3 seconds in the host and about 5.5 seconds in Operations; loading every Web Map layer before creating the map took about 3.2 seconds. Operations now loads only the Web Map and Watch Alerts layer before creating the map, lets the map load other layers while drawing, and queries alerts while the Watch Alerts layer view is created.

An 8:23 a.m. test on 2026-12-23 in Teams on the web failed: Mission Insights, left open in the background after a 7:46 a.m. sign-in, showed "Your session expired" even though a refresh restored the session. The host now tries the refresh token before signing out (`a90df5f`). After that change, the app owner restarted both test apps at 8:36 a.m. and left the tabs in the background. At about 9:25 a.m., after their 30-minute access tokens had expired, both apps reopened on a tab switch without a sign-in prompt. Teams desktop, full Teams restart, and refresh-token expiry after 12 hours were not retested with this build.

In Teams desktop, the app owner signed in to both test apps at 9:28 a.m. and left them in the background. At about 10:34 a.m., both reopened on a tab switch without a sign-in prompt. Mission Insights loaded quickly; Asset Management took a few seconds to load its layers. A full Teams restart and refresh-token expiry after 12 hours remain untested.

Private and shared channels, including external-member access, remain untested. The account used for testing was not confirmed to be read-only; the test app's client-side safeguards do not replace service permissions.
