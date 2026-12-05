import { redirect } from "next/navigation";
import { getVerifiedSessionContext } from "@/src/lib/security/auth";
import LoginFormClient from "./LoginFormClient";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const session = await getVerifiedSessionContext({ allowMfaPending: true });
  if (session) {
    if (session.totpEnabled && !session.mfaVerified) {
      redirect("/admin/mfa");
    }
    redirect("/admin");
  }

  return <LoginFormClient />;
}
