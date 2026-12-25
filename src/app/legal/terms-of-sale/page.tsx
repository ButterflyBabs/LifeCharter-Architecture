import type { Metadata } from "next";
import { LEGAL_PAGES } from "@/lib/legalDates";
import { TIERS, TIER_NAME, parsePricingSettings, pricesFor } from "@/lib/pricing";
import { todayMountain } from "@/lib/pricingServer";
import { createServerClient } from "@/lib/supabase/server";

// The tier table reads the live plan settings, so it never goes stale when pricing changes (Babs,
// 2026-09-28). The figures below are only a fallback if the plans can't be read.
export const dynamic = "force-dynamic";
const fallbackTiers = () =>
  TIERS.map((t) => {
    const p = pricesFor(t, todayMountain(), parsePricingSettings({}));
    return { name: TIER_NAME[t], onboarding_fee: p.implementationCents, price_monthly: p.monthlyCents, price_yearly: p.annualCents };
  });
const usd = (cents: number) => `$${Math.round(cents / 100).toLocaleString("en-US")}`;
async function tiers() {
  try {
    const { data } = await createServerClient()
      .from("plans")
      .select("name, onboarding_fee, price_monthly, price_yearly")
      .eq("is_active", true)
      .order("price_monthly", { ascending: true });
    const rows = (data ?? []) as { name: string; onboarding_fee: number | null; price_monthly: number | null; price_yearly: number | null }[];
    return rows.length
      ? rows.map((r, i) => ({ name: r.name, onboarding_fee: r.onboarding_fee ?? 0, price_monthly: r.price_monthly ?? 0, price_yearly: r.price_yearly ?? fallbackTiers()[i]?.price_yearly ?? 0 }))
      : fallbackTiers();
  } catch {
    return fallbackTiers();
  }
}

export const metadata: Metadata = {
  title: "Terms of Sale & Service Agreement — LifeCharter Command Suite",
  description: "The Terms of Sale & Service Agreement governing LifeCharter Command Suite purchases.",
};

const H2 = "text-xl font-semibold text-[#F8F5F0] mt-10 mb-3";
const P = "text-[#b8a898] leading-relaxed mb-4";

