"use client";

import { useEffect, useState } from "react";
import { defaultCheckoutSettings, getQuote, normaliseCheckoutSettings, type CheckoutSettings } from "@/lib/checkout";
import { defaultGallery, defaultShopLines, defaultSocialImages, getHomeContent, updateHomeContent, type CollectionDefinition, type GalleryItem, type ShopLine, type SocialImages } from "@/lib/contentService";
import { formatPrice } from "@/lib/format";
import { safeInternalHref, validImageSource } from "@/lib/homePresentation";
import { DEFAULT_ANNOUNCEMENTS } from "@/lib/site";

const moneyFields: Array<{ key: "codShipping" | "prepaidShipping" | "prepaidDiscountPercent" | "freeShippingOver" | "shippingValue"; label: string }> = [
  { key: "codShipping", label: "Cash on delivery: shipping added (₹)" },
  { key: "prepaidShipping", label: "Prepaid: shipping added (₹)" },
  { key: "prepaidDiscountPercent", label: "Prepaid: extra discount (%)" },
  { key: "shippingValue", label: "Prepaid: shipping saving shown (₹, 0 = hide)" },
  { key: "freeShippingOver", label: "Free shipping for everyone from (₹, 0 = off)" },
];

// Payment choices, the red bar, the three categories and the six homepage photos.
export default function AdminShopSettings() {
  const [checkout, setCheckout] = useState<CheckoutSettings>(defaultCheckoutSettings);
  const [lines, setLines] = useState<ShopLine[]>(defaultShopLines);
  const [gallery, setGallery] = useState<GalleryItem[]>(defaultGallery);
  const [announcements, setAnnouncements] = useState(DEFAULT_ANNOUNCEMENTS.join("\n"));
  const [campaignImage, setCampaignImage] = useState("");
  const [campaignTitle, setCampaignTitle] = useState("");
  const [facebookUrl, setFacebookUrl] = useState("");
  const [socialImages, setSocialImages] = useState<SocialImages>(defaultSocialImages);
  const [collections, setCollections] = useState<CollectionDefinition[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    void getHomeContent().then((content) => {
      if (!active) return;
      setCheckout(content.checkout); setLines(content.shopLines); setAnnouncements(content.announcements.join("\n"));
      setGallery(Array.from({ length: 6 }, (_, index) => content.galleryItems[index] ?? { image: "", link: "" }));
      setCollections(content.collectionsList); setCampaignImage(content.campaignImage); setCampaignTitle(content.campaignTitle);
      setFacebookUrl(content.facebookUrl); setSocialImages(content.socialImages); setLoaded(true);
    }).catch(() => { if (active) setMessage("These settings could not be loaded. Reload to try again."); });
    return () => { active = false; };
  }, []);

  const patchLine = (id: string, patch: Partial<ShopLine>) => setLines((current) => current.map((line) => line.id === id ? { ...line, ...patch } : line));
  const patchPhoto = (index: number, patch: Partial<GalleryItem>) => setGallery((current) => current.map((item, place) => place === index ? { ...item, ...patch } : item));

  async function upload(file: File | undefined, apply: (url: string) => void) {
    if (!file) return;
    setBusy(true); setMessage("");
    try {
      const body = new FormData(); body.append("file", file);
      const response = await fetch("/api/cloudinary-upload", { method: "POST", body });
      const result = await response.json();
      if (!response.ok || !result.secure_url) throw new Error(result.error || "Upload failed.");
      apply(result.secure_url);
      setMessage("Photo uploaded. Save to publish it.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Upload failed."); }
    finally { setBusy(false); }
  }

  async function save() {
    setMessage("");
    if (!checkout.codEnabled && !checkout.prepaidEnabled) { setMessage("Keep at least one way to pay switched on."); return; }
    if ([{ image: campaignImage }, ...Object.values(socialImages).map((image) => ({ image })), ...lines, ...gallery].some((item) => item.image && !validImageSource(item.image))) { setMessage("Use an uploaded photo or a path that starts with /."); return; }
    if (gallery.some((item) => item.link && safeInternalHref(item.link, "") !== item.link)) { setMessage("Photo links must start with /, for example /collections/ringer."); return; }
    if (facebookUrl.trim() && !facebookUrl.trim().startsWith("https://")) { setMessage("The Facebook link must start with https://."); return; }
    setBusy(true);
    try {
      await updateHomeContent({
        checkout: normaliseCheckoutSettings(checkout), shopLines: lines, galleryItems: gallery, campaignImage, campaignTitle: campaignTitle.trim(), facebookUrl: facebookUrl.trim(), socialImages,
        announcements: announcements.split("\n").map((line) => line.trim()).filter(Boolean),
      });
      setMessage("Saved. Open the website to see it.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not save."); }
    finally { setBusy(false); }
  }

  return <section className="admin-tool-panel">
    <h2>Payment, categories and photos</h2>
    <fieldset disabled={!loaded || busy}>
      <label className="admin-check"><input type="checkbox" checked={checkout.prepaidEnabled} onChange={(event) => setCheckout({ ...checkout, prepaidEnabled: event.target.checked })} /> Offer prepaid</label>
      <label className="admin-check"><input type="checkbox" checked={checkout.codEnabled} onChange={(event) => setCheckout({ ...checkout, codEnabled: event.target.checked })} /> Offer cash on delivery</label>
      <div className="admin-field-grid">{moneyFields.map(({ key, label }) => <label key={key} className="admin-field">{label}
        <input type="number" min={0} value={checkout[key]} onChange={(event) => setCheckout({ ...checkout, [key]: Number(event.target.value) })} /></label>)}</div>
      <p>Example: a ₹1,199 tee costs {formatPrice(getQuote(1199, "prepaid", checkout).total)} prepaid and {formatPrice(getQuote(1199, "cod", checkout).total)} cash on delivery.</p>
      <label className="admin-field">Red bar at the top (one message per line)<textarea rows={4} value={announcements} onChange={(event) => setAnnouncements(event.target.value)} /></label>

      <h2 style={{ marginTop: 28 }}>Three homepage categories</h2>
      <div className="admin-field-grid">{lines.map((line) => <div key={line.id} className="admin-field" role="group" aria-label={line.name}>
        <label className="admin-field">Name<input value={line.name} onChange={(event) => patchLine(line.id, { name: event.target.value })} /></label>
        <label className="admin-field">Short line<input value={line.tagline} onChange={(event) => patchLine(line.id, { tagline: event.target.value })} /></label>
        <label className="admin-field">Photo (blank uses a product photo)<input value={line.image} onChange={(event) => patchLine(line.id, { image: event.target.value })} />
          <input type="file" accept="image/*" aria-label={`Upload photo for ${line.name}`} onChange={(event) => void upload(event.target.files?.[0], (url) => patchLine(line.id, { image: url }))} /></label>
        <span>Shows products from</span>
        {[...collections.map((item) => ({ slug: item.slug, name: item.name })), { slug: "store", name: "Store (accessories)" }].map((item) => <label key={item.slug} className="admin-check" style={{ margin: 0 }}>
          <input type="checkbox" checked={line.collections.includes(item.slug)} onChange={(event) => patchLine(line.id, { collections: event.target.checked ? [...line.collections, item.slug] : line.collections.filter((slug) => slug !== item.slug) })} /> {item.name}</label>)}
      </div>)}</div>

      <h2 style={{ marginTop: 28 }}>Campaign photo</h2>
      <label className="admin-field">Words on the photo<input value={campaignTitle} onChange={(event) => setCampaignTitle(event.target.value)} /></label>
      <label className="admin-field">Wide photo<input value={campaignImage} onChange={(event) => setCampaignImage(event.target.value)} />
        <input type="file" accept="image/*" aria-label="Upload campaign photo" onChange={(event) => void upload(event.target.files?.[0], setCampaignImage)} /></label>

      <h2 style={{ marginTop: 28 }}>Social cards</h2>
      <p>The Instagram link and WhatsApp number are under Site settings below.</p>
      <label className="admin-field">Facebook page link<input placeholder="https://www.facebook.com/..." value={facebookUrl} onChange={(event) => setFacebookUrl(event.target.value)} /></label>
      <div className="admin-field-grid">{(["instagram", "facebook", "whatsapp"] as const).map((key) => <label key={key} className="admin-field">Photo for {{ instagram: "Instagram", facebook: "Facebook", whatsapp: "WhatsApp" }[key]}
        <input value={socialImages[key]} onChange={(event) => setSocialImages({ ...socialImages, [key]: event.target.value })} />
        <input type="file" accept="image/*" aria-label={`Upload photo for ${key}`} onChange={(event) => void upload(event.target.files?.[0], (url) => setSocialImages((current) => ({ ...current, [key]: url })))} /></label>)}</div>

      <h2 style={{ marginTop: 28 }}>Six homepage photos</h2>
      <p>Tall photos work best. Link each one to its product, for example /product/camo-raglan-long-sleeve.</p>
      <div className="admin-field-grid">{gallery.map((item, index) => <div key={index} className="admin-field">
        {/* eslint-disable-next-line @next/next/no-img-element -- small admin preview of any address */}
        {item.image && validImageSource(item.image) ? <img src={item.image} alt={`Homepage photo ${index + 1}`} style={{ width: 90, height: 150, objectFit: "cover" }} /> : null}
        <label className="admin-field">Photo {index + 1}<input value={item.image} onChange={(event) => patchPhoto(index, { image: event.target.value })} />
          <input type="file" accept="image/*" aria-label={`Upload photo ${index + 1}`} onChange={(event) => void upload(event.target.files?.[0], (url) => patchPhoto(index, { image: url }))} /></label>
        <label className="admin-field">Opens<input placeholder="/collections" value={item.link} onChange={(event) => patchPhoto(index, { link: event.target.value })} /></label>
      </div>)}</div>
      <div className="admin-toolbar"><button type="button" onClick={() => void save()}>{busy ? "Saving…" : "Save"}</button></div>
    </fieldset>
    <p role="status">{message}</p>
  </section>;
}
