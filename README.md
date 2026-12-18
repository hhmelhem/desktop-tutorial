# Leaf

Personal library for Cloud Computing 507333. Readers sign up with email and password, keep private notes, search by title or author, filter by reading status and manage their own books.

[Open Leaf on Firebase Hosting](https://leaf-cloud-library.web.app/)

## Run locally

Use Node.js 22 or 24 with npm and Java 21 on PATH. The first run needs internet for packages and emulator downloads. Run from the directory containing package.json.

    npm ci
    npm start

Open http://127.0.0.1:5000 and create a test account. The Emulator Suite UI is at http://127.0.0.1:4000. Stop with Ctrl+C. Emulator data is temporary. Never enter a real password in an emulator.

## Automated verification

Stop any existing emulators before this command. The Playwright browser installation is only needed once.

    npx playwright install chromium
    npm test

On Linux, Playwright may also request system libraries. Alternatively set CHROME_PATH to an existing Chromium executable. The rules test asserts 24 results. Expected denials print PERMISSION_DENIED. Two Playwright scenarios then verify accounts, CRUD, account isolation, validation and small viewports. Screenshots appear under evidence/. On a running local suite use npm run check. The tests always use demo-leaf and local emulator addresses.

## Deploy a new Firebase project

1. Use a dedicated, instructor-approved Firebase Spark project without a billing account. Register a Web app in Project settings. Enable the Email/Password provider in Authentication and create the default Cloud Firestore database in production mode. Use classic Firebase Hosting.
2. Run npm ci if dependencies are absent, then run the following commands with the real project ID. Deployment replaces that project's Firestore rules and Hosting release. Do not target another application.

       npx firebase login
       npm run publishsite -- YOUR_PROJECT_ID

3. Open the HTTPS address from the CLI. Hosting serves the registered web app configuration at /__/firebase/init.json. Only localhost and 127.0.0.1 activate emulators. The predeploy hook builds dist/ automatically. No Admin SDK key is needed.
4. Confirm a new account can save a book, refresh and sign in on another device. Confirm a second account sees an empty collection. Check the deployed Firestore rules and the Firebase Console records. Save redacted evidence before submission.

## Code map

- src/index.html and src/style.css define accessible forms, responsive shelf and dialogs.
- src/app.js handles user events, view state, validation and safe text rendering.
- src/cloud.js handles Firebase Authentication and Firestore operations. Each authenticated user subscribes only to users/{uid}/books.
- firestore.rules enforces ownership, exact fields, types, length limits, allowed status and a server timestamp.
- architecture.dot is the Graphviz source for the architecture diagram.
- tests/rules.mjs and tests/library.spec.js contain executable checks.
- node build.mjs --preview also writes a separate, offline in-memory UI sample in the parent directory. It has no sign-in or cloud persistence and is never deployed.

The client loads the complete private shelf. Use pagination for larger collections. An active connection is required for confirmed writes. The session ends on sign-out or when the browser session ends. Accounts do not share books. Restrict console access to project administrators. The login illustration was generated for Leaf.

## Empty shelf design

The second illustration uses a dedicated sprite in src/shelf-art.png. The login picture stays unchanged. The offline preview starts with no books and resets on refresh. Open Leaf-Shelf-Preview.html for a local demo, or use the live site to save books.
