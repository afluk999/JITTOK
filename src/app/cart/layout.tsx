import type { ReactNode } from "react";
import { pageMetadata } from "@/lib/seo";

// The page itself runs in the browser, so its title and description live here.
export const metadata = pageMetadata({
  title: "Your Cart",
  description: "The items in your JITTOK cart.",
  path: "/cart",
  index: false,
});

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
