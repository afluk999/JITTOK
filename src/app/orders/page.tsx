import { pageMetadata } from "@/lib/seo";
import OrdersPage from "./orders-client";

export const metadata = pageMetadata({
  title: "Track Your Order",
  description: "Track your JITTOK order.",
  path: "/orders",
  index: false,
});

export default function Page() {
  return <OrdersPage />;
}
