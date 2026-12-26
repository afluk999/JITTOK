import type { HomeContent } from "@/lib/contentService";
import type { FirebaseProduct } from "@/lib/productService";
import HeroWall from "@/components/HeroWall";
import ShopLines from "@/components/ShopLines";
import Showcase from "@/components/Showcase";
import BestSellers from "@/components/Bestsellers";
import CampaignBanner from "@/components/CampaignBanner";
import SocialCall from "@/components/SocialCall";
import HomeGallery from "@/components/HomeGallery";

export default function HomeSections({ content, products, now }: { content: HomeContent; products: FirebaseProduct[]; now: number }) {
  const v = content.sectionVisibility;
  return <>
    {v.hero && <HeroWall presentation={content.presentation} initialTime={now} />}
    {v.shopLines !== false && <ShopLines lines={content.shopLines} products={products} />}
    {v.showcase !== false && <Showcase products={products} />}
    {v.newArrivals && <BestSellers products={products} />}
    {v.campaign !== false && <CampaignBanner image={content.campaignImage} title={content.campaignTitle} href="/collections" />}
    {v.social !== false && <SocialCall content={content} />}
    {/* Both billboards, until one is chosen. */}
    {v.gallery !== false && <HomeGallery items={content.galleryItems} products={products} />}
    {v.gallery !== false && <HomeGallery items={content.galleryItems} products={products} view="angle" />}
  </>;
}
