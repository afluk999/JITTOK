import Image from "next/image";
import Link from "next/link";
import Footer from "@/components/Footer";
import ProductBoxes from "@/components/ProductBoxes";
import { getQuote } from "@/lib/checkout";
import { formatPrice } from "@/lib/format";
import { getBestSellers, getProductImage, type FirebaseProduct } from "@/lib/productService";
import { getServerHome, getServerProducts } from "@/lib/serverCatalog";
import { whatsappLink } from "@/lib/whatsapp";

export const revalidate = 60;

const looks = [
  { src: "/drop/model-camo-front.jpg", name: "Camo Raglan", slug: "camo-raglan-long-sleeve" },
  { src: "/drop/model-ivory.jpg", name: "Ivory Crewneck", slug: "ivory-crewneck-long-sleeve" },
  { src: "/drop/model-black-3.jpg", name: "Black Crewneck", slug: "black-crewneck-long-sleeve" },
];

export default async function AboutPage() {
  const [{ content }, products] = await Promise.all([
    getServerHome(),
    getServerProducts().catch(() => [] as FirebaseProduct[]),
  ]);
  const { aboutPoints, aboutText, aboutTitle, checkout } = content;
  const shipping = (method: "prepaid" | "cod") => {
    const charge = getQuote(1, method, checkout).shipping;
    return charge === 0 ? "Free shipping" : `${formatPrice(charge)} shipping`;
  };
  const shirts = getBestSellers(products, content.bestSellers).filter((product) => getProductImage(product, "front"));

  return <>
    <main className="jt jt-page jt-about">
      <div className="jt-wrap">
        <header className="jt-about__intro">
          <h1>{aboutTitle}</h1>
          {aboutText ? <p>{aboutText}</p> : null}
        </header>

        <ul className="jt-about__looks">
          {looks.map(({ src, name, slug }, index) => <li key={slug}>
            <Link href={`/product/${slug}`}>
              <Image src={src} width={1086} height={1448} alt={`Model wearing the ${name}`} sizes="(max-width: 760px) 100vw, 33vw" priority={index === 0} />
              <span>{name}</span>
            </Link>
          </li>)}
        </ul>

        <section className="jt-about__details" aria-labelledby="about-details">
          <Image src="/drop/model-camo-close.jpg" width={1086} height={1448} alt="The JITTOK tag on the chest of the Camo Raglan" sizes="(max-width: 899px) 100vw, 46vw" />
          <div>
            <h2 id="about-details" className="jt-heading">How we design a shirt</h2>
            <dl>{aboutPoints.map(({ title, text }) => <div key={title}><dt>{title}</dt><dd>{text}</dd></div>)}</dl>
          </div>
        </section>

        {shirts.length > 0 ? <section className="jt-about__part" aria-labelledby="about-shop">
          <div className="jt-shop"><h2 id="about-shop" className="jt-heading">In the shop now</h2><Link href="/collections" className="jt-link">View all</Link></div>
          <ProductBoxes products={shirts} max={4} />
        </section> : null}

        <section className="jt-about__part" aria-labelledby="about-orders">
          <div className="jt-shop"><h2 id="about-orders" className="jt-heading">Ordering from us</h2></div>
          <dl className="jt-about__facts">
            <div><dt>Delivery</dt><dd>All over India, in {content.deliveryTime}.</dd></div>
            <div><dt>Payment</dt><dd>
              {checkout.prepaidEnabled ? <>Prepaid: {shipping("prepaid").toLowerCase()}.<br /></> : null}
              {checkout.codEnabled ? <>Cash on delivery: {shipping("cod").toLowerCase()}, on eligible pincodes.</> : null}
            </dd></div>
            <div><dt>Wrong size</dt><dd>{content.exchangeText}</dd></div>
            <div><dt>Questions</dt><dd>
              <a href={whatsappLink(content.whatsappNumber, "Hi JITTOK, I have a question.")} target="_blank" rel="noopener noreferrer">Message us on WhatsApp</a>
              {content.instagramUrl ? <><br /><a href={content.instagramUrl} target="_blank" rel="noopener noreferrer">Follow us on Instagram</a></> : null}
            </dd></div>
          </dl>
        </section>
      </div>

      <Link href="/collections" className="jt-about__end">
        <Image src="/lookbook/campaign-car.jpg" alt="" width={1672} height={940} sizes="(max-width: 760px) 200vw, 100vw" />
        <span className="jt-stack__name">Shop all styles</span>
      </Link>
    </main>
    <Footer />
  </>;
}
