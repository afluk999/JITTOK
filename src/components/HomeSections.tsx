import type { HomeContent } from "@/lib/contentService";
import type { FirebaseProduct } from "@/lib/productService";
import HeroWall from "@/components/HeroWall";
import CategoryCards from "@/components/CategoryCards";
import RowGlide from "@/components/RowGlide";
import BestSellers from "@/components/Bestsellers";
import CampaignBanner from "@/components/CampaignBanner";
import SocialCall from "@/components/SocialCall";
import HomeGallery from "@/components/HomeGallery";

export default function HomeSections({ content, products, now }: { content: HomeContent; products: FirebaseProduct[]; now: number }) {
  const v = content.sectionVisibility;
  return <>
    <div className="jt-stack">
      {v.hero && <HeroWall presentation={content.presentation} initialTime={now} />}
      {v.shopLines !== false && <CategoryCards lines={content.shopLines} products={products} />}
      {v.hero && v.shopLines !== false && <RowGlide />}
    </div>
    {v.newArrivals && <BestSellers products={products} />}
    {v.campaign !== false && <CampaignBanner image={content.campaignImage} title={content.campaignTitle} href="/collections" />}
    {v.social !== false && <SocialCall content={content} />}
    {v.gallery !== false && <HomeGallery items={content.galleryItems} products={products} />}
  </>;
}
