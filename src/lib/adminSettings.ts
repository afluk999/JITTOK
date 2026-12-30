import { adminFirestore } from "@/lib/firestoreAccess";
import { normaliseCostSettings, type CostSettings } from "@/lib/profit";

/*
 * Private shop settings. Product costs and payment details must never go in
 * products or siteContent, because every visitor can read those.
 */
export type AdminSettings = { costs: CostSettings; paymentDetails: string };


export async function getAdminSettings(): Promise<AdminSettings> {
  const { doc, getDoc, db } = await adminFirestore();
  const data = (await getDoc(doc(db, "adminSettings", "shop"))).data();
  return { costs: normaliseCostSettings(data?.costs), paymentDetails: typeof data?.paymentDetails === "string" ? data.paymentDetails : "" };
}

export async function updateAdminSettings(changes: Partial<AdminSettings>) {
  const settings = { ...(await getAdminSettings()), ...changes };
  const { doc, serverTimestamp, setDoc, db } = await adminFirestore();
  await setDoc(doc(db, "adminSettings", "shop"), { costs: normaliseCostSettings(settings.costs), paymentDetails: settings.paymentDetails.trim(), updatedAt: serverTimestamp() });
}

export function explainAdminError(error: unknown) {
  return (error as { code?: string } | null)?.code === "permission-denied"
    ? "Firebase refused this. Open Setup check in the menu and follow the steps there, then try again."
    : error instanceof Error ? error.message : "Something went wrong. Try again.";
}
