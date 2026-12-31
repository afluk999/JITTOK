"use client";

import { useState } from "react";
import ProductPicker, { productLabel } from "@/components/admin/ProductPicker";
import { Card, MoveButtons, moved, Note, PageHead, Photo, preview, Switch, Text, UploadButton, useSiteContent } from "@/components/admin/ui";
import { useProducts } from "@/components/admin/useProducts";
import { defaultHomeContent, defaultShopLines, type FilmPhoto, type HomeContent, type HomeSectionVisibility, type ShopLine } from "@/lib/contentService";
import { defaultHomePresentation, safeInternalHref, type HomePresentation } from "@/lib/homePresentation";
import { getBestSellers, type AdminProduct } from "@/lib/productService";

function check({ presentation: hero, shopLines }: HomeContent) {
  if (hero.heroButton && safeInternalHref(hero.heroHref, "") !== hero.heroHref) return "The button link must start with / such as /collections.";
  if (hero.launchEnabled && (!hero.launchDesktop || !hero.launchAt)) return "Add a photo and a time for the launch, or switch the launch off.";
  if (hero.launchEnabled && safeInternalHref(hero.launchHref, "") !== hero.launchHref) return "The launch link must start with / such as /collections.";
  return shopLines.some((line) => !line.name.trim()) ? "Give each of the three big photos a name." : "";
}

// datetime-local has no time zone. The shop runs on India time.
const toIndia = (iso: string) => iso ? new Date(Date.parse(iso) + 330 * 60000).toISOString().slice(0, 16) : "";
const fromIndia = (value: string) => value ? new Date(`${value}:00+05:30`).toISOString() : "";

// The website needs the real size of each photo to keep its shape.
function measure(src: string) {
  return new Promise<{ width: number; height: number }>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
    image.onerror = () => reject(new Error("The photo was uploaded but could not be opened. Try again."));
    image.src = src;
  });
}

function FilmEditor({ photos, products, onChange }: { photos: FilmPhoto[]; products: AdminProduct[]; onChange: (photos: FilmPhoto[]) => void }) {
  const [problem, setProblem] = useState("");
  const shirts = products.filter((product) => !product.retired && product.status !== "draft" && product.status !== "archived");
  async function add(urls: string[]) {
    try { onChange([...photos, ...await Promise.all(urls.map(async (src) => ({ src, ...await measure(src), slug: "" })))]); }
    catch (error) { setProblem((error as Error).message); }
  }
  return <>
    <ol className="ad-shots">{photos.map((photo, index) => <li key={photo.src}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a small preview for the owner */}
      <img src={preview(photo.src)} alt={`Photo ${index + 1}`} />
      <div><MoveButtons index={index} count={photos.length} name={`photo ${index + 1}`} onMove={(to) => onChange(moved(photos, index, to))} onRemove={() => onChange(photos.filter((item) => item !== photo))} /></div>
      <div style={{ paddingTop: 0 }}><select className="ad-input" aria-label={`Photo ${index + 1} opens`} value={photo.slug} onChange={(event) => onChange(photos.map((item) => item === photo ? { ...item, slug: event.target.value } : item))}>
        <option value="">Opens all shirts</option>{shirts.map((shirt) => <option key={shirt.slug} value={shirt.slug}>{productLabel(shirt)}</option>)}</select></div>
    </li>)}</ol>
    <div><UploadButton label="Add photos" multiple onPhotos={(urls) => void add(urls)} onError={setProblem} /></div>
    {problem ? <p role="alert" style={{ color: "#9c1c1c" }}>{problem}</p> : null}
  </>;
}

