"use client";

import { useState } from "react";

const field = "mt-1 w-full rounded-xl border border-[#E5DDCF] px-3 py-2.5 outline-none focus:ring-2 focus:ring-[#2E7C83]";

// The permission wording is the one Babs approved; keep it the same as PERMISSION in lib/series.ts.
export default function SignupForm({ open }: { open: boolean }) {
  const [coachMe, setCoachMe] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState<{ already: boolean } | null>(null);

  async function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    setBusy(true);
    setErr("");
    const f = Object.fromEntries(new FormData(ev.currentTarget).entries()) as Record<string, string>;
    const r = await fetch("/api/in-command", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...f, coachMe, permission: f.permission === "on", timezone: Intl.DateTimeFormat().resolvedOptions().timeZone }) }).catch(() => null);
    const j = r ? await r.json().catch(() => ({})) : {};
    setBusy(false);
    if (!r?.ok) return setErr(j.error || "That didn't work. Please try again.");
    setDone({ already: Boolean(j.already) });
  }

  if (!open) return <p>Sign-ups open soon.</p>;
  if (done)
    return (
      <div role="status">
        <h2 className="text-2xl font-semibold">{done.already ? "You're already in" : "You're in!"}</h2>
        <p className="mt-2 text-[#56616E]">Check your email for your personal Zoom link and a button to add every session to your calendar. If you don&apos;t see it, look in your junk folder.</p>
        {coachMe && <p className="mt-2 text-[#56616E]">Your coaching request is in. Two leaders are chosen for each session.</p>}
      </div>
    );
  return (
    <form onSubmit={(ev) => void submit(ev)} className="space-y-3">
      <h2 className="text-2xl font-semibold">Save my seat</h2>
      <label className="block text-sm font-semibold">First name<input name="firstName" required autoComplete="given-name" className={field} /></label>
      <label className="block text-sm font-semibold">Last name<input name="lastName" required autoComplete="family-name" className={field} /></label>
      <label className="block text-sm font-semibold">Email<input name="email" type="email" required autoComplete="email" className={field} /></label>

      <label className="flex items-start gap-2 pt-2 text-sm font-semibold">
        <input type="checkbox" checked={coachMe} onChange={(x) => setCoachMe(x.target.checked)} className="mt-1 h-4 w-4" />
        <span>I&apos;d like to be coached live (optional)</span>
      </label>
      {coachMe && (
        <div className="space-y-3 rounded-xl bg-[#F6F1E6] p-3">
          <label className="block text-sm font-semibold">What decision do you keep circling?<textarea name="decision" required rows={3} maxLength={1500} className={field} /></label>
          <label className="block text-sm font-semibold">What have you already tried?<textarea name="tried" rows={2} maxLength={1500} className={field} /></label>
          <label className="block text-sm font-semibold">What would a good next step look like?<textarea name="nextStep" rows={2} maxLength={1500} className={field} /></label>
          <label className="flex items-start gap-2 text-sm">
            <input name="permission" type="checkbox" required className="mt-1 h-4 w-4 shrink-0" />
            <span>I understand this session is recorded. If I am coached live, AmiLynne may share the recording, using my first name only. I will leave company names and anything private out. This is executive coaching, not therapy, legal or financial advice.</span>
          </label>
        </div>
      )}

      <input name="_hp" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      {err && <p role="alert" className="text-sm text-[#8a2f2f]">{err}</p>}
      <button disabled={busy} className="w-full rounded-full bg-[#2E7C83] px-5 py-3 font-semibold text-white disabled:opacity-60">{busy ? "Saving…" : "Save my seat"}</button>
      <p className="text-center text-xs text-[#8a929c]">We&apos;ll email your link and a reminder before each session. You can stop them any time.</p>
    </form>
  );
}
