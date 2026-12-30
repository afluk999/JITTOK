import { revalidateTag } from "next/cache";
import { refuseUnlessAdmin } from "@/lib/adminRequest";
import { SHOP_TAG } from "@/lib/serverCatalog";

// Called after a save in admin, so shoppers see the change at once.
export async function POST(request: Request) {
  const refusal = await refuseUnlessAdmin(request);
  if (refusal) return refusal;
  revalidateTag(SHOP_TAG, { expire: 0 });
  return Response.json({ refreshed: true });
}
