"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Trash2, Upload, X } from "lucide-react";
import { getHomeContent, normaliseHomeContent, updateHomeContent, type HomeContent } from "@/lib/contentService";
import { uploadPhoto } from "@/lib/uploadPhoto";

/* The building blocks that every admin page shares. */

export type Notice = { text: string; tone?: "red" | "green" | "amber" } | null;

export const errorText = (error: unknown) => (error as { code?: string } | null)?.code === "permission-denied"
  ? "Firebase refused this. Open Setup check in the menu and follow the steps there."
  : error instanceof Error ? error.message : "Something went wrong. Try again.";

export function PageHead({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  return <header className="ad-head"><div><h1>{title}</h1>{text ? <p>{text}</p> : null}</div>{children ? <div className="ad-row">{children}</div> : null}</header>;
}

export function Note({ notice }: { notice: Notice }) {
  return <div role="status">{notice ? <p className="ad-note" data-tone={notice.tone}>{notice.text}</p> : null}</div>;
}

export function Card({ title, text, on, words = ["Shown", "Hidden"], onSwitch, children }: { title: string; text?: string; on?: boolean; words?: [string, string]; onSwitch?: (on: boolean) => void; children?: ReactNode }) {
  return <section className="ad-card" data-off={on === false} aria-label={title}>
    <div className="ad-card__head">
      <div><h2>{title}</h2>{text ? <p>{text}</p> : null}</div>
      {onSwitch ? <Switch label={on ? words[0] : words[1]} name={`${title}: ${words[0]}`} on={on ?? true} onChange={onSwitch} /> : null}
    </div>
    {children ? <div className="ad-card__body">{children}</div> : null}
  </section>;
}

export function Switch({ label, name, on, onChange }: { label: string; name?: string; on: boolean; onChange: (on: boolean) => void }) {
  return <label className="ad-switch"><input type="checkbox" role="switch" aria-label={name} checked={on} onChange={(event) => onChange(event.target.checked)} />{label}</label>;
}

export function Text({ label, value, onChange, hint, rows, type = "text", placeholder, required }: {
  label: string; value: string; onChange: (value: string) => void; hint?: string; rows?: number; type?: string; placeholder?: string; required?: boolean;
}) {
  const shared = { value, placeholder, required, onChange: (event: { target: { value: string } }) => onChange(event.target.value) };
  return <label className="ad-field">{label}{rows ? <textarea rows={rows} {...shared} /> : <input type={type} {...shared} />}{hint ? <small>{hint}</small> : null}</label>;
}

// Empty while nothing is typed, so a 0 never gets in the way.
export function Amount({ label, value, onChange, hint, max }: { label: string; value: number | undefined; onChange: (value: number | undefined) => void; hint?: string; max?: number }) {
  return <label className="ad-field">{label}
    <input type="number" inputMode="decimal" min={0} max={max} step="any" value={value ?? ""} onChange={(event) => onChange(event.target.value === "" ? undefined : Math.max(0, Number(event.target.value)))} />
    {hint ? <small>{hint}</small> : null}</label>;
}

export function UploadButton({ label, multiple = false, onPhotos, onError, small = true }: {
  label: string; multiple?: boolean; onPhotos: (urls: string[]) => void; onError: (text: string) => void; small?: boolean;
}) {
  const [progress, setProgress] = useState("");
  async function choose(files: File[]) {
    if (files.length === 0) return;
    onError("");
    const urls: string[] = [];
    try {
      for (const [index, file] of files.entries()) {
        setProgress(files.length > 1 ? `Uploading ${index + 1} of ${files.length}` : "Uploading");
        urls.push(await uploadPhoto(file));
      }
    } catch (error) { onError(errorText(error)); }
    if (urls.length > 0) onPhotos(urls);
    setProgress("");
  }
  return <label className={`ad-btn ad-btn--line ad-upload${small ? " ad-btn--small" : ""}`}><Upload size={16} aria-hidden="true" />{progress || label}
    <input type="file" accept="image/*" multiple={multiple} disabled={Boolean(progress)} aria-label={label}
      onChange={(event) => { const files = [...(event.target.files ?? [])]; event.target.value = ""; void choose(files); }} /></label>;
}

export function Photo({ label, value, original, onChange, hint, wide = false }: {
  label: string; value: string; original?: string; onChange: (url: string) => void; hint?: string; wide?: boolean;
}) {
  const [error, setError] = useState("");
  return <div className={`ad-photo${wide ? " ad-photo--wide" : ""}`} role="group" aria-label={label}>
    {/* eslint-disable-next-line @next/next/no-img-element -- a small preview for the owner, not part of the shop */}
    <div className="ad-photo__box">{value ? <img src={preview(value)} alt="" /> : "No photo"}</div>
    <div>
      <h3>{label}</h3>
      {hint ? <p className="ad-muted">{hint}</p> : null}
      <div className="ad-row" style={{ marginTop: 9 }}>
        <UploadButton label={value ? "Change photo" : "Add photo"} onPhotos={([url]) => onChange(url)} onError={setError} />
        {original !== undefined && value !== original ? <button type="button" className="ad-btn ad-btn--line ad-btn--small" onClick={() => onChange(original)}>{original ? "Use the original" : "Remove"}</button> : null}
      </div>
      {error ? <p role="alert" style={{ color: "#9c1c1c", marginTop: 8 }}>{error}</p> : null}
    </div>
  </div>;
}

// Uploaded photos can be large, so the admin shows a small version.
export function preview(url: string, width = 600) {
  return url.startsWith("https://res.cloudinary.com/") ? url.replace("/image/upload/", `/image/upload/w_${width},q_auto,f_auto/`) : url;
}

export function MoveButtons({ index, count, name, onMove, onRemove }: { index: number; count: number; name: string; onMove: (to: number) => void; onRemove?: () => void }) {
  return <span className="ad-row" style={{ gap: 5, flexWrap: "nowrap" }}>
    <button type="button" className="ad-icon" aria-label={`Move ${name} earlier`} disabled={index === 0} onClick={() => onMove(index - 1)}><ArrowUp size={16} /></button>
    <button type="button" className="ad-icon" aria-label={`Move ${name} later`} disabled={index === count - 1} onClick={() => onMove(index + 1)}><ArrowDown size={16} /></button>
    {onRemove ? <button type="button" className="ad-icon" aria-label={`Remove ${name}`} onClick={onRemove}><Trash2 size={16} /></button> : null}
  </span>;
}

export function moved<T>(list: T[], from: number, to: number) {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

export function Dialog({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const dialog = ref.current; dialog?.showModal(); return () => dialog?.close(); }, []);
  return <dialog ref={ref} className="ad-dialog" aria-label={title} onCancel={(event) => { event.preventDefault(); onClose(); }}>
    <div className="ad-dialog__in">
      <header><h2>{title}</h2><button type="button" className="ad-icon" aria-label="Close" onClick={onClose}><X size={18} /></button></header>
      <div className="ad-dialog__body">{children}</div>
      {footer ? <footer>{footer}</footer> : null}
    </div>
  </dialog>;
}

/* Changes that are not saved yet. The menu asks before leaving them behind. */
let unsaved = false;
export const mayLeave = () => !unsaved || window.confirm("You have changes that are not saved. Leave without saving?");

export function useUnsaved(dirty: boolean) {
  useEffect(() => {
    unsaved = dirty;
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => { unsaved = false; window.removeEventListener("beforeunload", warn); };
  }, [dirty]);
}

export function SaveBar({ dirty, saving, notice, onSave, onUndo, label = "Save and publish" }: {
  dirty: boolean; saving: boolean; notice: Notice; onSave: () => void; onUndo?: () => void; label?: string;
}) {
  if (!dirty && !notice) return null;
  return <div className="ad-save">
    <p role="status" data-tone={notice?.tone}>{notice?.text ?? "Changes not saved yet"}</p>
    {dirty && onUndo ? <button type="button" className="ad-btn ad-btn--line" disabled={saving} onClick={onUndo}>Undo</button> : null}
    {dirty ? <button type="button" className="ad-btn" disabled={saving} onClick={onSave}>{saving ? "Saving" : label}</button> : null}
  </div>;
}

/*
 * Loads the website's settings and saves only what was changed on this page, so
 * two pages open at the same time cannot overwrite each other.
 */
export function useSiteContent(check?: (content: HomeContent) => string) {
  const [saved, setSaved] = useState<HomeContent | null>(null);
  const [changes, setChanges] = useState<Partial<HomeContent>>({});
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const dirty = Object.keys(changes).length > 0;
  useUnsaved(dirty);

  useEffect(() => {
    let active = true;
    getHomeContent().then((content) => { if (active) setSaved(content); })
      .catch(() => { if (active) setNotice({ text: "The website settings could not be loaded. Reload the page.", tone: "red" }); });
    return () => { active = false; };
  }, []);

  const content = saved ? { ...saved, ...changes } : null;

  async function save() {
    if (!content) return;
    const problem = check?.(content);
    if (problem) { setNotice({ text: problem, tone: "red" }); return; }
    setSaving(true);
    try {
      const clean = normaliseHomeContent(content);
      await updateHomeContent(Object.fromEntries(Object.keys(changes).map((key) => [key, clean[key as keyof HomeContent]])));
      setSaved(clean); setChanges({}); setNotice({ text: "Saved. The website is updated.", tone: "green" });
    } catch (error) { setNotice({ text: errorText(error), tone: "red" }); }
    finally { setSaving(false); }
  }

  return {
    content,
    set: (patch: Partial<HomeContent>) => { setNotice(null); setChanges((current) => ({ ...current, ...patch })); },
    loading: content ? null : <Note notice={notice ?? { text: "Loading" }} />,
    bar: content ? <SaveBar dirty={dirty} saving={saving} notice={notice} onSave={() => void save()} onUndo={() => { setChanges({}); setNotice(null); }} /> : null,
  };
}
