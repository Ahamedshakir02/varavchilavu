# Varavchilavu Project Structure and How It Works

This document explains the purpose of every main file and folder in the `varavchilavu` repo, how the app is structured, and how the pieces work together.

## Project overview

`varavchilavu` is a Vite + React + Tailwind project with Firebase used for authentication and Firestore for real-time data storage. It is an account book app designed for two allowed Gmail users to track house expenses and income.

## Root files

- `package.json`
  - Declares the project name, version, and runtime type (`module`).
  - Defines scripts:
    - `npm run dev` → starts the local development server using Vite.
    - `npm run build` → creates a production build.
    - `npm run preview` → serves the built app for preview.
  - Lists dependencies:
    - `react`, `react-dom` for the UI.
    - `firebase` for authentication and Firestore.
    - `lucide-react` for icon components.
  - Lists dev dependencies:
    - `vite` for build tooling.
    - `@vitejs/plugin-react` for React support.
    - `tailwindcss` and `@tailwindcss/vite` for styling.

- `index.html`
  - The HTML entry point for the app.
  - Sets the language to Malayalam (`lang="ml"`).
  - Includes metadata for viewport and theme color.
  - Contains the `div#root` element where React renders the application.
  - Loads `src/main.jsx` as a JavaScript module.

- `vite.config.js`
  - Configures Vite to use React and Tailwind CSS plugins.
  - This file enables JSX support, fast refresh, and Tailwind build integration.

- `README.md`
  - Provides high-level setup instructions for Firebase and deployment.
  - Explains how to configure authentication and Firestore security.
  - Describes how to run the app locally and how to deploy.

- `firestore.rules`
  - Contains the real Firestore security rules used by Firebase.
  - Defines `isAllowed()` to permit only specific Gmail accounts.
  - Grants read and write access only for documents in the `entries` collection if the user is authorized.
  - Locks all other Firestore paths.

- `firestore.indexes.json`
  - Used by Firebase to store Firestore index definitions when needed.
  - In this app, it may be present for Firestore indexing configuration or future queries.

## `src/` files

- `src/main.jsx`
  - Application bootstrap file.
  - Imports the global CSS from `src/index.css`.
  - Imports the root `App` component.
  - Uses `ReactDOM.createRoot` to mount the React app into the `root` DOM node.
  - Wraps `App` in `React.StrictMode` for development checks.

- `src/index.css`
  - Imports Tailwind CSS.
  - This file is the global stylesheet for the app.
  - Tailwind utilities are generated from this import during build.

- `src/firebase.js`
  - Sets up Firebase for the app.
  - Imports `initializeApp` from Firebase, plus Auth and Firestore.
  - Exports:
    - `auth` for authentication operations.
    - `googleProvider` for Google Sign-In.
    - `db` for Firestore database operations.
  - Contains a `firebaseConfig` object with the Firebase project credentials.
  - Initializes Firebase and analytics.

- `src/config.js`
  - Stores application configuration values.
  - `ALLOWED_EMAILS` is a list of Gmail addresses allowed to use the app.
    - This list is used in the UI as a second layer of access control.
  - `CATEGORIES` defines the category options shown in the app for entries.
    - Example categories: `Contribution`, `Structure Work`, `Electric Work`, `Materials`, etc.

- `src/seedData.js`
  - Contains the verified seed dataset transcribed from the handwritten account book.
  - The array `SEED` includes entries with fields:
    - `dir`: `in` or `out`.
    - `date`: ISO date string `YYYY-MM-DD`.
    - `category`: expense or income category.
    - `desc`: description text.
    - `party`: party name or source/destination.
    - `amount`: numeric amount.
    - a final `false` value for legacy structure, not used by the app logic.
  - The app uses this file for a one-time import into Firestore when the database is empty.

- `src/App.jsx`
  - The main application component.
  - Handles authentication state and access control.
  - Uses Firebase Auth's `onAuthStateChanged` to detect sign-in state.
  - Renders one of three states:
    - Loading state while auth is initializing.
    - Sign-in prompt if no user is signed in.
    - Access denied message if the signed-in user email is not in `ALLOWED_EMAILS`.
  - If the user is allowed, renders the `Tracker` component and passes the `user` object.
  - Includes a small `Center` helper component for centered welcome and error screens.

