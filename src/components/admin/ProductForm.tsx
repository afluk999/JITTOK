"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, Crop } from "lucide-react";
import CropPhoto from "@/components/admin/CropPhoto";
import { ProductThumb, productLabel } from "@/components/admin/ProductPicker";
import { Amount, Card, errorText, MoveButtons, moved, preview, SaveBar, Text, UploadButton, useUnsaved, type Notice } from "@/components/admin/ui";
import type { HomeContent } from "@/lib/contentService";
import { getColourName, getStyle } from "@/lib/colours";
import { createProduct, deleteProduct, duplicateProduct, freeSlug, getProductSizes, saveProducts, type AdminProduct, type ProductBadge, type ProductPatch, type ProductStatus } from "@/lib/productService";
import { isDropSlug } from "@/data/drop";

const ALL_SIZES = ["XS", "S", "M", "L", "XL", "XXL", "Free Size"];
const statuses: Array<{ value: ProductStatus; label: string }> = [
  { value: "published", label: "On the website" }, { value: "sold-out", label: "Sold out" }, { value: "draft", label: "Hidden" },
];
const badges: Array<{ value: ProductBadge; label: string }> = [
  { value: "none", label: "No label" }, { value: "new", label: "New" }, { value: "limited", label: "Limited" }, { value: "bestseller", label: "Best seller" },
];

function start(product: AdminProduct | null) {
  return {
    name: product?.name ?? "", variant: product?.variant ?? "", description: product?.description ?? "",
    price: product ? product.sellingPrice ?? product.price : undefined as number | undefined,
    // Without a higher old price there is nothing to cross out.
    oldPrice: product?.originalPrice && product.originalPrice > (product.sellingPrice ?? product.price) ? product.originalPrice : undefined as number | undefined,
    images: product?.images ?? [], sizes: product ? getProductSizes(product) : ["S", "M", "L", "XL"],
    perSize: Boolean(product?.sizeStock), stock: product?.stock as number | undefined, sizeStock: product?.sizeStock ?? {} as Record<string, number>,
    status: (product?.status === "archived" ? "draft" : product?.status ?? "published") as ProductStatus, badge: product?.badge === "sold-out" ? "none" : product?.badge ?? "none" as ProductBadge,
    category: product?.category ?? "T-Shirts", collection: product?.collection ?? "", storeCategory: product?.storeCategory ?? "",
    colourOf: product && getStyle(product) !== product.slug ? getStyle(product) : "",
    productDetails: product?.productDetails ?? "", materialCare: product?.materialCare ?? "", sizeGuideText: product?.sizeGuideText ?? "", shippingReturns: product?.shippingReturns ?? "",
  };
}
type Form = ReturnType<typeof start>;

function findProblem(form: Form) {
  if (!form.name.trim()) return "Give the product a name.";
  if (!form.price) return "Add the price.";
  if (form.oldPrice !== undefined && form.oldPrice <= form.price) return "The old price must be higher than the price. Leave it empty if there is no offer.";
  if (form.images.length === 0) return "Add at least one photo.";
  if (form.sizes.length === 0) return "Choose at least one size.";
  if (!form.perSize && form.stock === undefined && form.status === "published") return "Add how many you have in stock.";
  return "";
}

