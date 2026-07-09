// ---- Who is allowed to use the app ----
// Put your Gmail and your father's Gmail here.
// NOTE: the real security is in firestore.rules — keep BOTH lists in sync.
export const ALLOWED_EMAILS = [
  'your-email@gmail.com',
  'father-email@gmail.com',
];

export const CATEGORIES = [
  'Contribution', 'Structure Work', 'Electric Work', 'Wiring & Plumbing',
  'Grill Work', 'Stone Work', 'Materials', 'Labour', 'KSEB', 'House Warming', 'Misc',
];
