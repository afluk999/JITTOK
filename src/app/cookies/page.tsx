import Link from "next/link";
import InfoPage from "@/components/InfoPage";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({ title: "Cookies", description: "What the JITTOK website saves on your device, and how to remove it.", path: "/cookies" });

const saved = [
  ["Cart", "The products, sizes and payment choice in your cart", "Until you order or empty the cart"],
  ["Saved items", "The products you marked with a heart", "Until you remove them"],
  ["Recent orders", "Your last 10 orders, so you can track them", "Until you clear your browser data"],
  ["Order message", "The WhatsApp message for the order you just placed", "Until you close the tab"],
  ["This notice", "That you have closed the cookie notice", "Until you clear your browser data"],
];

export default function CookiesPage() {
  return <InfoPage title="Cookies">
    <p>We do not use advertising or tracking cookies. The shop saves a few things in your own browser so that it works when you come back.</p>
    <h2>What we save</h2>
    <table>
      <thead><tr><th scope="col">Name</th><th scope="col">What it is</th><th scope="col">How long</th></tr></thead>
      <tbody>{saved.map(([name, what, time]) => <tr key={name}><th scope="row">{name}</th><td>{what}</td><td>{time}</td></tr>)}</tbody>
    </table>
    <h2>How to remove it</h2>
    <p>Clear the data for jittok.in in your browser settings. Your cart, saved items and recent orders on this device will be gone. Orders you have already placed are not affected.</p>
    <h2>Other websites</h2>
    <p>WhatsApp, Instagram and Facebook open on their own websites or apps and follow their own cookie rules.</p>
    <h2>If this changes</h2>
    <p>If we ever add cookies that are not needed for the shop to work, we will ask you first and update this page. Our <Link href="/privacy">privacy page</Link> explains how we use your order details.</p>
  </InfoPage>;
}