export default function HomePageEditor() {
  const { content, set, loading, bar } = useSiteContent(check);
  const { products, problem } = useProducts();
  if (!content) return loading;

  const hero = content.presentation;
  const setHero = (patch: Partial<HomePresentation>) => set({ presentation: { ...hero, ...patch } });
  const setLine = (id: string, patch: Partial<ShopLine>) => set({ shopLines: content.shopLines.map((line) => line.id === id ? { ...line, ...patch } : line) });
  const section = (key: keyof HomeSectionVisibility) => ({ on: content.sectionVisibility[key], onSwitch: (on: boolean) => set({ sectionVisibility: { ...content.sectionVisibility, [key]: on } }) });
  const picker = (title: string, chosen: string[], key: "bestSellers" | "newShirts" | "moreShirts") => products
    ? <ProductPicker title={title} products={products} chosen={chosen} onChange={(slugs) => set({ [key]: slugs })} /> : <Note notice={{ text: problem || "Loading the shirts", tone: problem ? "red" : undefined }} />;
  const best = products ? getBestSellers(products.filter((item) => !item.retired && item.status !== "draft" && item.status !== "archived"), content.bestSellers).map(({ slug }) => slug).slice(0, content.bestSellers.length || 4) : [];

  return <>
    <PageHead title="Home page" text="The parts are in the same order as on the website. Switch a part off to hide it.">
      <a className="ad-btn ad-btn--line" href="/" target="_blank" rel="noopener">Open website</a>
    </PageHead>

    <Card title="1. First screen" text="The big photo with your logo on it." {...section("hero")}>
      <div className="ad-grid">
        <Photo label="Photo for PC" value={hero.heroDesktop} original={defaultHomePresentation.heroDesktop} onChange={(heroDesktop) => setHero({ heroDesktop })} hint="Wide, 1920 x 1080 or bigger" />
        <Photo label="Photo for phones" value={hero.heroMobile || hero.heroDesktop} original={hero.heroDesktop} onChange={(url) => setHero({ heroMobile: url === hero.heroDesktop ? "" : url })} hint="Tall, 1080 x 1920. Uses the PC photo until you add one." />
      </div>
      <div className="ad-grid">
        <Text label="Big words" value={hero.heroTitle} onChange={(heroTitle) => setHero({ heroTitle })} hint="Leave empty to show the JITTOKCULTURE logo" />
        <Text label="Button words" value={hero.heroButton} onChange={(heroButton) => setHero({ heroButton })} hint="Leave empty for no button" />
        {hero.heroButton ? <Text label="Button opens" value={hero.heroHref} onChange={(heroHref) => setHero({ heroHref })} hint="Such as /collections/raglan" /> : null}
      </div>
      <details open={hero.launchEnabled}><summary>Change this photo by itself at a set time</summary><div style={{ display: "grid", gap: 18 }}>
        <Switch label="Use a launch photo" on={hero.launchEnabled} onChange={(launchEnabled) => setHero({ launchEnabled })} />
        <Photo label="Launch photo" value={hero.launchDesktop} original="" onChange={(launchDesktop) => setHero({ launchDesktop })} />
        <div className="ad-grid">
          <label className="ad-field">Starts at (India time)<input type="datetime-local" value={toIndia(hero.launchAt)} onChange={(event) => setHero({ launchAt: fromIndia(event.target.value) })} /></label>
          <Text label="Big words for the launch" value={hero.launchTitle} onChange={(launchTitle) => setHero({ launchTitle })} />
          <Text label="Launch button opens" value={hero.launchHref} onChange={(launchHref) => setHero({ launchHref })} />
        </div>
      </div></details>
    </Card>

    <Card title="2. Three big photos" text="Each one opens its own list of shirts." {...section("shopLines")}>
      {content.shopLines.map((line, index) => <div key={line.id} style={{ display: "grid", gap: 14, paddingTop: index ? 18 : 0, borderTop: index ? "1px solid var(--line)" : undefined }}>
        <Photo label={line.name || "No name"} value={line.image} original={defaultShopLines[index].image} onChange={(image) => setLine(line.id, { image })} hint="Tall, 4:5, such as 1080 x 1350" />
        <Text label="Name" value={line.name} onChange={(name) => setLine(line.id, { name })} />
        <fieldset><legend>Collections inside</legend><div className="ad-row">{[...content.collectionsList.map(({ slug, name }) => ({ slug, name })), { slug: "store", name: "Store accessories" }].map(({ slug, name }) => <label key={slug} className="ad-tick">
          <input type="checkbox" checked={line.collections.includes(slug)} onChange={(event) => setLine(line.id, { collections: event.target.checked ? [...line.collections, slug] : line.collections.filter((item) => item !== slug) })} />{name}</label>)}</div></fieldset>
        {products ? <details><summary>Extra shirts inside ({line.products?.length ?? 0})</summary><ProductPicker title={`Extra shirts in ${line.name}`} products={products} chosen={line.products ?? []} onChange={(slugs) => setLine(line.id, { products: slugs })} /></details> : null}
      </div>)}
    </Card>

    <Card title="3. Best sellers" text="The first four are shown. Joined colours of one shirt count as one, and all of them show under it." {...section("newArrivals")}>{picker("Best sellers", best, "bestSellers")}</Card>
    <Card title="4. New shirts" text="A second row of shirts." {...section("newShirts")}>{picker("New shirts", content.newShirts, "newShirts")}</Card>
    <Card title="5. Wide photo" {...section("brandPhoto")}>
      <Photo wide label="Wide photo" value={content.brandImage} original={defaultHomeContent.brandImage} onChange={(brandImage) => set({ brandImage })} hint="2000 x 800. Phones show the middle, so keep the logo there." />
    </Card>
    <Card title="6. More shirts" text="The row under the wide photo." {...section("moreShirts")}>{picker("More shirts", content.moreShirts, "moreShirts")}</Card>
    <Card title="7. Big words with a photo inside" {...section("campaign")}>
      <Text label="Words" value={content.campaignTitle} onChange={(campaignTitle) => set({ campaignTitle })} hint="Two to four short words look best" />
      <Photo wide label="Photo inside the words" value={content.campaignImage} original={defaultHomeContent.campaignImage} onChange={(campaignImage) => set({ campaignImage })} />
    </Card>
    <Card title="8. Join our community" text="Instagram, WhatsApp and email come from the Contact and social page." {...section("community")}>
      <div className="ad-grid">
        <Text label="Title" value={content.communityTitle} onChange={(communityTitle) => set({ communityTitle })} />
        <Text label="Line under it" value={content.communityText} onChange={(communityText) => set({ communityText })} />
      </div>
      <Photo label="Photo" value={content.communityImage} original={defaultHomeContent.communityImage} onChange={(communityImage) => set({ communityImage })} hint="Tall, 3:4, such as 1080 x 1440" />
    </Card>
    <Card title="9. Moving photo row" text="The last part above the footer. Pressing a photo opens the shirt you choose under it." {...section("film")}>
      {products ? <FilmEditor photos={content.filmPhotos} products={products} onChange={(filmPhotos) => set({ filmPhotos })} /> : null}
    </Card>
    {bar}
  </>;
}
