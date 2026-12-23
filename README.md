# ChatNova email verification

This static GitHub Pages site handles Firebase email action links for email verification, password reset, email recovery, and email changes. It accepts Firebase's `mode` and `oobCode` parameters and completes actions through the Firebase Authentication REST API. Verification and account-change actions require a visible confirmation click; password resets require a new password.

The Firebase Web API key in `verify.js` is public project configuration, not a password. The site does not collect credentials or store verification codes. It removes the action code from the browser address bar immediately and does not load third-party assets.

## Firebase setup

After GitHub Pages is live:

1. In Authentication → Templates → Email address verification, set the custom Action URL to the Pages site URL. Firebase applies this URL to all email templates, so the page handles the supported standard action types.
2. Keep the Firebase project API key restrictions configured to allow the site's origin if restrictions are enabled.

The app's current Firebase verification fallback uses the Firebase email template, so the custom Action URL controls where verification links open. The Firebase API key in `verify.js` is public project configuration, not a password. The site does not collect account credentials except for a requested password reset, which submits the new password directly to Firebase Authentication. It removes action codes from the address bar immediately and does not load third-party assets.
