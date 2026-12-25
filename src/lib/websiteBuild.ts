// Website Alignment Build (decided by Babs 2026-09-27). Every client gets the free Website Alignment
// Review; the Build is up to 5 pages, Claude builds, Babs reviews before launch, 5 builds a month. The December 17
// enrollment deadline ended and was removed everywhere, and the price became $3,997 or 2 x $1,998.50 (Babs, 2026-12-25). Change the price here and every page follows.
export const WEBSITE_BUILD = {
  flow: "website_build",
  productName: "Website Alignment Build",
  description: "A mission-aligned website of up to 5 pages, built from your Website Alignment Review. Live within 30 days.",
  fullCents: 399700,
  installmentCents: 199850, // 2 monthly payments
};

const usd = (cents: number) => "$" + (cents / 100).toLocaleString("en-US", { minimumFractionDigits: cents % 100 ? 2 : 0 });
export const WEBSITE_BUILD_PRICE = usd(WEBSITE_BUILD.fullCents);
export const WEBSITE_BUILD_INSTALLMENT = usd(WEBSITE_BUILD.installmentCents);
