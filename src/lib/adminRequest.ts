import { ADMIN_EMAIL } from "@/lib/adminAccess";
import { app } from "@/lib/firebaseApp";

/*
 * For our own /api addresses. Firebase itself checks the sign-in that the admin
 * panel sends along, and only the shop owner's verified account is accepted.
 * Returns the refusal to send back, or null when the owner is asking.
 */
export async function refuseUnlessAdmin(request: Request): Promise<Response | null> {
  const idToken = request.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!idToken) return Response.json({ error: "Sign in first." }, { status: 401 });

  const answer = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${app.options.apiKey}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idToken }), cache: "no-store",
  }).catch(() => null);
  const user = answer?.ok ? (await answer.json()).users?.[0] : null;
  return user?.email === ADMIN_EMAIL && user.emailVerified === true ? null : Response.json({ error: "Not allowed. Sign in again." }, { status: 403 });
}
