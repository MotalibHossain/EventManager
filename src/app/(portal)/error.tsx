'use client';
import { useEffect } from 'react';

const AGAIN = 'em-reloaded';
/** The last net: when a page breaks, there is still a way on, and nothing that was saved is lost. */
export default function Broken({ error }: { error: Error }) {
  useEffect(() => {
    console.error(error);
    // After the website was updated, an open page may ask for a file that is gone. Then it loads itself again, once.
    if (!/chunk|import|load/i.test(`${error.name} ${error.message}`)) return;
    try { if (Date.now() - Number(sessionStorage.getItem(AGAIN)) > 30_000) { sessionStorage.setItem(AGAIN, String(Date.now())); location.reload(); } } catch { /* private window */ }
  }, [error]);
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 px-6">
      <h1>This page stopped working</h1><p>Everything that was saved is still there. Load the page again to go on.</p>
      <p lang="bn">পাতাটি কাজ করছে না। যা সংরক্ষণ করা হয়েছে সব আছে। পাতাটি আবার লোড করুন।</p>
      <button className="btn btn-main self-start" onClick={() => location.reload()}>Load again / আবার লোড করুন</button>
    </main>
  );
}
