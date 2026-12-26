import type { ReactNode } from "react";
import { pageMetadata } from "@/lib/seo";

// The page itself runs in the browser, so its title and description live here.
export const metadata = pageMetadata({
  title: "Checkout",
  description: "Place your JITTOK order.",
  path: "/checkout",
  index: false,
});

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
