import { notFound } from "next/navigation";
import { isAlignmentArchitect } from "@/lib/authz";
import FeatureDirectory from "./FeatureDirectory";

export const dynamic = "force-dynamic";

// Alignment Architect only. Changed by Babs here, or by Eloise in Telegram with Babs's Approve; nothing else writes it.
export default async function FeatureDirectoryPage() {
  if (!(await isAlignmentArchitect())) notFound();
  return <FeatureDirectory />;
}
