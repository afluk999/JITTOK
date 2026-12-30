"use client";

import { usePathname } from "next/navigation";
import AnnouncementBar from "@/components/AnnouncementBar";
import CookieNotice from "@/components/CookieNotice";
import Navbar from "@/components/Navbar";
import SiteLoader from "@/components/SiteLoader";

export default function StorefrontShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const admin = path === "/admin" || path.startsWith("/admin/");
  return <>
    {!admin && <><SiteLoader /><AnnouncementBar /><Navbar /></>}
    {children}
    {!admin && path !== "/checkout" && <CookieNotice />}
  </>;
}
