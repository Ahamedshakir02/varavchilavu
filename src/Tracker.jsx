import React, { useState, useEffect, useMemo } from 'react';
import {
  collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc,
  writeBatch, serverTimestamp,
} from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import { db, auth } from './firebase';
import { CATEGORIES } from './config';
import { SEED } from './seedData';
import {
  Plus, Search, Download, Trash2, Pencil, X, TrendingUp, TrendingDown,
  Wallet, Check, LogOut, CloudUpload,
} from 'lucide-react';

const COL = 'entries';
const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');
const fmtDate = (d) => {
  if (!d) return '';
  const [y, m, day] = d.split('-');
  return `${day}/${m}/${y.slice(2)}`;
};

export default function Tracker({ user }) {
  const [entries, setEntries] = useState(null); // null = loading
  const [dirFilter, setDirFilter] = useState('all');
  const [catFilter, setCatFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [seeding, setSeeding] = useState(false);

  // Live sync — every edit from any signed-in device appears instantly.
  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, COL),
      (snap) => setEntries(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (err) => { console.error(err); alert('Could not load data: ' + err.message); }
    );
    return unsub;
  }, []);

  const totals = useMemo(() => {
    let inSum = 0, outSum = 0;
    for (const e of entries || []) {
      if (e.dir === 'in') inSum += Number(e.amount || 0);
      else outSum += Number(e.amount || 0);
    }
    return { inSum, outSum, bal: inSum - outSum };
  }, [entries]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (entries || [])
      .filter((e) => dirFilter === 'all' || e.dir === dirFilter)
      .filter((e) => catFilter === 'all' || e.category === catFilter)
      .filter((e) => !q || [e.desc, e.party, e.category, e.date].join(' ').toLowerCase().includes(q))
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  }, [entries, dirFilter, catFilter, query]);

  const saveEntry = async (data) => {
    try {
      if (editing) {
        await updateDoc(doc(db, COL, editing.id), {
          ...data, updatedBy: user.email, updatedAt: serverTimestamp(),
        });
      } else {
        await addDoc(collection(db, COL), {
          ...data, createdBy: user.email, createdAt: serverTimestamp(),
        });
      }
      setShowForm(false);
      setEditing(null);
    } catch (e) { alert('Save failed: ' + e.message); }
  };

  const removeEntry = async (id) => {
    if (!window.confirm('Delete this entry?')) return;
    try { await deleteDoc(doc(db, COL, id)); }
    catch (e) { alert('Delete failed: ' + e.message); }
  };

  // One-time import of the transcribed book, only offered while the DB is empty.
  const importSeed = async () => {
    if (!window.confirm(`Import all ${SEED.length} entries from the account book?`)) return;
    setSeeding(true);
    try {
      const batch = writeBatch(db);
      for (const r of SEED) {
        batch.set(doc(collection(db, COL)), {
          dir: r[0], date: r[1], category: r[2], desc: r[3], party: r[4],
          amount: r[5], createdBy: user.email, createdAt: serverTimestamp(),
          source: 'book',
        });
      }
      await batch.commit();
    } catch (e) { alert('Import failed: ' + e.message); }
    setSeeding(false);
  };

  const exportCSV = () => {
    const head = ['Date', 'Direction', 'Category', 'Description', 'Party', 'Amount'];
    const rows = [...(entries || [])].sort((a, b) => (a.date < b.date ? -1 : 1)).map((e) =>
      [e.date, e.dir === 'in' ? 'IN' : 'OUT', e.category, e.desc, e.party, e.amount]
        .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','));
    const csv = [head.join(','), ...rows].join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url; a.download = 'varavchilavu.csv'; a.click();
    URL.revokeObjectURL(url);
  };

  if (entries === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-100 text-stone-500">
        Loading…
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-100 text-stone-800 pb-28">
      <div className="max-w-2xl mx-auto px-4">
        <header className="pt-6 pb-3 flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-stone-900">വരവ് ചിലവ്</h1>
            <p className="text-sm text-stone-500">House account · signed in as {user.email}</p>
          </div>
          <button onClick={() => signOut(auth)} title="Sign out"
            className="text-stone-400 hover:text-stone-700 mt-1"><LogOut size={18}/></button>
        </header>

        {entries.length === 0 && (
          <div className="mb-4 rounded-xl bg-amber-100 border border-amber-200 px-4 py-3 text-sm text-amber-900 flex items-center justify-between gap-3">
            <span>Database is empty. Import the {SEED.length} verified entries from the account book?</span>
            <button onClick={importSeed} disabled={seeding}
              className="shrink-0 inline-flex items-center gap-1.5 bg-amber-600 text-white rounded-lg px-3 py-1.5 text-sm disabled:opacity-50">
              <CloudUpload size={15}/> {seeding ? 'Importing…' : 'Import'}
            </button>
          </div>
        )}

        <div className="grid grid-cols-3 gap-3 mb-5">
          <div className="rounded-2xl bg-white border border-stone-200 p-3">
            <div className="flex items-center gap-1 text-emerald-600 text-xs font-medium"><TrendingUp size={14}/> Varav</div>
            <div className="mt-1 font-bold text-stone-900 text-sm sm:text-base break-words">{inr(totals.inSum)}</div>
          </div>
          <div className="rounded-2xl bg-white border border-stone-200 p-3">
            <div className="flex items-center gap-1 text-rose-500 text-xs font-medium"><TrendingDown size={14}/> Chilav</div>
            <div className="mt-1 font-bold text-stone-900 text-sm sm:text-base break-words">{inr(totals.outSum)}</div>
          </div>
          <div className="rounded-2xl bg-stone-900 text-white p-3">
            <div className="flex items-center gap-1 text-stone-300 text-xs font-medium"><Wallet size={14}/> Balance</div>
            <div className="mt-1 font-bold text-sm sm:text-base break-words">{inr(totals.bal)}</div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-3">
          <div className="inline-flex rounded-lg bg-white border border-stone-200 p-0.5">
            {[['all','All'],['in','Varav'],['out','Chilav']].map(([d,label]) => (
              <button key={d} onClick={() => setDirFilter(d)}
                className={`px-3 py-1.5 text-sm rounded-md ${dirFilter === d ? 'bg-stone-900 text-white' : 'text-stone-600'}`}>
                {label}
              </button>
            ))}
          </div>
          <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)}
            className="text-sm rounded-lg bg-white border border-stone-200 px-2 py-1.5 text-stone-700">
            <option value="all">All categories</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <button onClick={exportCSV}
            className="ml-auto inline-flex items-center gap-1 text-sm rounded-lg bg-white border border-stone-200 px-3 py-1.5 text-stone-700">
            <Download size={15}/> CSV
          </button>
        </div>

        <div className="relative mb-4">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400"/>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search…"
            className="w-full rounded-lg bg-white border border-stone-200 pl-9 pr-3 py-2 text-sm outline-none focus:border-stone-400"/>
        </div>

        <div className="space-y-2">
          {visible.length === 0 && entries.length > 0 && (
            <div className="text-center text-stone-400 py-10 text-sm">No matching entries.</div>
          )}
          {visible.map((e) => (
            <div key={e.id} className="rounded-xl bg-white border border-stone-200 p-3 flex items-center gap-3">
              <div className={`w-1.5 self-stretch rounded-full ${e.dir === 'in' ? 'bg-emerald-400' : 'bg-rose-400'}`}/>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-stone-400">{fmtDate(e.date)}</span>
                  <span className="text-[11px] px-1.5 py-0.5 rounded bg-stone-100 text-stone-600">{e.category}</span>
                </div>
                <div className="text-sm text-stone-800 truncate mt-0.5">
                  {e.desc || e.party || <span className="text-stone-400">—</span>}
                  {e.party && e.desc ? <span className="text-stone-400"> · {e.party}</span> : null}
                </div>
              </div>
              <div className={`font-semibold text-sm whitespace-nowrap ${e.dir === 'in' ? 'text-emerald-600' : 'text-rose-500'}`}>
                {e.dir === 'in' ? '+' : '–'}{inr(e.amount)}
              </div>
              <div className="flex flex-col gap-1">
                <button onClick={() => { setEditing(e); setShowForm(true); }} className="text-stone-400 hover:text-stone-700"><Pencil size={15}/></button>
                <button onClick={() => removeEntry(e.id)} className="text-stone-300 hover:text-rose-500"><Trash2 size={15}/></button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <button onClick={() => { setEditing(null); setShowForm(true); }}
        className="fixed bottom-6 left-1/2 -translate-x-1/2 inline-flex items-center gap-2 bg-stone-900 text-white rounded-full px-5 py-3 shadow-lg">
        <Plus size={18}/> Add entry
      </button>

      {showForm && (
        <EntryForm entry={editing} onClose={() => { setShowForm(false); setEditing(null); }} onSave={saveEntry}/>
      )}
    </div>
  );
}

function EntryForm({ entry, onClose, onSave }) {
  const [dir, setDir] = useState(entry?.dir || 'out');
  const [date, setDate] = useState(entry?.date || new Date().toISOString().slice(0, 10));
  const [category, setCategory] = useState(entry?.category || (entry?.dir === 'in' ? 'Contribution' : 'Structure Work'));
  const [desc, setDesc] = useState(entry?.desc || '');
  const [party, setParty] = useState(entry?.party || '');
  const [amount, setAmount] = useState(entry?.amount ?? '');
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    const amt = Number(amount);
    if (!date || !amt) { alert('Please enter a date and amount.'); return; }
    setSaving(true);
    await onSave({ dir, date, category, desc: desc.trim(), party: party.trim(), amount: amt });
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-end sm:items-center justify-center z-50 p-0 sm:p-4" onClick={onClose}>
      <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-5 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-stone-900">{entry ? 'Edit entry' : 'New entry'}</h2>
          <button onClick={onClose} className="text-stone-400"><X size={20}/></button>
        </div>

        <div className="inline-flex rounded-lg bg-stone-100 p-0.5 mb-4 w-full">
          {[['out', 'Chilav (out)'], ['in', 'Varav (in)']].map(([d, label]) => (
            <button key={d} onClick={() => setDir(d)}
              className={`flex-1 px-3 py-2 text-sm rounded-md ${dir === d ? (d === 'in' ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white') : 'text-stone-600'}`}>
              {label}
            </button>
          ))}
        </div>

        <label className="block text-xs text-stone-500 mb-1">Date</label>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)}
          className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm mb-3 outline-none focus:border-stone-500"/>

        <label className="block text-xs text-stone-500 mb-1">Category</label>
        <select value={category} onChange={(e) => setCategory(e.target.value)}
          className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm mb-3 outline-none focus:border-stone-500">
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>

        <label className="block text-xs text-stone-500 mb-1">Description</label>
        <input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="e.g. Cement, KSEB bill…"
          className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm mb-3 outline-none focus:border-stone-500"/>

        <label className="block text-xs text-stone-500 mb-1">Person / party (optional)</label>
        <input value={party} onChange={(e) => setParty(e.target.value)} placeholder="e.g. Naushad, Krishnan…"
          className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm mb-3 outline-none focus:border-stone-500"/>

        <label className="block text-xs text-stone-500 mb-1">Amount (₹)</label>
        <input type="number" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0"
          className="w-full rounded-lg border border-stone-300 px-3 py-2 text-lg font-semibold mb-5 outline-none focus:border-stone-500"/>

        <button onClick={submit} disabled={saving}
          className="w-full bg-stone-900 text-white rounded-xl py-3 font-medium inline-flex items-center justify-center gap-2 disabled:opacity-50">
          <Check size={18}/> {saving ? 'Saving…' : entry ? 'Save changes' : 'Add entry'}
        </button>
      </div>
    </div>
  );
}
