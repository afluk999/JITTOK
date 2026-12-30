"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { sendEmailVerification, sendPasswordResetEmail, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { Note, type Notice } from "@/components/admin/ui";
import { ADMIN_EMAIL, onAdminStateChanged, requireAdmin } from "@/lib/adminAccess";
import { auth } from "@/lib/firebase";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [unverified, setUnverified] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  useEffect(() => onAdminStateChanged(auth, (user) => { if (user) router.replace("/admin/dashboard"); },
    () => setNotice({ text: "Sign-in could not start. Check your internet and reload.", tone: "red" })), [router]);

  async function signIn(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setNotice(null);
    try {
      const { user } = await signInWithEmailAndPassword(auth, email.trim(), password);
      if (user.email === ADMIN_EMAIL && !user.emailVerified) { setUnverified(true); setNotice({ text: "Confirm your email address first.", tone: "amber" }); return; }
      await requireAdmin();
      router.replace("/admin/dashboard");
    } catch (error) {
      await signOut(auth).catch(() => {});
      setNotice({ text: (error as { code?: string }).code === "auth/network-request-failed" ? "No internet connection. Try again." : "That email or password is not right, or the account is not the shop owner's.", tone: "red" });
    } finally { setBusy(false); }
  }

  async function verify() {
    try {
      if (auth.currentUser) await sendEmailVerification(auth.currentUser);
      await signOut(auth);
      setUnverified(false); setNotice({ text: "Email sent. Open the link in it, then sign in here again.", tone: "green" });
    } catch { setNotice({ text: "The email could not be sent. Try again in a few minutes.", tone: "red" }); }
  }

  async function reset() {
    if (!email.trim()) { setNotice({ text: "Type your email first, then press this again.", tone: "amber" }); return; }
    // The same answer either way, so nobody can test which emails have an account.
    await sendPasswordResetEmail(auth, email.trim()).catch(() => {});
    setNotice({ text: "If this email has an account, a link to set a new password is on its way.", tone: "green" });
  }

  return <form onSubmit={signIn}>
    {/* eslint-disable-next-line @next/next/no-img-element -- small, and already loaded by the shop */}
    <img src="/jittok-logo.webp" alt="" />
    <h1>JITTOK admin</h1>
    <Note notice={notice} />
    {unverified ? <button type="button" className="ad-btn" onClick={() => void verify()}>Send me the confirmation email</button> : <>
      <label className="ad-field">Email<input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
      <label className="ad-field">Password<input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} /></label>
      <button type="submit" className="ad-btn" disabled={busy}>{busy ? "Signing in" : "Sign in"}</button>
      <button type="button" className="ad-textlink" onClick={() => void reset()}>Forgot password</button>
    </>}
  </form>;
}
