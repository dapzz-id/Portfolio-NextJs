import { redirect } from "next/navigation";
import { getVerifiedSessionContext } from "@/src/lib/security/auth";
import MfaVerifyClient from "./MfaVerifyClient";

export const dynamic = "force-dynamic";

export default async function AdminMfaPage() {
  const session = await getVerifiedSessionContext({ allowMfaPending: true });
  if (!session) {
    redirect("/admin/login");
  }
  if (session.mfaVerified) {
    redirect("/admin");
  }

  return <MfaVerifyClient email={session.email} />;
}
