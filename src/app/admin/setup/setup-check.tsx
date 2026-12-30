"use client";

import { useCallback, useEffect, useState } from "react";
import { Card, errorText, Note, PageHead, type Notice } from "@/components/admin/ui";
import { getAdminSettings } from "@/lib/adminSettings";
import { getHomeContent } from "@/lib/contentService";
import { emailsAreReady, sendTestEmail } from "@/lib/orderEmailRequest";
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

function EmailSetup() {
  const [state, setState] = useState<"checking" | "ready" | "missing" | "unknown">("checking");
  const [notice, setNotice] = useState<Notice>(null);
  const [sending, setSending] = useState(false);
  useEffect(() => { emailsAreReady().then((ready) => setState(ready ? "ready" : "missing"), () => setState("unknown")); }, []);

  async function test() {
    setSending(true);
    setNotice(await sendTestEmail().then((to) => ({ text: `Test email sent to ${to}. Look in that inbox.`, tone: "green" as const }), (error) => ({ text: errorText(error), tone: "red" as const })));
    setSending(false);
  }

  return <Card title="Automatic order emails" text="Customers who give an email address get one when their order is confirmed, sent and delivered.">
    <p><span className="ad-tag" data-tone={state === "ready" ? "green" : state === "missing" ? "amber" : undefined}>{{ checking: "Checking", ready: "Password added", missing: "Not set up yet", unknown: "Could not check. Reload the page." }[state]}</span></p>
    <Note notice={notice} />
    {state === "ready" ? <div className="ad-row"><button type="button" className="ad-btn" disabled={sending} onClick={() => void test()}>{sending ? "Sending" : "Send a test email"}</button></div> : null}
    <details open={state === "missing"}><summary>How to set it up</summary><ol style={{ paddingLeft: 20, display: "grid", gap: 9 }}>
      <li>Sign in to Google as the shop&apos;s Gmail and turn on <a href="https://myaccount.google.com/signinoptions/twosv" target="_blank" rel="noopener noreferrer">2-Step Verification</a>.</li>
      <li>Open <a href="https://myaccount.google.com/apppasswords" target="_blank" rel="noopener noreferrer">App passwords</a>, type <strong>Jittok website</strong> and press Create. Copy the 16 letters. Do not send them to anyone.</li>
      <li>In <a href="https://vercel.com/dashboard" target="_blank" rel="noopener noreferrer">Vercel</a>, open jittok, then Settings, then Environment Variables. Add the name <strong>GMAIL_APP_PASSWORD</strong>, paste the letters as the value, and save.</li>
      <li>In Vercel, open Deployments and redeploy the newest one. Then come back here and send a test email.</li>
    </ol><p className="ad-muted">If you change the Google password later, Google cancels the app password. Make a new one the same way.</p></details>
  </Card>;
}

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
    <EmailSetup />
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
