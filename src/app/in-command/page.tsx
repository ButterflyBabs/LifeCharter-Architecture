import type { Metadata } from "next";
import { createServerClient } from "@/lib/supabase/server";
import { IN_COMMAND, upcomingSessions, worksheetUrl } from "@/lib/series";
import SignupForm from "./SignupForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "In Command: Live from the Sacred Middle",
  description: "Pause. Assess. Decide. Live executive coaching with your Alignment Architect.",
  openGraph: { title: "In Command: Live from the Sacred Middle", description: "Pause. Assess. Decide. Live executive coaching with your Alignment Architect.", images: ["/in-command/babs-and-beau.jpg"] },
};

const serif = { fontFamily: "'EB Garamond', Georgia, serif" };
const card = "rounded-2xl border border-[#E5DDCF] bg-white p-6 shadow-[0_8px_24px_rgba(31,43,58,0.08)]";

// The words below are Babs's approved wording (My Pages › sacred-middle-storify, all approved 2026-12-27).
export default async function InCommandPage() {
  const sessions = await upcomingSessions(createServerClient(), IN_COMMAND).catch(() => []);
  const day = (iso: string) => new Date(iso).toLocaleDateString("en-US", { timeZone: "America/Denver", month: "short", day: "numeric" });
  return (
    <main className="min-h-screen bg-[#FBF8F1] text-[#1F2B3A]">
      <div className="h-1.5 bg-[#C8A24A]" />
      <header className="bg-[#1F2B3A] px-4 py-12 text-center text-white sm:py-16">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D9BE78]">AmiLynne “Babs” Carroll</p>
        <h1 className="mx-auto mt-3 max-w-3xl text-balance text-4xl font-semibold leading-tight sm:text-5xl" style={serif}>In Command: Live from the Sacred Middle</h1>
        <p className="mx-auto mt-3 max-w-2xl text-balance text-lg text-[#EDE6D8]">Pause. Assess. Decide. Live executive coaching with your Alignment Architect.</p>
        <a href="#signup" className="mt-6 inline-block rounded-full bg-[#C8A24A] px-6 py-3 font-semibold text-[#1F2B3A]">Save my seat</a>
      </header>

      {/* Wide screens: the intro beside the form, then What to bring and Coming up beside Meet your guide. */}
      <div className="mx-auto grid max-w-5xl items-start gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,1fr)_400px]">
          <section className="min-w-0 space-y-3 text-[17px] leading-relaxed lg:col-start-1 lg:row-start-1">
            <p className="text-2xl" style={serif}>It’s 9:40 at night, and you’re still turning over the same decision.<br />You’ve had it in your head for weeks, and you’re the only one holding it.</p>
            <p>Bring that one decision. Leave with one practical step and a date for it.<br />We pause, look at what is really going on, then decide. Two leaders are coached live. You work the same three steps on your own business while you listen.</p>
            <p>Left open, it comes to dinner with you, then into the weekend, then into Monday.<br />Picture that Thursday afternoon instead. It’s written down. It has a date. It doesn’t have to live in your head anymore.</p>
            <p className="font-semibold">Second and fourth Thursdays, 12 noon Mountain Time, on Zoom. Free.</p>
          </section>

        <div className="min-w-0 space-y-8 lg:col-start-1 lg:row-start-2">
          <section className={card}>
            <h2 className="text-2xl font-semibold" style={serif}>What to bring</h2>
            <p className="mt-2">The Command Worksheet and one real decision.</p>
            <a href={worksheetUrl()} target="_blank" rel="noopener" className="mt-4 inline-block rounded-full border-2 border-[#2E7C83] px-5 py-2.5 text-sm font-semibold text-[#2E7C83]">Get the worksheet (PDF)</a>
          </section>

          {sessions.length > 0 && (
            <section className={card}>
              <h2 className="text-2xl font-semibold" style={serif}>Coming up</h2>
              <ul className="mt-3 divide-y divide-[#EFE8DA]">
                {sessions.slice(0, 6).map((s) => (
                  <li key={s.id} className="flex justify-between gap-4 py-2.5">
                    <span className="font-semibold">{day(s.starts_at!)}</span>
                    <span className="text-right text-[#56616E]">{s.subtitle}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-sm text-[#56616E]">One sign-up covers every session.</p>
            </section>
          )}
        </div>

          <section className={`${card} min-w-0 lg:col-start-2 lg:row-start-2`}>
            <h2 className="text-2xl font-semibold" style={serif}>Meet your guide</h2>
            {/* The whole photo, never cropped. */}
            <img src="/in-command/babs-and-beau.jpg" alt="AmiLynne “Babs” Carroll in her wheelchair, with her service dog Beau beside her" width={870} height={941} className="mt-4 h-auto w-full max-w-sm rounded-xl" />
            <div className="mt-4 space-y-3 leading-relaxed">
              <p>You don’t need another guru. You need an architect.</p>
              <p>In 2022, a stroke left AmiLynne “Babs” Carroll quadriplegic. She has had to live what she teaches: command isn’t control. It’s seeing clearly, choosing from Truth and moving on purpose.</p>
              <p>That is why she won’t tell you to hustle harder. As your Alignment Architect, she travels beside you while you build a business that can hold its own weight.</p>
            </div>
            <p className="mt-4 text-lg" style={serif}>Head up - Wings out<br />Babs 🦋</p>
          </section>

        <aside id="signup" className={`${card} scroll-mt-4 lg:col-start-2 lg:row-start-1`}>
          <SignupForm open={sessions.length > 0} />
        </aside>
      </div>
      <p className="pb-8 text-center text-xs text-[#8a929c]">Powered by LifeCharter Command Suite</p>
    </main>
  );
}
