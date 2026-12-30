"use client";

import { useShopInfo } from "@/context/ShopInfoContext";
import { formatPhone } from "@/lib/format";

// Shows only what the owner has filled in under Admin > Contact, and nothing at all before that.
export default function BusinessDetails() {
  const { businessName, businessAddress, gstNumber, complaintsName, supportEmail, phoneNumber, whatsappNumber } = useShopInfo();
  const phone = phoneNumber || whatsappNumber;
  return <>
    {businessName || businessAddress || gstNumber ? <>
      <h2>Who runs this shop</h2>
      <p style={{ whiteSpace: "pre-line" }}>{[businessName, businessAddress, gstNumber && `GST number: ${gstNumber}`].filter(Boolean).join("\n")}</p>
    </> : null}
    {complaintsName ? <>
      <h2>Complaints</h2>
      <p>Write to {complaintsName}, our grievance officer, at <a href={`mailto:${supportEmail}`}>{supportEmail}</a> or call <a href={`tel:+${phone}`}>{formatPhone(phone)}</a>. Please include your order ID.</p>
    </> : null}
  </>;
}
