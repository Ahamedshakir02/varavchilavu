import React, { useState, useEffect } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleProvider } from './firebase';
import { ALLOWED_EMAILS } from './config';
import Tracker from './Tracker';
import { LogIn, LogOut, ShieldX } from 'lucide-react';

export default function App() {
  const [user, setUser] = useState(undefined); // undefined = loading

  useEffect(() => onAuthStateChanged(auth, (u) => setUser(u)), []);

  if (user === undefined) {
    return <Center>Loading…</Center>;
  }

  if (!user) {
    return (
      <Center>
        <div className="text-center px-6">
          <h1 className="text-3xl font-bold text-stone-900 mb-1">വരവ് ചിലവ്</h1>
          <p className="text-sm text-stone-500 mb-8">House account · varav &amp; chilav</p>
          <button
            onClick={() => signInWithPopup(auth, googleProvider).catch((e) => alert(e.message))}
            className="inline-flex items-center gap-2 bg-stone-900 text-white rounded-xl px-6 py-3 font-medium"
          >
            <LogIn size={18} /> Sign in with Google
          </button>
        </div>
      </Center>
    );
  }

  if (!ALLOWED_EMAILS.includes(user.email)) {
    return (
      <Center>
        <div className="text-center px-6">
          <ShieldX size={40} className="mx-auto text-rose-400 mb-3" />
          <p className="text-stone-800 font-medium mb-1">This account is not allowed.</p>
          <p className="text-sm text-stone-500 mb-6">{user.email}</p>
          <button
            onClick={() => signOut(auth)}
            className="inline-flex items-center gap-2 border border-stone-300 rounded-xl px-5 py-2.5 text-sm text-stone-700"
          >
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </Center>
    );
  }

  return <Tracker user={user} />;
}

function Center({ children }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-stone-100 text-stone-500">
      {children}
    </div>
  );
}
