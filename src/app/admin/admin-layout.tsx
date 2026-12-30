"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import AdminMenu from "@/components/admin/AdminMenu";
import { onAdminStateChanged } from "@/lib/adminAccess";
import { auth } from "@/lib/firebase";

// Every admin page except the sign-in page waits here until the owner is signed in.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const signInPage = usePathname() === "/admin";
  const router = useRouter();
  const [allowed, setAllowed] = useState(false);

  useEffect(() => onAdminStateChanged(auth, (user) => {
    setAllowed(Boolean(user));
    if (!user) router.replace("/admin");
  }), [router]);

  if (signInPage) return <main className="ad ad-login">{children}</main>;
  if (!allowed) return <main className="ad ad-login"><p role="status">Checking your sign-in</p></main>;
  return <div className="ad ad-shell"><AdminMenu /><main className="ad-main">{children}</main></div>;
}
