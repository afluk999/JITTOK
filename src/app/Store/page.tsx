import { pageMetadata } from "@/lib/seo";
import StorePage from "./store-client";

export const metadata = pageMetadata({
  title: "Shades, Watches, Chains, Caps & Shoes",
  description: "Shop JITTOK accessories: shades, watches, chains, caps, shoes and pants to finish your streetwear fit, with delivery across India.",
  path: "/Store",
});

export default function Page() {
  return <StorePage />;
}
