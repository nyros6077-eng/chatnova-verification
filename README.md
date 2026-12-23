# ChatNova email verification

This static GitHub Pages site completes Firebase email verification. It accepts Firebase's `mode=verifyEmail` and `oobCode` action-link parameters, applies the one-time code through the Firebase Authentication REST API, and displays a success or recovery message.

The Firebase Web API key in `verify.js` is public project configuration, not a password. The site does not collect credentials or store verification codes. It removes the action code from the browser address bar immediately and does not load third-party assets.

## Firebase setup

After GitHub Pages is live:

1. Add the Pages host (for example, `nyros6077-eng.github.io`) to Firebase Authentication's authorised domains.
2. In Authentication → Templates → Email address verification, set the Action URL to the Pages site URL.
3. Keep the Firebase project API key restrictions configured to allow the site's origin if restrictions are enabled.

The app's current Firebase verification fallback uses the Firebase email template, so the template Action URL controls where verification links open.