export default async function TermsOfSalePage() {
  const rows = await tiers();
  return (
    <main className="min-h-screen bg-[#141826] text-[#F3EEE4]">
      <div className="mx-auto max-w-3xl px-6 py-16">
        <a href="/" className="text-sm font-semibold text-[#E3C27C] hover:underline">
          &larr; Back to LifeCharter Command Suite
        </a>

        <p className="mt-8 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#c9a227]">
          LifeCharter Command Suite
        </p>
        <h1 className="mt-2 text-3xl sm:text-4xl font-semibold text-[#F8F5F0]">
          Terms of Sale &amp; Service Agreement
        </h1>
        <p className="mt-3 text-sm text-[#b8a898]/70">Effective Date: {LEGAL_PAGES["terms-of-sale"].effective} &middot; Last updated: {LEGAL_PAGES["terms-of-sale"].updated}</p>

        <p className={`${P} mt-8`}>
          This Agreement is between Sacred Kaleidoscope Community LLC, doing business as LifeCharter Command Suite
          (&ldquo;Company,&rdquo; &ldquo;we,&rdquo; &ldquo;our,&rdquo; &ldquo;us&rdquo;) and the individual or
          business purchasing a LifeCharter Command Suite tier (&ldquo;Client,&rdquo; &ldquo;you&rdquo;).
        </p>

        <h2 className={H2}>1. Acceptance of Terms</h2>
        <p className={P}>
          By purchasing, registering for, or using LifeCharter Command Suite (the &ldquo;Suite&rdquo;), Client agrees
          to be bound by these Terms of Sale, the Year-1 Commitment Acknowledgment, and the Privacy Policy (together,
          the &ldquo;Agreement&rdquo;). If Client does not agree, Client may not purchase or use the Suite.
        </p>

        <h2 className={H2}>2. Description of Services</h2>
        <p className={P}>
          The Suite is a combined software platform and coaching program. Depending on Client&apos;s tier, it
          includes the LifeCharter Command Suite web application &mdash; a business command audit across 12 Business
          Dimensions and 8 Operational Pillars, planning tools, financial tracking, and AI-assisted daily operations
          &mdash; together with Architect-led coaching and community access (group coaching and support calls held on
          weekdays, as published on the coaching calls schedule inside the Suite and subject to change, and a private
          community). Company offers three tiers, described below and at lccommandsuite.com.
        </p>
        <div className="my-6 overflow-x-auto rounded-2xl border border-[#F3EEE4]/12">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-[#1C2236]">
                <th className="px-4 py-3 font-semibold text-[#F8F5F0]">Tier</th>
                <th className="px-4 py-3 font-semibold text-[#F8F5F0]">Implementation Fee (one-time)</th>
                <th className="px-4 py-3 font-semibold text-[#F8F5F0]">Monthly Fee</th>
              </tr>
            </thead>
            <tbody className="text-[#b8a898]">
              {rows.map((t, i) => (
                <tr key={t.name} className={`border-t border-[#F3EEE4]/10${i % 2 === 1 ? " bg-[#1C2236]/50" : ""}`}>
                  <td className="px-4 py-3 font-semibold text-[#F8F5F0]">{t.name}</td>
                  <td className="px-4 py-3">{usd(t.onboarding_fee)}</td>
                  <td className="px-4 py-3">{usd(t.price_monthly)}/mo</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className={P}>
          Clients who purchased at Founder Pricing pay the fees on their checkout page or invoice, subject to Section
          3.7.
        </p>

        <h2 className={H2}>3. Fees and Payment</h2>
        <p className={P}>
          3.1 Implementation Fee. Client pays the one-time Implementation Fee for the selected tier either (a) in full
          at the time of purchase, or (b) in two equal payments: 50% at the time of purchase and the remaining 50%
          approximately thirty (30) days later, charged automatically to the payment method on file. The
          Implementation Fee covers onboarding, initial setup of Client&apos;s workspace, and the start of the
          implementation period. If Client selects the two-payment option, the second payment is non-refundable on the
          same terms as the first, and Client remains responsible for it if this Agreement ends before it is charged.
        </p>
        <p className={P}>
          3.2 Monthly Fee. Client&apos;s Monthly Fee begins approximately 30 days after the Implementation Fee is
          charged, once implementation is complete, and recurs monthly thereafter for the duration of this
          Agreement.
        </p>
        <p className={P}>
          3.3 Payment Method. Client authorizes Company to charge the payment method on file for the Implementation
          Fee and all recurring Monthly Fees until this Agreement ends in accordance with Section 4.
        </p>
        <p className={P}>
          3.4 Price Changes. Except as stated in Section 3.7, Company may change Monthly Fees for future billing
          periods with at least 30 days&apos; notice. Price changes will not apply retroactively to fees already
          charged.
        </p>
        <p className={P}>
          3.5 LifeCharter Alumni Credit. A graduate of the LifeCharter Program who purchases a Command Suite tier within
          thirty (30) days of completing the LifeCharter Program receives a one-time credit of $500 toward the
          Implementation Fee. The credit has no cash value, cannot be combined with other discounts unless Company agrees,
          and does not change the non-refundable status of the Implementation Fee described in Section 5.
        </p>
        <p className={P}>
          3.6 Annual Pay-in-Full Option. In place of the Implementation Fee and the Monthly Fees for the first twelve
          (12) months, Client may pay a single discounted amount at the time of purchase:{" "}
          {rows.map((t) => `${t.name} ${usd(t.price_yearly)}`).join(", ")}. This payment covers the Implementation Fee and the Monthly Fees for the Year-1 Term, is
          non-refundable on the same terms as Section 5, and any credit under Section 3.5 reduces it. If Client chooses
          this option, the Year-1 Term runs for twelve (12) months from the date of purchase and no Monthly Fee is
          charged during it. Monthly Fees begin on the day after the Year-1 Term ends and continue month to month as
          described in Section 4.3. Sections 3.2 and 4.1 apply only when this option is not chosen.
        </p>

        <p className={P}>
          3.7 Founder Pricing. (a) Founder Period. Company offers certain tiers at introductory pricing (&ldquo;Founder
          Pricing&rdquo;) for purchases made on or before December 31, 2026 (the &ldquo;Founder Period&rdquo;). A
          Client&apos;s Founder Pricing is the Implementation Fee and Monthly Fee shown for the tier on the checkout
          page or invoice the Client accepted.
        </p>
        <p className={P}>
          (b) Price lock. If Client purchases a tier at Founder Pricing during the Founder Period, Company will not
          increase that tier&apos;s Monthly Fee for Client for as long as this Agreement stays continuously in effect.
          The lock applies during the Year-1 Term and during the month-to-month period that follows under Section
          4.3.
        </p>
        <p className={P}>
          (c) Relationship to Section 3.4. Section 3.4 (Price Changes) does not apply to a Client&apos;s Founder Pricing
          Monthly Fee while the lock in paragraph (b) is in effect.
        </p>
        <p className={P}>
          (d) Loss of Founder Pricing. Founder Pricing ends if Client cancels or this Agreement terminates for any
          reason, including non-payment. A failed payment that Client cures within 15 days is not a cancellation. If
          Client later purchases a tier again, Client pays the prices then in effect and does not receive Founder
          Pricing.
        </p>
        <p className={P}>
          (e) Changing tiers. If Client moves to a higher tier while the lock is in effect, the Monthly Fee for the
          new tier is the Founder Pricing Monthly Fee for that tier. If Client moves to a lower tier, the Monthly Fee
          is the Founder Pricing Monthly Fee for the lower tier.
        </p>
        <p className={P}>
          (f) Not transferable. Founder Pricing belongs to the Client and the business named in this Agreement. It may
          not be transferred or assigned.
        </p>
        <p className={P}>
          (g) Monthly Fee only. The lock applies to the Monthly Fee. Company may still change features, limits and other
          terms under Section 13, and Founder Pricing does not apply to any later purchase.
        </p>

        <h2 className={H2}>4. Year-1 Commitment</h2>
        <p className={P}>
          4.1 Term. By purchasing a tier, Client commits to twelve (12) consecutive months of Monthly Fee billing
          (the &ldquo;Year-1 Term&rdquo;), beginning on the date Client&apos;s first Monthly Fee is charged.
        </p>
        <p className={P}>
          4.2 Early Cancellation. If Client cancels before completing the Year-1 Term, Client will pay an early
          termination fee equal to the greater of (a) $500, or (b) fifty percent (50%) of the remaining Monthly Fees
          owed for the balance of the Year-1 Term, due immediately upon cancellation.
        </p>
        <p className={P}>
          4.3 After Year 1. Once the Year-1 Term is complete, this Agreement continues on a month-to-month basis
          until terminated in writing by either Client or Company, with at least forty-five (45) days&apos; advance
          notice (email to support@lccommandsuite.com is sufficient from Client&apos;s side).
        </p>

        <h2 className={H2}>5. Refund Policy</h2>
        <p className={P}>
          5.1 Implementation Fee. The Implementation Fee is non-refundable once implementation work has begun.
        </p>
        <p className={P}>
          5.2 Monthly Fees. Monthly Fees already charged are non-refundable. Client may cancel future Monthly Fee
          billing in accordance with Section 4.
        </p>

        <h2 className={H2}>6. Client Responsibilities</h2>
        <p className={P}>
          Client agrees to provide accurate information, use the Suite for lawful business purposes only, keep login
          credentials confidential, and participate in good faith in the implementation and coaching process.
        </p>
        <p className={P}>
          Taking payments in the Suite. If Client connects its own Stripe account, payments from Client&apos;s customers
          are made directly to Client&apos;s Stripe account under Client&apos;s own agreement with Stripe. SKC LLC is not a
          party to those payments, does not receive, hold or transfer Client&apos;s funds, and charges no fee on them.
          Client is responsible for its prices, taxes, refunds, disputes and its own terms with its customers, and may
          disconnect Stripe at any time.
        </p>

        <h2 className={H2}>7. Intellectual Property</h2>
        <p className={P}>
          The Suite, including its software, content, frameworks, and materials, is owned by Company and licensed
          &mdash; not sold &mdash; to Client for use during the term of this Agreement. Client retains all rights to
          Client&apos;s own business data entered into the Suite.
        </p>

        <h2 className={H2}>8. Confidentiality</h2>
        <p className={P}>
          Each party will keep confidential any non-public business information shared by the other party in
          connection with this Agreement, and will not disclose it except as needed to perform under this Agreement
          or as required by law.
        </p>

        <h2 className={H2}>9. Disclaimer of Warranties</h2>
        <p className={P}>
          The Suite and coaching services are provided &ldquo;as is.&rdquo; Company does not guarantee specific
          business results, revenue, or outcomes. Client&apos;s results depend on many factors outside Company&apos;s
          control, including Client&apos;s own effort and market conditions.
        </p>

        <h2 className={H2}>10. Limitation of Liability</h2>
        <p className={P}>
          To the maximum extent permitted by law, Company&apos;s total liability arising out of this Agreement will
          not exceed the amount Client paid to Company in the twelve (12) months preceding the claim. Company is not
          liable for indirect, incidental, or consequential damages.
        </p>

        <h2 className={H2}>11. Term and Termination</h2>
        <p className={P}>
          This Agreement begins on the date Client first purchases a tier and continues until terminated as
          described in Section 4. Company may suspend or terminate Client&apos;s access for material breach of this
          Agreement, including non-payment, after reasonable notice.
        </p>

        <h2 className={H2}>12. Governing Law</h2>
        <p className={P}>
          This Agreement is governed by the laws of the State of Colorado, without regard to conflict-of-law
          principles. Any dispute arising under this Agreement will be resolved in the state or federal courts
          located in Arapahoe County, Colorado.
        </p>

        <h2 className={H2}>13. Changes to These Terms</h2>
        <p className={P}>
          Company may update these Terms of Sale from time to time. Material changes will be communicated to active
          Clients by email. Continued use of the Suite after a change takes effect constitutes acceptance.
        </p>

        <h2 className={H2}>14. Contact and Notices</h2>
        <p className={P}>
          Questions about this Agreement can be sent to support@lccommandsuite.com. Formal legal notices under this
          Agreement should be sent to support@lccommandsuite.com, with a copy by mail to Sacred Kaleidoscope
          Community LLC, 5787 S Odessa St, Centennial, Colorado 80015.
        </p>

        <div className="mt-14 flex flex-wrap gap-6 border-t border-[#F3EEE4]/10 pt-6 text-sm">
          <a href="/legal/year-1-agreement" className="font-semibold text-[#E3C27C] hover:underline">
            Year-1 Commitment Acknowledgment &rarr;
          </a>
          <a href="/legal/privacy-policy" className="font-semibold text-[#E3C27C] hover:underline">
            Privacy Policy &rarr;
          </a>
        </div>
      </div>
    </main>
  );
}
