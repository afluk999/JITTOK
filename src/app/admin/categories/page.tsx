"use client";

import { useState, type ReactNode } from "react";
import { Card, MoveButtons, moved, PageHead, Switch, useSiteContent } from "@/components/admin/ui";
import type { HomeContent } from "@/lib/contentService";

const makeSlug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

function AddName({ label, taken, onAdd }: { label: string; taken: string[]; onAdd: (name: string, slug: string) => void }) {
  const [name, setName] = useState("");
  const slug = makeSlug(name);
  const add = () => { if (slug && !taken.includes(slug)) { onAdd(name.trim(), slug); setName(""); } };
  return <div>
    <div style={{ display: "flex", gap: 8 }}>
      <input className="ad-input" aria-label={label} placeholder={label} value={name} onChange={(event) => setName(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); add(); } }} />
      <button type="button" className="ad-btn ad-btn--line" disabled={!slug || taken.includes(slug)} onClick={add}>Add</button>
    </div>
    {slug && taken.includes(slug) ? <p className="ad-muted">You already have this one.</p> : null}
  </div>;
}

const check = (content: HomeContent) => [...content.collectionsList, ...content.categoriesList, ...content.storeCategoriesList].some((item) => !item.name.trim()) ? "Every name needs at least one letter." : "";

export default function CollectionsEditor() {
  const { content, set, loading, bar } = useSiteContent(check);
  if (!content) return loading;

  // The place in the list is saved as a number too, because the website sorts by it.
  const numbered = <T extends { order: number }>(list: T[]) => list.map((item, order) => ({ ...item, order }));
  function rows<T extends { id: string; name: string; order: number }>(list: T[], save: (list: T[]) => void, extra?: (item: T, change: (patch: Partial<T>) => void) => ReactNode) {
    return <ul style={{ listStyle: "none", display: "grid", gap: 10 }}>{list.map((item, index) => {
      const change = (patch: Partial<T>) => save(list.map((old) => old.id === item.id ? { ...old, ...patch } : old));
      return <li key={item.id} className="ad-row">
        <input className="ad-input" style={{ flex: "1 1 180px", width: "auto" }} aria-label={`Name of ${item.id}`} value={item.name} onChange={(event) => change({ name: event.target.value } as Partial<T>)} />
        {extra?.(item, change)}
        <MoveButtons index={index} count={list.length} name={item.name} onMove={(to) => save(numbered(moved(list, index, to)))} onRemove={list.length > 1 ? () => save(numbered(list.filter((old) => old.id !== item.id))) : undefined} />
      </li>;
    })}</ul>;
  }

  return <>
    <PageHead title="Collections" text="The groups shoppers can choose from. Removing a group does not delete the products in it." />
    <Card title="Collections" text="Raglan, Crewneck and so on. An open collection shows its shirts. A closed one says it is coming soon.">
      {rows(content.collectionsList, (collectionsList) => set({ collectionsList }), (item, change) => <Switch label={item.status === "live" ? "Open" : "Coming soon"} name={`Open ${item.name}`} on={item.status === "live"} onChange={(on) => change({ status: on ? "live" : "coming-soon" })} />)}
      <AddName label="New collection" taken={content.collectionsList.map(({ slug }) => slug)} onAdd={(name, slug) => set({ collectionsList: numbered([...content.collectionsList, { id: slug, slug, name, status: "live", order: 0 }]) })} />
    </Card>
    <Card title="Store page" text="Groups for accessories. A group shows on the Store page once a product is in it.">
      {rows(content.storeCategoriesList, (storeCategoriesList) => set({ storeCategoriesList }))}
      <AddName label="New accessory group" taken={content.storeCategoriesList.map(({ slug }) => slug)} onAdd={(name, slug) => set({ storeCategoriesList: numbered([...content.storeCategoriesList, { id: slug, slug, name, order: 0 }]) })} />
    </Card>
    <Card title="Product types" text="Used for your own list and for Google Shopping.">
      {rows(content.categoriesList, (categoriesList) => set({ categoriesList }))}
      <AddName label="New product type" taken={content.categoriesList.map(({ id }) => id)} onAdd={(name, id) => set({ categoriesList: numbered([...content.categoriesList, { id, name, order: 0 }]) })} />
    </Card>
    {bar}
  </>;
}
