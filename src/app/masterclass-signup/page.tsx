import type { Metadata } from "next";
import { meetingSchedule, masterclassMeetingId, isZoomConfigured, sessionToAdvertise } from "@/lib/zoom";
import SignupForm from "./SignupForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Save your seat: The Command Shift MasterClass",
  description: "Free live MasterClass with AmiLynne 'Babs' Carroll: From Hustle to Command. 60 minutes, online.",
};

const LANDING = "https://start.lccommandsuite.com/masterclass";
// "Three Big Questions" video on YouTube, shown under the form (same video as the landing page).
const YOUTUBE_VIDEO_ID = "n08FKXN5AOc";

// Public page a MasterClass affiliate link sends people to. Shows the next session and registers them on Zoom.
export default async function MasterclassSignupPage() {
  let next: string | null = null;
  if (isZoomConfigured()) {
    try {
      const schedule = await meetingSchedule(masterclassMeetingId());
      next = sessionToAdvertise(schedule.occurrences)?.start ?? null; // moves to next week at noon, when class starts
      if (!next) console.error(`masterclass-signup: Zoom gave no upcoming session (${schedule.occurrences.length} listed, last ${schedule.occurrences.at(-1)?.start ?? "none"})`);
    } catch (e) {
      console.error("masterclass-signup: Zoom schedule failed:", (e as Error).message);
      next = null;
    }
  }
  const when = next
    ? new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "America/Denver" }).format(new Date(next)) +
      " at " +
      new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: "America/Denver", timeZoneName: "short" }).format(new Date(next))
    : "Wednesday at 12:00 PM Mountain Time";
  const soon = (() => {
    if (!next) return "";
    const day = (ms: number) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Denver" }).format(new Date(ms));
    const days = Math.round((Date.parse(day(new Date(next).getTime())) - Date.parse(day(Date.now()))) / 86_400_000);
    if (days <= 0) return " today";
    return days <= 6 ? " this Wednesday" : "";
  })();
  return (
    <main className="mx-auto max-w-xl px-4 py-12">
      <p className="text-xs font-semibold uppercase tracking-widest text-[#a8812b]">Free live MasterClass · 60 minutes</p>
      <h1 className="mt-2 text-3xl font-bold leading-tight text-[#1a2b4a] dark:text-[#F8F5F0]">The Command Shift MasterClass: From Hustle to Command</h1>
      <p className="mt-3 text-[#1a2b4a] dark:text-[#F8F5F0]">Taught live by AmiLynne &lsquo;Babs&rsquo; Carroll, Alignment Architect. Free to attend. Live on Zoom{soon} at noon Mountain.</p>
      <p className="mt-4 rounded-xl border-l-4 border-[#c9a227] bg-[#c9a227]/10 px-4 py-3 text-sm font-semibold text-[#1a2b4a] dark:text-[#F8F5F0]">{next ? "Next session: " : ""}{when}</p>
      <p className="mt-3 text-sm font-semibold text-[#8a6a15] dark:text-[#d9b95a]">Join live and get a free 2027 digital planner for founders.</p>
      <SignupForm />
      <section className="mt-10">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#a8812b]">Watch this first · 5 minutes</p>
        <h2 className="mt-2 text-xl font-bold leading-snug text-[#1a2b4a] dark:text-[#F8F5F0]">Built a business you don&apos;t even like? Start with three big questions.</h2>
        <div className="relative mt-4 aspect-video w-full overflow-hidden rounded-2xl border border-[#1a2b4a]/10 bg-[#1a2b4a] shadow-md">
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${YOUTUBE_VIDEO_ID}?rel=0&modestbranding=1&cc_load_policy=1`}
            title="Built a Business You Don't Even Like? Ask These 3 Questions"
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
            className="absolute inset-0 h-full w-full"
          />
        </div>
      </section>
      <p className="mt-6 text-sm text-[#5a6472] dark:text-[#b8c2cf]">
        Want to see what we&apos;ll cover first? <a className="font-semibold text-[#2E7C83] underline" href={LANDING}>Read about the MasterClass</a>.
      </p>
    </main>
  );
}
