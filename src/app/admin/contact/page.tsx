"use client";

import { FaEnvelope, FaFacebook, FaInstagram, FaPhone, FaWhatsapp } from "react-icons/fa";
import { Card, PageHead, Text, useSiteContent } from "@/components/admin/ui";
import { cleanGstNumber, cleanPhoneNumber, getInstagramName, isEmail, type HomeContent } from "@/lib/contentService";
import { formatPhone } from "@/lib/format";

const validPhone = (value: string) => /^\d{11,15}$/.test(cleanPhoneNumber(value));

function check(content: HomeContent) {
  if (!isEmail(content.supportEmail.trim())) return "Check the email address.";
  if (!validPhone(content.whatsappNumber)) return "Check the WhatsApp number. It needs 10 digits, or the country code for another country.";
  if (content.phoneNumber.trim() && !validPhone(content.phoneNumber)) return "Check the phone number for calls.";
  if (!getInstagramName(content.instagramUrl)) return "Check the Instagram name. Use only the name, such as jittok.in.";
  if (content.facebookUrl.trim() && !/^https:\/\/([a-z0-9-]+\.)*(facebook\.com|fb\.com|fb\.me)\//i.test(content.facebookUrl.trim())) return "Copy the full Facebook link. It starts with https://www.facebook.com/";
  if (content.gstNumber.trim() && !cleanGstNumber(content.gstNumber)) return "Check the GST number. It has 15 letters and digits.";
  return "";
}

export default function ContactEditor() {
  const { content, set, loading, bar } = useSiteContent(check);
  if (!content) return loading;

  const instagram = getInstagramName(content.instagramUrl);
  const phone = cleanPhoneNumber(content.phoneNumber) || cleanPhoneNumber(content.whatsappNumber);
  const whatsapp = cleanPhoneNumber(content.whatsappNumber);
  const tests = [
    { label: "Test WhatsApp", href: `https://wa.me/${whatsapp}`, icon: FaWhatsapp, ready: validPhone(whatsapp) },
    { label: "Test call", href: `tel:+${phone}`, icon: FaPhone, ready: validPhone(phone) },
    { label: "Test email", href: `mailto:${content.supportEmail.trim()}`, icon: FaEnvelope, ready: isEmail(content.supportEmail.trim()) },
    { label: "Test Instagram", href: `https://www.instagram.com/${instagram}/`, icon: FaInstagram, ready: Boolean(instagram) },
    { label: "Test Facebook", href: content.facebookUrl.trim(), icon: FaFacebook, ready: content.facebookUrl.trim().startsWith("https://") },
  ].filter(({ ready }) => ready);

  return <>
    <PageHead title="Contact and social" text="Change a detail once here and it changes everywhere on the website: footer, contact page, product pages, orders and Google." />
    <Card title="Phone and email">
      <div className="ad-grid">
        <Text label="WhatsApp number" type="tel" value={content.whatsappNumber} onChange={(whatsappNumber) => set({ whatsappNumber })} hint={validPhone(whatsapp) ? `Orders and questions go to ${formatPhone(whatsapp)}` : "Type the 10-digit number"} />
        <Text label="Phone number for calls" type="tel" value={content.phoneNumber} onChange={(phoneNumber) => set({ phoneNumber })} hint="Leave empty to use the WhatsApp number" />
        <Text label="Email for customers" type="email" value={content.supportEmail} onChange={(supportEmail) => set({ supportEmail })} hint="Your sign-in email for this admin stays the same" />
        <Text label="Place" value={content.location} onChange={(location) => set({ location })} hint="Shown on the contact page" />
      </div>
    </Card>
    <Card title="Business details" text="Shown on the Contact and Terms pages. Anything you leave empty stays off the website.">
      <div className="ad-grid">
        <Text label="Legal business name" value={content.businessName} onChange={(businessName) => set({ businessName })} hint="Your registered name, or your own name if the shop is not registered" />
        <Text label="GST number" value={content.gstNumber} onChange={(gstNumber) => set({ gstNumber })} hint="Leave empty if you do not have one" />
        <Text label="Person for complaints" value={content.complaintsName} onChange={(complaintsName) => set({ complaintsName })} hint="Customers reach this person on the email and phone above" />
      </div>
      <Text label="Business address" rows={3} value={content.businessAddress} onChange={(businessAddress) => set({ businessAddress })} hint="Full address with pincode. Everyone can see it." />
    </Card>
    <Card title="Social media">
      <div className="ad-grid">
        <Text label="Instagram" value={content.instagramUrl === `https://www.instagram.com/${instagram}/` ? instagram : content.instagramUrl} onChange={(instagramUrl) => set({ instagramUrl })} hint={instagram ? `Shown as @${instagram}` : "Type your name or paste the link"} />
        <Text label="Facebook link" type="url" value={content.facebookUrl} onChange={(facebookUrl) => set({ facebookUrl })} placeholder="https://www.facebook.com/" hint="Leave empty to hide Facebook" />
      </div>
    </Card>
    <Card title="Check your links" text="Press each one before you save. It should open your own account.">
      <div className="ad-row">{tests.map(({ label, href, icon: Icon }) => <a key={label} className="ad-btn ad-btn--line" href={href} target="_blank" rel="noopener noreferrer"><Icon size={16} aria-hidden="true" />{label}</a>)}</div>
    </Card>
    {bar}
  </>;
}
