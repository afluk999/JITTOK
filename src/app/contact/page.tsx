"use client";

import { useEffect, useState } from "react";
import BusinessDetails from "@/components/BusinessDetails";
import Footer from "@/components/Footer";
import { formatPhone } from "@/lib/format";
import { Mail, Phone, MapPin, Send } from "lucide-react";
import { FaFacebook, FaInstagram, FaWhatsapp } from "react-icons/fa";
import { useShopInfo } from "@/context/ShopInfoContext";
import type { CSSProperties, ReactNode } from "react";

export default function ContactPage() {
  const [isPhone, setIsPhone] = useState(false);

  const { whatsappNumber, phoneNumber, supportEmail, location, facebookUrl, instagramUrl, instagramUsername } = useShopInfo();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    function checkPhone() {
      setIsPhone(window.innerWidth <= 768);
    }

    checkPhone();
    window.addEventListener("resize", checkPhone);

    return () => window.removeEventListener("resize", checkPhone);
  }, []);

  const phoneToCall = phoneNumber || whatsappNumber;

  function handleSendMessage() {
    const whatsappMessage = `Hi JITTOK, I want to contact you.

Name: ${firstName} ${lastName}
Email: ${email}
Phone: ${phone}

Message:
${message || "I want to know more about your products."}`;

    const url = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
      whatsappMessage
    )}`;

    window.open(url, "_blank", "noopener,noreferrer");
  }

  return (
    <>

      <main
        style={{
          minHeight: "100vh",
          background: "#f6f2eb",
          padding: isPhone ? "calc(96 * var(--u)) calc(16 * var(--u)) calc(64 * var(--u))" : "calc(150 * var(--u)) calc(54 * var(--u)) calc(90 * var(--u))",
          fontFamily: '"Outfit", sans-serif',
          color: "#111",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            maxWidth: "calc(1240 * var(--u))",
            margin: "0 auto",
          }}
        >
          <section
            style={{
              marginBottom: isPhone ? "calc(34 * var(--u))" : "calc(54 * var(--u))",
              display: "grid",
              gridTemplateColumns: isPhone ? "1fr" : "1fr auto",
              gap: isPhone ? "calc(18 * var(--u))" : "calc(40 * var(--u))",
              alignItems: "end",
            }}
          >
            <div>
              <p
                style={{
                  margin: "0 0 calc(12 * var(--u))",
                  color: "#77736c",
                  fontSize: "11px",
                  fontWeight: 900,
                  letterSpacing: "1.2px",
                  textTransform: "uppercase",
                }}
              >
                Contact JITTOK
              </p>

              <h1
                style={{
                  margin: 0,
                  fontFamily: '"Bebas Neue", Impact, "Arial Narrow", sans-serif',
                  fontSize: isPhone ? "calc(70 * var(--u))" : "clamp(calc(78 * var(--u)), 8vw, calc(128 * var(--u)))",
                  lineHeight: 0.84,
                  fontWeight: 400,
                  textTransform: "uppercase",
                }}
              >
                Get in Touch
              </h1>
            </div>

            <p
              style={{
                margin: isPhone ? "0" : "0 0 calc(10 * var(--u))",
                maxWidth: isPhone ? "100%" : "calc(360 * var(--u))",
                color: "#4d4943",
                fontSize: isPhone ? "13px" : "max(13px, 14 * var(--u))",
                lineHeight: 1.65,
              }}
            >
              Have a question about products, size, orders, or drops? Reach out
              and we’ll help you.
            </p>
          </section>

          <section
            style={{
              display: "grid",
              gridTemplateColumns: isPhone ? "1fr" : "0.9fr 1.1fr",
              gap: isPhone ? "calc(22 * var(--u))" : "calc(34 * var(--u))",
              alignItems: "start",
            }}
          >
            <div
              style={{
                background: "#111",
                color: "#f6f2eb",
                padding: isPhone ? "calc(30 * var(--u)) calc(24 * var(--u))" : "calc(42 * var(--u))",
                minHeight: isPhone ? "auto" : "calc(520 * var(--u))",
              }}
            >
              <h2
                style={{
                  margin: "0 0 calc(30 * var(--u))",
                  fontFamily: '"Bebas Neue", Impact, "Arial Narrow", sans-serif',
                  fontSize: isPhone ? "calc(48 * var(--u))" : "calc(58 * var(--u))",
                  lineHeight: 0.9,
                  fontWeight: 400,
                  textTransform: "uppercase",
                }}
              >
                Contact Details
              </h2>

              <ContactItem icon={<Phone size={18} />} title="Phone">
                <a href={`tel:+${phoneToCall}`} style={{ color: "inherit" }}>{formatPhone(phoneToCall)}</a>
              </ContactItem>

              <ContactItem icon={<Mail size={18} />} title="Email">
                <a href={`mailto:${supportEmail}`} style={{ color: "inherit" }}>{supportEmail}</a>
              </ContactItem>

              <ContactItem icon={<MapPin size={18} />} title="Location">
                {location}
              </ContactItem>

              <div
                style={{
                  marginTop: "calc(42 * var(--u))",
                  paddingTop: "calc(28 * var(--u))",
                  borderTop: "1px solid rgba(246,242,235,0.16)",
                }}
              >
                <p
                  style={{
                    margin: "0 0 calc(16 * var(--u))",
                    fontSize: "12px",
                    fontWeight: 800,
                    letterSpacing: "1.2px",
                    textTransform: "uppercase",
                  }}
                >
                  Social
                </p>

                <div style={{ display: "flex", gap: "calc(14 * var(--u))" }}>
                  <a
                    href={instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={socialStyle}
                    aria-label={instagramUsername}
                  >
                    <FaInstagram size={18} />
                  </a>

                  <a
                    href={`https://wa.me/${whatsappNumber}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={socialStyle}
                    aria-label="WhatsApp"
                  >
                    <FaWhatsapp size={18} />
                  </a>

                  {facebookUrl ? <a href={facebookUrl} target="_blank" rel="noopener noreferrer" style={socialStyle} aria-label="Facebook"><FaFacebook size={18} /></a> : null}
                </div>
              </div>
            </div>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                handleSendMessage();
              }}
              style={{
                background: "#f2eee7",
                border: "1px solid #e5ded4",
                padding: isPhone ? "calc(28 * var(--u)) calc(20 * var(--u))" : "calc(42 * var(--u))",
                minHeight: isPhone ? "auto" : "calc(520 * var(--u))",
              }}
            >
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: isPhone ? "1fr" : "1fr 1fr",
                  gap: isPhone ? "calc(14 * var(--u))" : "calc(18 * var(--u))",
                  marginBottom: "calc(18 * var(--u))",
                }}
              >
                <Input
                  label="First Name"
                  placeholder="Your first name"
                  value={firstName}
                  onChange={setFirstName}
                />

                <Input
                  label="Last Name"
                  placeholder="Your last name"
                  value={lastName}
                  onChange={setLastName}
                />
              </div>

              <div style={{ marginBottom: "calc(18 * var(--u))" }}>
                <Input
                  label="Email"
                  placeholder="your@email.com"
                  value={email}
                  onChange={setEmail}
                />
              </div>

              <div style={{ marginBottom: "calc(18 * var(--u))" }}>
                <Input
                  label="Phone"
                  placeholder="+91 92073 00901"
                  value={phone}
                  onChange={setPhone}
                />
              </div>

              <label
                style={{
                  display: "block",
                  marginBottom: "calc(10 * var(--u))",
                  fontSize: "12px",
                  fontWeight: 800,
                  letterSpacing: "1px",
                  textTransform: "uppercase",
                }}
              >
                Message
              </label>

              <textarea
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder="Write your message..."
                style={{
                  width: "100%",
                  minHeight: isPhone ? "calc(130 * var(--u))" : "calc(150 * var(--u))",
                  border: "1px solid #d8d0c4",
                  background: "#f6f2eb",
                  outline: "none",
                  padding: "calc(16 * var(--u))",
                  fontFamily: '"Outfit", sans-serif',
                  fontSize: "max(13px, 14 * var(--u))",
                  color: "#111",
                  resize: "vertical",
                  marginBottom: "calc(24 * var(--u))",
                }}
              />

              <button
                type="submit"
                style={{
                  width: isPhone ? "100%" : "auto",
                  height: "calc(56 * var(--u))",
                  padding: "0 calc(28 * var(--u))",
                  border: "none",
                  background: "#111",
                  color: "#fff",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "calc(14 * var(--u))",
                  fontSize: "12px",
                  fontWeight: 900,
                  letterSpacing: "1px",
                  textTransform: "uppercase",
                  cursor: "pointer",
                }}
              >
                Send on WhatsApp <Send size={16} />
              </button>
            </form>
          </section>
          <div className="jt-prose jt-prose--contact"><BusinessDetails /></div>
        </div>
      </main>

      <Footer />
    </>
  );
}

