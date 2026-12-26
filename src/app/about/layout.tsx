import type { ReactNode } from "react";
import { pageMetadata } from "@/lib/seo";

// The page itself runs in the browser, so its title and description live here.
export const metadata = pageMetadata({
  title: "About the Brand",
  description: "JITTOK is an independent Indian streetwear label built around expression, movement and everyday individuality.",
  path: "/about",
});

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
