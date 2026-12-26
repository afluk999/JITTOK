import type { ReactNode } from "react";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "About the Brand",
  description: "JITTOK is a streetwear label from India. We make raglans and crewnecks with our name kept small or worn loud, and you decide how to wear them.",
  path: "/about",
});

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
