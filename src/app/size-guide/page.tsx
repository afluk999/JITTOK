import type { Metadata } from "next";
import InfoPage from "@/components/InfoPage";
import SizeChart from "@/components/SizeChart";
import { sizeCharts } from "@/data/sizeCharts";

export const metadata: Metadata = { title: "Size Guide", description: "Chest, length, shoulder and sleeve measurements for JITTOK ringer, waffle, slub and henley tees." };

export default function SizeGuidePage() {
  return <InfoPage title="Size guide">
    <p>Lay a tee you already like flat, measure it, and compare it with the chart. Between two sizes, choose the bigger one for a relaxed fit.</p>
    {sizeCharts.map((chart) => <section key={chart.slug}><h2>{chart.name}</h2><SizeChart chart={chart} /></section>)}
    <h2>How to measure</h2>
    <ul>
      <li>Chest: straight across from armpit to armpit, then doubled</li>
      <li>Length: from the highest point of the shoulder to the hem</li>
      <li>Sleeve: from the shoulder seam to the cuff</li>
    </ul>
  </InfoPage>;
}
