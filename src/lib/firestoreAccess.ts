/*
 * The Firebase library is large. Shoppers only need it in the cart, at checkout
 * and when tracking an order, so it is downloaded at the first real read.
 */
export const firestore = () => import("@/lib/firestoreClient");

// The same, for work that only the shop owner may do.
export async function adminFirestore() {
  const { requireAdmin } = await import("@/lib/adminAccess");
  await requireAdmin();
  return firestore();
}

/*
 * Pages are kept ready for a minute. After a save in admin this makes the next
 * visitor get the new version straight away. If it fails, the minute passes.
 */
export async function showChangesNow() {
  try {
    const { auth } = await import("@/lib/firebase");
    const token = await auth.currentUser?.getIdToken();
    if (token) await fetch("/api/refresh", { method: "POST", headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(5000) });
  } catch (error) {
    console.error("REFRESH PAGES ERROR:", error);
  }
}
