"use client";

import { useCallback, useState } from "react";
import { usePathname } from "next/navigation";
import AnnouncementBar from "@/components/AnnouncementBar";
import Navbar from "@/components/Navbar";
import FloatingSocialButtons from "@/components/FloatingSocialButtons";
import SiteLoader from "@/components/SiteLoader";

export default function StorefrontShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const admin = path === "/admin" || path.startsWith("/admin/");
  const [ready, setReady] = useState(false);
  const loaderLeaving = useCallback(() => setReady(true), []);
  return <>
    {!admin && <><SiteLoader onLeave={loaderLeaving} /><AnnouncementBar /><Navbar ready={ready} /></>}
    {children}
    {!admin && path !== "/cart" && path !== "/checkout" && <FloatingSocialButtons />}
  </>;
}
