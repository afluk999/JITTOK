"use client";

import { Plus, Trash2 } from "lucide-react";
import { Card, PageHead, Text, useSiteContent } from "@/components/admin/ui";
import { getShippingText, type HomeContent } from "@/lib/contentService";

export default function TextsEditor() {
  const { content, set, loading, bar } = useSiteContent();
  if (!content) return loading;

  const text = (key: { [K in keyof HomeContent]: HomeContent[K] extends string ? K : never }[keyof HomeContent]) => ({ value: content[key], onChange: (value: string) => set({ [key]: value }) });
  const replace = <T,>(list: T[], index: number, item: T) => list.map((old, place) => place === index ? item : old);

  return <>
    <PageHead title="Texts" text="The words on the website. If you empty a box that must have words, the first version comes back." />
    <Card title="Red bar at the top" text="Short messages that move across every page.">
      {content.announcements.map((line, index) => <div key={index} style={{ display: "flex", gap: 8 }}>
        <input className="ad-input" aria-label={`Message ${index + 1}`} value={line} onChange={(event) => set({ announcements: replace(content.announcements, index, event.target.value) })} />
        <button type="button" className="ad-icon" style={{ width: 44, height: 44, flex: "none" }} aria-label={`Remove message ${index + 1}`} disabled={content.announcements.length === 1} onClick={() => set({ announcements: content.announcements.filter((_, place) => place !== index) })}><Trash2 size={16} /></button>
      </div>)}
      <div><button type="button" className="ad-btn ad-btn--line ad-btn--small" onClick={() => set({ announcements: [...content.announcements, ""] })}><Plus size={16} />Add a message</button></div>
    </Card>
    <Card title="Delivery and exchange">
      <Text label="Delivery time" {...text("deliveryTime")} hint="Used in the cart, checkout, shipping page, About page and WhatsApp messages" />
      <Text label="Size exchange rule" rows={3} {...text("exchangeText")} hint="Used on the shipping page, About page and product pages" />
      <Text label="Cancelling an order" rows={3} {...text("cancelText")} hint="Until when can a customer cancel? Shown on the shipping and questions pages. Empty hides it." />
      <Text label="Refund rule" rows={3} {...text("refundText")} hint="When do you give money back, how, and in how many days? Shown on the shipping and questions pages. Empty hides it." />
    </Card>
    <Card title="Product pages" text="Used for every product that has no text of its own.">
      <Text label="Shipping and returns" rows={4} {...text("shippingText")} placeholder={getShippingText({ ...content, shippingText: "" })} hint="Leave empty and the website writes it from your payment and delivery settings" />
      <Text label="Material and care" rows={3} {...text("careText")} />
      <Text label="Size advice" rows={2} {...text("sizeText")} />
    </Card>
    <Card title="Bottom of every page"><Text label="Line under JITTOK" rows={2} {...text("brandStatement")} /></Card>
    <Card title="About page">
      <Text label="Title" {...text("aboutTitle")} />
      <Text label="First lines" rows={3} {...text("aboutText")} />
      {content.aboutPoints.map((point, index) => <div key={index} style={{ display: "grid", gap: 12, paddingTop: 18, borderTop: "1px solid var(--line)" }}>
        <Text label={`Point ${index + 1}`} value={point.title} onChange={(title) => set({ aboutPoints: replace(content.aboutPoints, index, { ...point, title }) })} />
        <Text label={`Words for point ${index + 1}`} rows={2} value={point.text} onChange={(words) => set({ aboutPoints: replace(content.aboutPoints, index, { ...point, text: words }) })} />
        <div><button type="button" className="ad-btn ad-btn--line ad-btn--small" onClick={() => set({ aboutPoints: content.aboutPoints.filter((_, place) => place !== index) })}>Remove this point</button></div>
      </div>)}
      <div><button type="button" className="ad-btn ad-btn--line ad-btn--small" onClick={() => set({ aboutPoints: [...content.aboutPoints, { title: "", text: "" }] })}><Plus size={16} />Add a point</button></div>
    </Card>
    <Card title="Google" text="What people see in Google and when your link is shared.">
      <Text label="Title" {...text("seoTitle")} hint={`${content.seoTitle.length} letters. Google shows about 60.`} />
      <Text label="Description" rows={3} {...text("seoDescription")} hint={`${content.seoDescription.length} letters. Google shows about 155.`} />
    </Card>
    {bar}
  </>;
}
