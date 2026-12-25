// The results email for the weekday prospect batch (src/lib/prospectBatch.ts). Words only, so it can be tested.

export type ProgramKey = "masterclass" | "partner";

export type ProgramResult = {
  key: ProgramKey;
  board: string;
  listName: string;
  scored: number;
  high: number;
  medium: number;
  low: number;
  skip: number;
  reachOut: { name: string; url: string | null; priority: string }[];
  nurture: number;
  notAdded: string[]; // scored High, Medium or Low but no card was made
  passedOver: number; // already on a pipeline, Do Not Contact or already scored: never sent to the Qualifier
  rowsLeft: number | null;
};

export const PROGRAM_LABEL: Record<ProgramKey, string> = { masterclass: "MasterClass", partner: "Coaching Partner" };

// Babs asked to be told when a group is down to this many unscored names (2026-12-25).
export const LOW_NAMES = 150;

const esc = (x: string) => x.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function batchEmail(day: string, results: ProgramResult[], problems: string[], appUrl: string): { subject: string; html: string } {
  const when = new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });
  const reach = results.reduce((n, r) => n + r.reachOut.length, 0);
  const nurture = results.reduce((n, r) => n + r.nurture, 0);
  const low = results.flatMap((r) => (r.rowsLeft !== null && r.rowsLeft <= LOW_NAMES ? [{ label: PROGRAM_LABEL[r.key], left: r.rowsLeft }] : []));
  const alert = low.length ? `Prospect list low (${low.map((x) => `${x.label}: ${x.left} left`).join(", ")}). ` : "";
  const subject = alert + (results.some((r) => r.scored)
    ? `Prospect batch, ${when}: ${reach} to reach out, ${nurture} to Nurture`
    : `Prospect batch, ${when}: nobody new was added`);

  const section = (r: ProgramResult) => {
    const names = r.reachOut
      .map((p) => {
        const who = p.url && /^https:\/\//i.test(p.url) ? `<a href="${esc(p.url)}" style="color:#2E7C83">${esc(p.name)}</a>` : esc(p.name);
        return `<li style="margin:3px 0">${who} <span style="color:#6b6c85">(${esc(p.priority.charAt(0) + p.priority.slice(1).toLowerCase())})</span></li>`;
      })
      .join("");
    return `<h2 style="font-size:17px;font-family:Georgia,serif;margin:22px 0 6px">${PROGRAM_LABEL[r.key]}</h2>
      <p style="margin:0 0 6px">${r.scored} scored: ${r.high} High, ${r.medium} Medium, ${r.low} Low, ${r.skip} Skip.</p>
      <p style="margin:0 0 6px"><strong>${r.reachOut.length}</strong> added to To reach out and <strong>${r.nurture}</strong> to Nurture on ${esc(r.board)}. Skips were not added.</p>
      ${r.passedOver ? `<p style="margin:0 0 6px">${r.passedOver} passed over without scoring (already on a pipeline, already scored, or Do Not Contact).</p>` : ""}
      ${r.notAdded.length ? `<p style="margin:0 0 6px;color:#a3341f">Scored but not added, please add from the saved list "${esc(r.listName)}": ${r.notAdded.map(esc).join(", ")}.</p>` : ""}
      ${r.rowsLeft === null ? "" : `<p style="margin:0 0 6px">${r.rowsLeft} names left in the prospect file for this group.</p>`}
      ${r.key === "partner" && r.reachOut.length ? `<p style="margin:0 0 6px">The scores cannot see audience size or active clients, so check those before contacting.</p>` : ""}
      ${names ? `<p style="margin:10px 0 2px;font-weight:700">To reach out</p><ul style="padding-left:18px;margin:0">${names}</ul>` : ""}`;
  };

  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#23255C;max-width:560px">
    <p style="font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#C9A227;font-weight:700;margin:0 0 8px">LifeCharter Command Suite</p>
    <p style="font-size:20px;font-family:Georgia,serif;margin:0 0 8px">Today's prospect batch, ${esc(when)}</p>
    ${problems.length ? `<p style="color:#a3341f;margin:0 0 8px"><strong>Something went wrong:</strong> ${problems.map(esc).join(" ")}</p>` : ""}
    ${low.length ? `<p style="background:#FBF3DC;border-left:4px solid #C9A227;padding:10px 12px;margin:0 0 8px"><strong>Time to add names.</strong> ${low.map((x) => (x.left ? `${x.label} has ${x.left} names left to score.` : `${x.label} has no names left to score.`)).join(" ")} Tell Claudia which list to add next.</p>` : ""}
    ${results.map(section).join("")}
    <p style="margin:22px 0 0">Nothing was sent to anyone on LinkedIn or by email. <a href="${appUrl}/dm-pipeline" style="color:#2E7C83">Open the pipelines</a></p>
  </div>`;
  return { subject, html };
}