// One form for a new product and for changing one.
export default function ProductForm({ product, products, content }: { product: AdminProduct | null; products: AdminProduct[]; content: HomeContent }) {
  const router = useRouter();
  const [form, setForm] = useState(() => start(product));
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [cropping, setCropping] = useState<number | null>(null);
  useUnsaved(dirty);

  const set = (patch: Partial<Form>) => { setForm((current) => ({ ...current, ...patch })); setDirty(true); setNotice(null); };
  const text = (key: "name" | "variant" | "description" | "productDetails" | "materialCare" | "sizeGuideText" | "shippingReturns") => ({ value: form[key], onChange: (value: string) => set({ [key]: value }) });
  const sizeChoices = [...ALL_SIZES, ...form.sizes.filter((size) => !ALL_SIZES.includes(size))];
  // Only shirts that are a first colour themselves, so colours never point at each other in a circle.
  const styles = products.filter((item) => item.slug !== product?.slug && !item.retired && getStyle(item) === item.slug);
  const hasColours = product ? products.some((item) => item.slug !== product.slug && getStyle(item) === product.slug) : false;

  async function save() {
    const problem = findProblem(form);
    if (problem) { setNotice({ text: problem, tone: "red" }); return; }
    setSaving(true);
    try {
      const sizeStock = form.perSize ? Object.fromEntries(form.sizes.map((size) => [size, form.sizeStock[size] ?? 0])) : undefined;
      const old = new Map((product?.imageSettings ?? []).map((setting) => [setting.url, setting]));
      const patch: ProductPatch = {
        name: form.name.trim(), variant: form.variant.trim(), description: form.description.trim(),
        sellingPrice: form.price, originalPrice: form.oldPrice ?? form.price,
        images: form.images,
        imageSettings: form.images.map((url, order) => ({
          ...(old.get(url) ?? { fit: "cover" as const, ratio: "original" as const, positionX: 50, positionY: 50 }),
          url, order, role: order === 0 ? "front" as const : order === 1 ? "back" as const : "gallery" as const,
        })),
        sizes: form.sizes, sizeStock, stock: sizeStock ? Object.values(sizeStock).reduce((sum, count) => sum + count, 0) : form.stock ?? 0,
        status: form.status, badge: form.badge, category: form.category,
        collection: form.collection || undefined, storeCategory: form.storeCategory || undefined,
        // "" also takes a shirt out of a pair that came with the website.
        colourOf: form.colourOf,
        productDetails: form.productDetails.trim() || undefined, materialCare: form.materialCare.trim() || undefined,
        sizeGuideText: form.sizeGuideText.trim() || undefined, shippingReturns: form.shippingReturns.trim() || undefined,
      };
      if (hasColours) delete patch.colourOf;
      if (product) await saveProducts([{ product, patch }]);
      else await createProduct({ ...patch, slug: freeSlug(`${form.name}-${form.variant}`, products) } as Parameters<typeof createProduct>[0]);
      setDirty(false);
      router.push(`/admin/products?saved=${encodeURIComponent(form.name.trim())}`);
    } catch (error) { setNotice({ text: errorText(error), tone: "red" }); setSaving(false); }
  }

  async function run(action: () => Promise<unknown>, done: string) {
    setSaving(true);
    try { await action(); setDirty(false); router.push(`/admin/products?saved=${encodeURIComponent(done)}`); }
    catch (error) { setNotice({ text: errorText(error), tone: "red" }); setSaving(false); }
  }

  return <>
    <Link href="/admin/products" className="ad-back"><ArrowLeft size={16} />Products</Link>
    <header className="ad-head"><h1>{product ? productLabel(product) : "Add a product"}</h1>
      {product && !product.retired && product.status !== "draft" ? <a className="ad-btn ad-btn--line" href={`/product/${product.slug}`} target="_blank" rel="noopener">See it on the website</a> : null}</header>
    {product?.retired ? <p className="ad-note" data-tone="amber">This is an old tee. It is not on the website. To sell it again, press &ldquo;Make a copy&rdquo; at the bottom and publish the copy.</p> : null}

    <form onSubmit={(event) => { event.preventDefault(); void save(); }}>
      <Card title="Photos" text="The first photo is the front and the second is the back. Shoppers see them in this order.">
        {form.images.length > 0 ? <ol className="ad-shots">{form.images.map((url, index) => <li key={url}>
          {/* eslint-disable-next-line @next/next/no-img-element -- a small preview for the owner */}
          <img src={preview(url)} alt={`Photo ${index + 1}`} />
          <p>{index === 0 ? "Front" : index === 1 ? "Back" : `Photo ${index + 1}`}</p>
          <div>
            <MoveButtons index={index} count={form.images.length} name={`photo ${index + 1}`} onMove={(to) => set({ images: moved(form.images, index, to) })} onRemove={() => set({ images: form.images.filter((item) => item !== url) })} />
            <button type="button" className="ad-icon" aria-label={`Crop photo ${index + 1}`} onClick={() => setCropping(index)}><Crop size={15} /></button>
          </div>
        </li>)}</ol> : null}
        <div><UploadButton label="Add photos" multiple small={false} onPhotos={(urls) => { setForm((current) => ({ ...current, images: [...current.images, ...urls] })); setDirty(true); }} onError={(message) => setNotice(message ? { text: message, tone: "red" } : null)} /></div>
      </Card>

      <Card title="Name and price">
        <div className="ad-grid">
          <Text label="Name" {...text("name")} placeholder="Camo Raglan" />
          <Text label="Colour" {...text("variant")} placeholder="Black / Red" hint="Shirt colour first, then the print" />
          <Amount label="Price (₹)" value={form.price} onChange={(price) => set({ price })} />
          <Amount label="Old price (₹)" value={form.oldPrice} onChange={(oldPrice) => set({ oldPrice })} hint="Shown crossed out. Leave empty for none." />
        </div>
        <Text label="Description" rows={3} {...text("description")} />
      </Card>

      <Card title="Sizes and stock">
        <fieldset><legend>Sizes you sell</legend><div className="ad-row">{sizeChoices.map((size) => <label key={size} className="ad-tick">
          <input type="checkbox" checked={form.sizes.includes(size)} onChange={(event) => set({ sizes: sizeChoices.filter((item) => item === size ? event.target.checked : form.sizes.includes(item)) })} />{size}</label>)}</div></fieldset>
        <fieldset><legend>Count the stock</legend><div className="ad-row">
          <label className="ad-tick"><input type="radio" name="stock" checked={!form.perSize} onChange={() => set({ perSize: false })} />One number for all sizes</label>
          <label className="ad-tick"><input type="radio" name="stock" checked={form.perSize} onChange={() => set({ perSize: true })} />A number for each size</label>
        </div></fieldset>
        <div className="ad-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(110px, 160px))" }}>
          {form.perSize ? form.sizes.map((size) => <Amount key={size} label={`${size} in stock`} value={form.sizeStock[size]} onChange={(count) => set({ sizeStock: { ...form.sizeStock, [size]: count ?? 0 } })} />)
            : <Amount label="In stock" value={form.stock} onChange={(stock) => set({ stock })} />}
        </div>
        <p className="ad-muted">The website does not lower these numbers after an order. Change them here when you sell a piece.</p>
      </Card>

      <Card title="Where it shows">
        <fieldset><legend>Status</legend><div className="ad-row">{statuses.map(({ value, label }) => <label key={value} className="ad-tick">
          <input type="radio" name="status" checked={form.status === value} onChange={() => set({ status: value })} />{label}</label>)}</div></fieldset>
        <div className="ad-grid">
          <label className="ad-field">Collection<select value={form.collection} onChange={(event) => set({ collection: event.target.value })}>
            <option value="">None</option>{content.collectionsList.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}</select></label>
          <label className="ad-field">Type<select value={form.category} onChange={(event) => set({ category: event.target.value })}>
            {[...new Set([...content.categoriesList.map((item) => item.name), form.category])].map((name) => <option key={name}>{name}</option>)}</select></label>
          <label className="ad-field">Store page<select value={form.storeCategory} onChange={(event) => set({ storeCategory: event.target.value })}>
            <option value="">Not an accessory</option>{content.storeCategoriesList.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}</select>
            <small>For caps, chains, shades and so on</small></label>
          <label className="ad-field">Label on the photo<select value={form.badge} onChange={(event) => set({ badge: event.target.value as ProductBadge })}>
            {badges.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}</select></label>
        </div>
        {hasColours ? <p className="ad-muted">Other colours are joined to this shirt. To split them, open the other colour and choose &ldquo;On its own&rdquo;.</p>
          : <details open={Boolean(form.colourOf)}><summary>Another colour of a shirt you already have</summary>
            <p className="ad-muted" style={{ marginBottom: 12 }}>Choose that shirt, and the two show as one product with a colour choice.</p>
            <div className="ad-picks" style={{ maxHeight: 420, overflowY: "auto" }}>
              <label className="ad-pick"><input type="radio" name="colour" checked={!form.colourOf} onChange={() => set({ colourOf: "" })} /><span style={{ paddingTop: 42 }}>On its own</span></label>
              {styles.map((item) => <label key={item.slug} className="ad-pick"><input type="radio" name="colour" checked={form.colourOf === item.slug} onChange={() => set({ colourOf: item.slug })} />
                <ProductThumb product={item} /><span>{item.name}, {getColourName(item)}</span></label>)}
            </div></details>}
      </Card>

      <Card title="More texts" text="Leave these empty to use the texts from the Texts page.">
        <details open={Boolean(form.productDetails)}><summary>Details, care and size advice for this product</summary><div style={{ display: "grid", gap: 18 }}>
          <Text label="Details" rows={4} {...text("productDetails")} hint="One point on each line, such as the fabric and the weight" />
          <Text label="Material and care" rows={3} {...text("materialCare")} />
          <Text label="Size advice" rows={2} {...text("sizeGuideText")} hint="Shown when the collection has no size chart" />
          <Text label="Shipping and returns" rows={3} {...text("shippingReturns")} />
        </div></details>
      </Card>

      {product ? <div className="ad-row">
        <button type="button" className="ad-btn ad-btn--line" disabled={saving} onClick={() => void run(() => duplicateProduct(product, products), `${product.name} (copy)`)}>Make a copy</button>
        {isDropSlug(product.slug) ? null : <button type="button" className="ad-btn ad-btn--red" disabled={saving}
          onClick={() => { if (window.confirm(`Delete ${productLabel(product)} for ever? This cannot be undone.`)) void run(() => deleteProduct(product), ""); }}>Delete for ever</button>}
      </div> : null}
    </form>

    <SaveBar dirty={dirty || !product} saving={saving} notice={notice} onSave={() => void save()} label={form.status === "draft" ? "Save, keep hidden" : product ? "Save and publish" : "Add to the website"}
      onUndo={product ? () => { setForm(start(product)); setDirty(false); setNotice(null); } : undefined} />
    {cropping !== null ? <CropPhoto url={form.images[cropping]} onClose={() => setCropping(null)}
      onDone={(url) => { set({ images: form.images.map((item, index) => index === cropping ? url : item) }); setCropping(null); }} /> : null}
  </>;
}
