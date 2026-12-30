"use client";

import { useCallback, useEffect, useState } from "react";
import { Card, PageHead } from "@/components/admin/ui";
import { getAdminSettings } from "@/lib/adminSettings";
import { getHomeContent } from "@/lib/contentService";
import { getOrders } from "@/lib/orderService";
import { getProducts } from "@/lib/productService";

type Result = "checking" | "ok" | "blocked" | "offline";
const checks = [
  { name: "Website settings", run: getHomeContent },
  { name: "Products", run: getProducts },
  { name: "Orders", run: getOrders },
  { name: "Costs and payment details", run: getAdminSettings },
];
const words: Record<Result, string> = { checking: "Checking", ok: "Working", blocked: "Blocked by Firebase", offline: "Could not check. Try again." };

export default function SetupCheck({ rules }: { rules: string }) {
  const [results, setResults] = useState<Result[]>(checks.map(() => "checking"));
  const [copied, setCopied] = useState(false);

  const check = useCallback(() => Promise.all(checks.map(({ run }) => run().then((): Result => "ok", (error): Result => (error as { code?: string }).code === "permission-denied" ? "blocked" : "offline"))).then(setResults), []);
  useEffect(() => { void check(); }, [check]);
  const blocked = results.includes("blocked");

  return <>
    <PageHead title="Setup check" text="Looks at whether this admin can read everything it needs. It changes nothing.">
      <button type="button" className="ad-btn ad-btn--line" onClick={() => { setResults(checks.map(() => "checking")); void check(); }}>Check again</button>
    </PageHead>
    <Card title="Connections"><ul className="ad-list" style={{ borderTop: 0 }}>{checks.map(({ name }, index) => <li key={name} className="ad-row" style={{ justifyContent: "space-between", padding: "11px 0" }}>
      <span>{name}</span><span className="ad-tag" data-tone={results[index] === "ok" ? "green" : results[index] === "blocked" ? "red" : undefined}>{words[results[index]]}</span></li>)}</ul></Card>
    <Card title={blocked ? "Fix it in Firebase" : "Firebase rules"} text={blocked ? "Firebase still has the older rules. Do this once, it takes about two minutes." : "Only needed when something above is blocked."}>
      <ol style={{ paddingLeft: 20, display: "grid", gap: 9 }}>
        <li>Press &ldquo;Copy the rules&rdquo;.</li>
        <li>Open Firebase and sign in with the shop&apos;s Google account.</li>
        <li>Check that the database at the top is called <strong>default</strong>, and that you are on the <strong>Rules</strong> tab.</li>
        <li>Select everything in the box, paste the copied rules over it, and press <strong>Publish</strong>.</li>
        <li>Come back here and press &ldquo;Check again&rdquo;.</li>
      </ol>
      <div className="ad-row">
        <button type="button" className="ad-btn" onClick={() => void navigator.clipboard.writeText(rules).then(() => setCopied(true))}>{copied ? "Copied" : "Copy the rules"}</button>
        <a className="ad-btn ad-btn--line" href="https://console.firebase.google.com/project/jittok-e6ab1/firestore/databases/default/rules" target="_blank" rel="noopener noreferrer">Open Firebase</a>
      </div>
      <details><summary>See the rules</summary><pre className="ad-scroll" style={{ fontSize: 13, maxHeight: 340 }}>{rules}</pre></details>
    </Card>
  </>;
}
