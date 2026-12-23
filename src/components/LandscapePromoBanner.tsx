import Link from "next/link";
import ResponsiveImage from "@/components/ResponsiveImage";
export default function LandscapePromoBanner({ image, mobile, href, wordmark = false }: { image: string; mobile?: string; href: string; wordmark?: boolean }) {
  if (!image) return null;
  return <section className={wordmark ? "home-banner home-banner--campaign" : "home-banner"}><Link href={href} aria-label="Explore the JITTOK collection">
    <ResponsiveImage desktop={image} mobile={mobile} alt="" />
    {wordmark ? <span className="home-banner__mark" aria-hidden="true">JITTOKCULTURE</span> : null}
  </Link></section>;
}
