import { pageMetadata } from "@/lib/seo";
import CartPage from "./cart-client";

export const metadata = pageMetadata({
  title: "Your Cart",
  description: "Review the items in your JITTOK cart.",
  path: "/cart",
  index: false,
});

export default function Page() {
  return <CartPage />;
}
