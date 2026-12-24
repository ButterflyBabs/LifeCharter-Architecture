"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { AI_SUPPORT, parseOldDirectory, type AiSupport, type Feature, type FeatureFields } from "@/lib/featureDirectory";

const EMPTY: FeatureFields = { name: "", area: "", location: "", what: "", ai: "No", ai_note: "" };
const INK = "text-[#1a2b4a] dark:text-[#F8F5F0]";
const SOFT = "text-[#6b5d4f] dark:text-[#c9bcae]";
const SELECT = `h-10 rounded-lg border border-[#1a2b4a]/20 bg-white px-3 text-sm ${INK} dark:bg-[#1a2b4a]`;

export default function FeatureDirectory() {
  const [rows, setRows] = useState<Feature[] | null>(null);
  const [q, setQ] = useState("");
  const [area, setArea] = useState("");
  const [ai, setAi] = useState("");
  const [za, setZa] = useState(false);
  const [editing, setEditing] = useState<string | null>(null); // an entry's id, or "new"
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const d = await fetch("/api/feature-directory", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    if (d) setRows(d.features);
    else setMsg({ ok: false, text: "The directory couldn't be loaded. Please refresh the page." });
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const send = async (body: Record<string, unknown>, done: string) => {
    setBusy(true);
    setMsg(null);
    const res = await fetch("/api/feature-directory", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    const d = await res?.json().catch(() => null);
    setBusy(false);
    if (!res?.ok) return setMsg({ ok: false, text: d?.error || "It didn't save. Please try again." });
    setEditing(null);
    setMsg({ ok: true, text: done });
    await load();
  };

  const importFile = async (file: File | undefined) => {
    if (!file) return;
    const list = parseOldDirectory(await file.text());
    if ("error" in list) return setMsg({ ok: false, text: list.error });
    await send({ action: "import", features: list }, `${list.length} features brought in.`);
  };

  const areas = useMemo(() => Array.from(new Set((rows ?? []).map((r) => r.area))).sort(), [rows]);
  const shown = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    const list = (rows ?? []).filter((r) => (!area || r.area === area) && (!ai || r.ai === ai) && words.every((w) => `${r.name} ${r.area} ${r.location} ${r.what} ${r.ai_note}`.toLowerCase().includes(w)));
    return list.sort((a, b) => (za ? -1 : 1) * a.name.localeCompare(b.name, undefined, { sensitivity: "base" }));
  }, [rows, q, area, ai, za]);

  return (
    <div className="py-8 px-4 max-w-4xl mx-auto">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className={`text-3xl font-bold ${INK}`}>Feature Directory</h1>
          <p className={`mt-1 ${SOFT}`}>Private to you. You can change it here, or ask Eloise in Telegram and approve what she prepares.</p>
        </div>
        <Button type="button" onClick={() => setEditing("new")}><Plus className="w-4 h-4 mr-1.5" aria-hidden /> Add a feature</Button>
      </div>

      <div aria-live="polite">{msg && <p className={`mt-4 text-sm font-medium ${msg.ok ? "text-green-700 dark:text-green-400" : "text-red-700 dark:text-red-400"}`}>{msg.text}</p>}</div>

      {editing === "new" && <Editor start={EMPTY} areas={areas} busy={busy} onCancel={() => setEditing(null)} onSave={(f) => send({ action: "add", ...f }, `Added ${f.name}.`)} />}

      {rows?.length === 0 && (
        <Card className="mt-6">
          <CardContent className="p-6">
            <h2 className={`font-semibold ${INK}`}>Bring in your old directory</h2>
            <p className={`mt-1 text-sm ${SOFT}`}>Choose the .html file you saved from the old Feature Directory page. This works once, while the directory is empty.</p>
            <label className={`mt-4 block text-sm font-medium ${INK}`}>
              Old directory file
              <input type="file" accept=".html,.htm,.txt" disabled={busy} onChange={(e) => importFile(e.target.files?.[0])} className="mt-2 block text-sm" />
            </label>
          </CardContent>
        </Card>
      )}

      {!!rows?.length && (
        <>
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <Input type="search" aria-label="Search features" placeholder="Search features, such as invoice or booking" value={q} onChange={(e) => setQ(e.target.value)} className="flex-1 min-w-[220px]" />
            <select aria-label="Area" value={area} onChange={(e) => setArea(e.target.value)} className={SELECT}>
              <option value="">All areas</option>
              {areas.map((a) => <option key={a}>{a}</option>)}
            </select>
            <select aria-label="AI support" value={ai} onChange={(e) => setAi(e.target.value)} className={SELECT}>
              <option value="">Any AI support</option>
              {Object.entries(AI_SUPPORT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <select aria-label="Order" value={za ? "za" : "az"} onChange={(e) => setZa(e.target.value === "za")} className={SELECT}>
              <option value="az">A to Z</option>
              <option value="za">Z to A</option>
            </select>
          </div>
          <p className={`mt-3 text-sm ${SOFT}`} aria-live="polite">{shown.length === rows.length ? `${rows.length} features` : `${shown.length} of ${rows.length} features`}</p>
          <ul className="mt-2 divide-y divide-[#1a2b4a]/10 dark:divide-white/10">
            {shown.map((r) => (
              <li key={r.id} className="py-5">
                {editing === r.id ? (
                  <Editor start={r} areas={areas} busy={busy} onCancel={() => setEditing(null)} onSave={(f) => send({ action: "update", id: r.id, ...f }, `Saved ${f.name}.`)} onRemove={() => send({ action: "remove", id: r.id }, `Removed ${r.name}.`)} />
                ) : (
                  <Entry r={r} onEdit={() => setEditing(r.id)} />
                )}
              </li>
            ))}
          </ul>
          {!shown.length && <p className={`py-10 text-center ${SOFT}`}>No features match. Try a shorter word or clear the filters.</p>}
        </>
      )}
    </div>
  );
}

const LONG = 420;
function Entry({ r, onEdit }: { r: Feature; onEdit: () => void }) {
  const [open, setOpen] = useState(false);
  const long = r.what.length > LONG || r.ai_note.length > 0;
  return (
    <article>
      <div className="flex items-start justify-between gap-3">
        <h2 className={`text-lg font-semibold break-words min-w-0 ${INK}`}>{r.name}</h2>
        <Button type="button" variant="outline" size="sm" onClick={onEdit} aria-label={`Edit ${r.name}`}><Pencil className="w-3.5 h-3.5 mr-1" aria-hidden /> Edit</Button>
      </div>
      <p className={`text-sm ${SOFT}`}>{r.area} · {AI_SUPPORT[r.ai]}</p>
      {r.location && <p className={`mt-1 text-sm break-words ${SOFT}`}>{r.location.replace(/[`*]/g, "")}</p>}
      <p className={`mt-2 whitespace-pre-line break-words ${INK}`}>{open || r.what.length <= LONG ? r.what : `${r.what.slice(0, LONG).trimEnd()}…`}</p>
      {open && r.ai_note && <p className={`mt-2 text-sm whitespace-pre-line break-words ${SOFT}`}><strong>Notes:</strong> {r.ai_note}</p>}
      <div className={`mt-2 flex flex-wrap gap-4 text-xs ${SOFT}`}>
        {long && <button type="button" className="font-semibold underline" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Show less" : "Show everything"}</button>}
        <span>Last changed by {r.updated_by}, {new Date(r.updated_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
      </div>
    </article>
  );
}

function Editor({ start, areas, busy, onSave, onCancel, onRemove }: { start: FeatureFields; areas: string[]; busy: boolean; onSave: (f: FeatureFields) => void; onCancel: () => void; onRemove?: () => void }) {
  const [f, setF] = useState<FeatureFields>({ name: start.name, area: start.area, location: start.location, what: start.what, ai: start.ai, ai_note: start.ai_note });
  const [sure, setSure] = useState(false);
  const set = (k: keyof FeatureFields) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const label = `block text-sm font-medium ${INK}`;
  return (
    <form className="mt-4 space-y-4 rounded-xl border border-[#1a2b4a]/15 dark:border-white/15 p-5" onSubmit={(e) => { e.preventDefault(); onSave(f); }}>
      <label className={label}>Name<Input required autoFocus value={f.name} onChange={set("name")} className="mt-1" /></label>
      <label className={label}>Area<Input required list="feature-areas" value={f.area} onChange={set("area")} className="mt-1" /></label>
      <datalist id="feature-areas">{areas.map((a) => <option key={a} value={a} />)}</datalist>
      <label className={label}>Where to find it<Input value={f.location} onChange={set("location")} className="mt-1" /></label>
      <label className={label}>What it does<Textarea rows={5} value={f.what} onChange={set("what")} className="mt-1" /></label>
      <label className={label}>AI support
        <select value={f.ai} onChange={(e) => setF({ ...f, ai: e.target.value as AiSupport })} className={`${SELECT} mt-1 block`}>
          {Object.entries(AI_SUPPORT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </label>
      <label className={label}>Notes<Textarea rows={3} value={f.ai_note} onChange={set("ai_note")} className="mt-1" /></label>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save"}</Button>
        <Button type="button" variant="outline" onClick={onCancel} disabled={busy}>Cancel</Button>
        {onRemove && (sure
          ? <button type="button" className="text-sm font-semibold text-red-700 dark:text-red-400 underline" onClick={onRemove} disabled={busy}>Yes, remove it for good</button>
          : <button type="button" className={`text-sm underline ${SOFT}`} onClick={() => setSure(true)}>Remove this feature</button>)}
      </div>
    </form>
  );
}