- `src/Tracker.jsx`
  - The core app interface and logic for tracking entries.
  - Uses Firestore to load and sync entries in real time.
  - Key responsibilities:
    - Subscribe to `entries` collection with `onSnapshot` for live updates.
    - Maintain local UI state:
      - `entries` data
      - filters: `dirFilter`, `catFilter`
      - search query `query`
      - visibility of the entry form (`showForm`)
      - currently editing entry (`editing`)
      - seed import progress (`seeding`)
    - Compute totals for income, expenses, and balance using `useMemo`.
    - Compute `visible` filtered entries using search and selected filters.
    - Provide Firestore operations:
      - `saveEntry` for add / edit.
      - `removeEntry` for delete.
      - `importSeed` to import `src/seedData.js` into Firestore when empty.
      - `exportCSV` to download entries as a CSV file.
    - Render the user interface:
      - Header with user email and sign-out.
      - Balance summary cards for income, expenses, and balance.
      - Filter controls for direction and category.
      - Search input.
      - Button to export CSV.
      - Import banner when the collection is empty.
      - List of entries sorted by date.
      - Row styling to distinguish `in` versus `out` entries.
  - The Tracker UI is built using Tailwind utility classes and icons from `lucide-react`.

## How the app works end to end

1. User opens the app in a browser.
2. React renders `App` inside `src/main.jsx`.
3. `App` checks Firebase Auth state:
   - if not signed in, it shows a Google Sign-In button.
   - if signed in, it verifies the user email against `ALLOWED_EMAILS`.
4. If authorized, `App` renders `Tracker`.
5. `Tracker` attaches a Firestore listener to the `entries` collection.
   - Firestore sends live updates when documents change.
   - `entries` are stored as documents with fields like `dir`, `date`, `category`, `desc`, `party`, `amount`, `createdBy`, `createdAt`.
6. The UI shows totals and a list of entries.
7. Users can filter entries by direction and category, search text, and export the entire dataset as CSV.
8. If the Firestore collection is empty, the app offers a one-time import from the verified seed data.
   - The seeded documents are written with `source: 'book'` and metadata (`createdBy`, `createdAt`).
9. When the user signs out, the state returns to the sign-in screen.

## Firebase security model

- `src/firebase.js` connects the app to the Firebase project.
- `firestore.rules` enforces access control on the server side.
- The app can only read and write `entries` if the signed-in user's email is in the allowlist.
- UI-level checks in `src/App.jsx` are convenience only; the true protection is in Firestore rules.

## Important behavior notes

- The app is designed for two or a small set of known users only.
- Data sync is live across devices because Firestore `onSnapshot` updates automatically.
- `src/config.js` must be kept in sync with `firestore.rules` for the allowed email list.
- `exportCSV` generates a download from the currently stored Firestore dataset.
- The seed import is safe to use only once while the database is still empty.

## Useful files summary

- `src/App.jsx` — authentication, allowed-user gating, app shell.
- `src/Tracker.jsx` — real-time Firestore data listing, filtering, totals, import/export.
- `src/firebase.js` — Firebase project initialization and exports.
- `src/config.js` — allowed users and category options.
- `src/seedData.js` — verified historical account-book data used for import.
- `src/main.jsx` — React bootstrap.
- `src/index.css` — Tailwind import and global styling.
- `vite.config.js` — Vite plugin configuration.
- `index.html` — browser document shell.
- `firestore.rules` — server-side access rules.
- `README.md` — setup and deployment instructions.

## Recommended next steps

- Keep `firestore.rules` and `src/config.js` email allow lists synchronized.
- If you change categories, update `CATEGORIES` in `src/config.js`.
- To add new fields, migrate both Firestore writes in `Tracker.jsx` and the export logic.
- Use `npm run dev` for local development and `npm run build` before deployment.
