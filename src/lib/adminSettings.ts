import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { requireAdmin } from "@/lib/adminAccess";
import { db } from "@/lib/firebase";
import { normaliseCostSettings, type CostSettings } from "@/lib/profit";

/*
 * Private shop settings. Product costs and payment details must never go in
 * products or siteContent, because every visitor can read those.
 */
export type AdminSettings = { costs: CostSettings; paymentDetails: string };

const settingsRef = doc(db, "adminSettings", "shop");

export async function getAdminSettings(): Promise<AdminSettings> {
  await requireAdmin();
  const data = (await getDoc(settingsRef)).data();
  return { costs: normaliseCostSettings(data?.costs), paymentDetails: typeof data?.paymentDetails === "string" ? data.paymentDetails : "" };
}

export async function updateAdminSettings(settings: AdminSettings) {
  await requireAdmin();
  await setDoc(settingsRef, { costs: normaliseCostSettings(settings.costs), paymentDetails: settings.paymentDetails.trim(), updatedAt: serverTimestamp() });
}

export function explainAdminError(error: unknown) {
  return (error as { code?: string } | null)?.code === "permission-denied"
    ? "Firebase refused this. Publish the new Firestore rules first (the firestore.rules file), then try again."
    : error instanceof Error ? error.message : "Something went wrong. Try again.";
}
