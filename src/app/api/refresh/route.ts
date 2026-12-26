import { revalidateTag } from "next/cache";
import { ADMIN_EMAIL } from "@/lib/adminAccess";
import { app } from "@/lib/firebaseApp";
import { SHOP_TAG } from "@/lib/serverCatalog";

// Called after a save in admin, so shoppers see the change at once. Firebase
// itself checks the sign-in, and only the shop owner's account is accepted.
export async function POST(request: Request) {
  const idToken = request.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!idToken) return Response.json({ error: "Sign in first." }, { status: 401 });

  const answer = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${app.options.apiKey}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idToken }), cache: "no-store",
  }).catch(() => null);
  const user = answer?.ok ? (await answer.json()).users?.[0] : null;
  if (user?.email !== ADMIN_EMAIL || user.emailVerified !== true) return Response.json({ error: "Not allowed." }, { status: 403 });

  revalidateTag(SHOP_TAG, { expire: 0 });
  return Response.json({ refreshed: true });
}
