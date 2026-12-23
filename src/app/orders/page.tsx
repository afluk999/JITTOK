import type { Metadata } from "next";
import TrackOrder from "./track-order";

export const metadata: Metadata = { title: "Track order", description: "See where your JITTOK order is with your order ID." };

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ ref?: string | string[] }> }) {
  const { ref } = await searchParams;
  return <TrackOrder initialReference={typeof ref === "string" ? ref : ""} />;
}
