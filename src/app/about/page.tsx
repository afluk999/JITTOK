import Image from "next/image";
import Link from "next/link";
import AboutShirt from "@/components/AboutShirt";
import Footer from "@/components/Footer";
import ProductImage from "@/components/ProductImage";
import Reveal from "@/components/Reveal";
import { getQuote } from "@/lib/checkout";
import { formatPrice } from "@/lib/format";
import { getProductImage, type FirebaseProduct } from "@/lib/productService";
import { getServerHome, getServerProducts } from "@/lib/serverCatalog";
import { DELIVERY_TIME, FALLBACK_WHATSAPP } from "@/lib/site";
import { whatsappLink } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

const models = [
  { src: "/about/black.webp", width: 375, height: 1108, alt: "Model in the Black Crewneck" },
  { src: "/about/camo.webp", width: 291, height: 1200, alt: "Model in the Camo Raglan" },
  { src: "/about/ivory.webp", width: 352, height: 1146, alt: "Model in the Ivory Crewneck" },
];

export default async function AboutPage() {
  const [{ content }, products] = await Promise.all([
    getServerHome(),
    getServerProducts().catch(() => [] as FirebaseProduct[]),
  ]);
  const { checkout } = content;
  const shipping = (method: "prepaid" | "cod") => {
    const charge = getQuote(1, method, checkout).shipping;
    return charge === 0 ? "Free shipping" : `${formatPrice(charge)} shipping`;
  };
  const rail = products.filter((product) => product.isBestSeller && getProductImage(product, "front"))
    .sort((a, b) => (a.bestSellerOrder ?? 999) - (b.bestSellerOrder ?? 999)).slice(0, 5);

  return <>
    <main className="jt jt-about">
      <section className="jt-about__hero" aria-label="JITTOK">
        <span className="jt-about__word" aria-hidden="true">JITTOK</span>
        <div className="jt-about__crew">
          {models.map((model) => <Image key={model.src} src={model.src} width={model.width} height={model.height} alt={model.alt} sizes="(max-width: 760px) 34vw, 300px" priority />)}
        </div>
      </section>

      <section className="jt-about__say jt-wrap">
        <h1>JITTOK is a streetwear label from India.</h1>
        <p>We make the shirt. You decide the rest: what goes over it, what goes under it, and where you wear it.</p>
      </section>

      <AboutShirt />

      {rail.length > 0 ? <section className="jt-about__rail" aria-labelledby="about-rail">
        <div className="jt-wrap jt-head">
          <h2 id="about-rail" className="jt-title jt-title--section">On the rail now</h2>
          <Link href="/collections" className="jt-link">View all</Link>
        </div>
        <ul>
          {rail.map((product) => <li key={product.id}>
            <Link href={`/product/${product.slug}`}>
              <span><ProductImage src={getProductImage(product, "front")!.url} alt="" sizes="(max-width: 760px) 62vw, 24vw" /></span>
              <strong>{product.name}</strong>
            </Link>
          </li>)}
        </ul>
      </section> : null}

      <section className="jt-about__sewn" aria-labelledby="about-label">
        <Reveal className="jt-about__label">
          <h2 id="about-label">Read the label</h2>
          <dl>
            <div><dt>Delivery</dt><dd>All over India, in {DELIVERY_TIME}</dd></div>
            {checkout.prepaidEnabled ? <div><dt>Pay online</dt><dd>{shipping("prepaid")}</dd></div> : null}
            {checkout.codEnabled ? <div><dt>Pay in cash</dt><dd>{shipping("cod")}, on eligible pincodes</dd></div> : null}
            <div><dt>Wrong size</dt><dd>Tell us within 7 days of delivery and we will exchange it. Keep it unworn, with the tags on.</dd></div>
            <div><dt>Questions</dt><dd><a href={whatsappLink(content.whatsappNumber || FALLBACK_WHATSAPP, "Hi JITTOK, I have a question.")} target="_blank" rel="noopener noreferrer">Message us on WhatsApp</a></dd></div>
          </dl>
        </Reveal>
      </section>

      <section className="jt-about__end">
        <div>
          <h2 className="jt-title">Now wear it your way</h2>
          <p>
            <Link href="/collections" className="jt-btn">Shop the collection</Link>
            {content.instagramUrl ? <a href={content.instagramUrl} className="jt-btn" target="_blank" rel="noopener noreferrer">See it on Instagram</a> : null}
          </p>
        </div>
        <Image src="/lookbook/campaign-car.jpg" alt="" width={1672} height={940} sizes="(max-width: 760px) 180vw, 100vw" />
      </section>
    </main>
    <Footer />
  </>;
}
