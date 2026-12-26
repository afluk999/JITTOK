import type { ReactNode } from "react";
import { pageMetadata } from "@/lib/seo";

// The page itself runs in the browser, so its title and description live here.
export const metadata = pageMetadata({
  title: "Contact",
  description: "Talk to JITTOK on WhatsApp, Instagram or email about orders, sizes and exchanges.",
  path: "/contact",
});

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
