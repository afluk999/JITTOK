import TrackOrder from "./track-order";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({ title: "Track order", description: "See where your JITTOK order is with your order ID.", path: "/orders", index: false });

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ ref?: string | string[] }> }) {
  const { ref } = await searchParams;
  return <TrackOrder initialReference={typeof ref === "string" ? ref : ""} />;
}