function ContactItem({
  icon,
  title,
  children,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
}) {
  return (
    <div
      style={{
        display: "flex",
        gap: "calc(16 * var(--u))",
        marginBottom: "calc(24 * var(--u))",
        color: "rgba(246,242,235,0.72)",
      }}
    >
      <div style={{ marginTop: "2px" }}>{icon}</div>

      <div>
        <p
          style={{
            margin: "0 0 calc(6 * var(--u))",
            color: "#f6f2eb",
            fontSize: "12px",
            fontWeight: 800,
            letterSpacing: "1px",
            textTransform: "uppercase",
          }}
        >
          {title}
        </p>

        <p style={{ margin: 0, fontSize: "max(13px, 14 * var(--u))" }}>{children}</p>
      </div>
    </div>
  );
}

function Input({
  label,
  placeholder,
  value,
  onChange,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label style={{ display: "block" }}>
      <span
        style={{
          display: "block",
          marginBottom: "calc(10 * var(--u))",
          fontSize: "12px",
          fontWeight: 800,
          letterSpacing: "1px",
          textTransform: "uppercase",
        }}
      >
        {label}
      </span>

      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        style={{
          width: "100%",
          height: "calc(52 * var(--u))",
          border: "1px solid #d8d0c4",
          background: "#f6f2eb",
          outline: "none",
          padding: "0 calc(16 * var(--u))",
          fontFamily: '"Outfit", sans-serif',
          fontSize: "max(13px, 14 * var(--u))",
          color: "#111",
        }}
      />
    </label>
  );
}

const socialStyle: CSSProperties = {
  width: "calc(42 * var(--u))",
  height: "calc(42 * var(--u))",
  borderRadius: "50%",
  border: "1px solid rgba(246,242,235,0.22)",
  color: "#f6f2eb",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  textDecoration: "none",
};