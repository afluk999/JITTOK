"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { HomeContent } from "@/lib/contentService";

// The saved settings that every page needs. The server sends them with the page.
export type ShopInfo = Pick<HomeContent, "announcements" | "checkout" | "brandStatement" | "instagramUrl" | "instagramUsername" | "facebookUrl" | "whatsappNumber" | "phoneNumber" | "supportEmail" | "location" | "businessName" | "businessAddress" | "gstNumber" | "complaintsName" | "deliveryTime">;

const ShopInfoContext = createContext<ShopInfo | null>(null);

export function ShopInfoProvider({ info, children }: { info: ShopInfo; children: ReactNode }) {
  return <ShopInfoContext.Provider value={info}>{children}</ShopInfoContext.Provider>;
}

export function useShopInfo() {
  const info = useContext(ShopInfoContext);
  if (!info) throw new Error("useShopInfo must be used inside ShopInfoProvider");
  return info;
}
