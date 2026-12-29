import Image from "next/image";
import Link from "next/link";
import Footer from "@/components/Footer";
import ProductBox from "@/components/ProductBox";
import { getQuote } from "@/lib/checkout";
import { formatPrice } from "@/lib/format";
import { getProductImage, type FirebaseProduct } from "@/lib/productService";
import { getServerHome, getServerProducts } from "@/lib/serverCatalog";
import { DELIVERY_TIME, FALLBACK_WHATSAPP } from "@/lib/site";
import { whatsappLink } from "@/lib/whatsapp";

export const revalidate = 60;

const looks = [
  { src: "/drop/model-camo-front.jpg", name: "Camo Raglan", slug: "camo-raglan-long-sleeve" },
  { src: "/drop/model-ivory.jpg", name: "Ivory Crewneck", slug: "ivory-crewneck-long-sleeve" },
  { src: "/drop/model-black-3.jpg", name: "Black Crewneck", slug: "black-crewneck-long-sleeve" },
];

const details = [
  { title: "Our name, kept small", text: "The JITTOK tag sits on the chest, about where a pocket would be. The people who know it will spot it." },
  { title: "Sleeves that stand out", text: "A raglan sleeve runs from the cuff right up to the collar, with no seam across the shoulder. That gives a pattern like camo room to show." },
  { title: "Or our name, worn loud", text: "On the Burgundy and Blue Raglan, Jittok Culture runs across the chest in script, inside a ring of stars." },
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
  const shirts = products.filter((product) => product.isBestSeller && getProductImage(product, "front"))
    .sort((a, b) => (a.bestSellerOrder ?? 999) - (b.bestSellerOrder ?? 999)).slice(0, 4);

  return <>
    <main className="jt jt-page jt-about">
      <div className="jt-wrap">
        <header className="jt-about__intro">
          <h1>JITTOK is a streetwear label from India.</h1>
          <p>We make the shirt. You decide the rest: what goes over it, what goes under it, and where you wear it.</p>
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
            <dl>{details.map(({ title, text }) => <div key={title}><dt>{title}</dt><dd>{text}</dd></div>)}</dl>
          </div>
        </section>

        {shirts.length > 0 ? <section className="jt-about__part" aria-labelledby="about-shop">
          <div className="jt-shop"><h2 id="about-shop" className="jt-heading">In the shop now</h2><Link href="/collections" className="jt-link">View all</Link></div>
          <div className="jt-boxes">{shirts.map((product) => <ProductBox key={product.slug} product={product} />)}</div>
        </section> : null}

        <section className="jt-about__part" aria-labelledby="about-orders">
          <div className="jt-shop"><h2 id="about-orders" className="jt-heading">Ordering from us</h2></div>
          <dl className="jt-about__facts">
            <div><dt>Delivery</dt><dd>All over India, in {DELIVERY_TIME}.</dd></div>
            <div><dt>Payment</dt><dd>
              {checkout.prepaidEnabled ? <>Prepaid: {shipping("prepaid").toLowerCase()}.<br /></> : null}
              {checkout.codEnabled ? <>Cash on delivery: {shipping("cod").toLowerCase()}, on eligible pincodes.</> : null}
            </dd></div>
            <div><dt>Wrong size</dt><dd>Tell us within 7 days of delivery and we will exchange it. Keep it unworn, with the tags on.</dd></div>
            <div><dt>Questions</dt><dd>
              <a href={whatsappLink(content.whatsappNumber || FALLBACK_WHATSAPP, "Hi JITTOK, I have a question.")} target="_blank" rel="noopener noreferrer">Message us on WhatsApp</a>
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
