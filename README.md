# വരവ് ചിലവ് · Varavchilavu

Shared house-construction account book. Two users (you + Uppa), live sync
between phones, Google sign-in, nobody else can read or write.

Stack: Vite + React + Tailwind v4 + Firebase (Auth + Firestore).

---

## 1. Firebase setup (one time, ~10 min)

1. Go to https://console.firebase.google.com → **Add project** → name it `varavchilavu`.
   Disable Analytics (not needed).
2. **Build → Authentication → Get started → Sign-in method → Google → Enable.**
3. **Build → Firestore Database → Create database** → Start in *production mode* →
   location `asia-south1` (Mumbai).
4. **Project settings (gear) → General → Your apps → Web (</>)** → register app
   `varavchilavu` → copy the `firebaseConfig` object.

## 2. Configure the code

1. Paste the config into `src/firebase.js`.
2. Put the two Gmail addresses in **both**:
   - `src/config.js` → `ALLOWED_EMAILS`
   - `firestore.rules` → `isAllowed()`
   (config.js is just UX; firestore.rules is the real security)
3. Deploy the rules: Firebase Console → Firestore → **Rules** tab → paste the
   contents of `firestore.rules` → Publish.
   (Or `npx firebase-tools deploy --only firestore:rules` if you use the CLI.)

## 3. Run locally

```bash
npm install
npm run dev
```

Sign in with your Google account. The app will show an **Import** banner —
click it once to load the 91 verified entries from the account book.

## 4. Deploy (Vercel)

```bash
npm run build        # sanity check
```

Push to GitHub → import repo on vercel.com → framework preset **Vite** →
Deploy. No env vars needed (Firebase web config is not a secret; the
Firestore rules are what protect the data).

Then in Firebase Console → **Authentication → Settings → Authorized domains** →
add your `*.vercel.app` domain, or Google sign-in will be blocked on production.

## 5. For Uppa's phone

Open the Vercel URL in Chrome → sign in with his Gmail → browser menu →
**Add to Home screen**. It behaves like an app from then on.

---

## Notes

- Data model: one Firestore collection `entries`
  `{ dir: 'in'|'out', date: 'YYYY-MM-DD', category, desc, party, amount, createdBy, createdAt }`
- Every edit records who made it (`createdBy` / `updatedBy`).
- The **Import** banner appears only while the database is empty — it can't
  duplicate data later.
- CSV export button gives a full backup anytime. Do it occasionally.
