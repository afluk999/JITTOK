import type { HomeContent } from "@/lib/contentService";
import type { FirebaseProduct } from "@/lib/productService";
import HeroWall from "@/components/HeroWall";
import CategoryCards from "@/components/CategoryCards";
import RowGlide from "@/components/RowGlide";
import BestSellers from "@/components/Bestsellers";
import CampaignBanner from "@/components/CampaignBanner";
import { gradientShirtSlugs, newShirtSlugs } from "@/data/drop";
import NewShirts from "@/components/NewShirts";
import CommunityPass from "@/components/CommunityPass";
import PhotoFilm from "@/components/PhotoFilm";
import BrandPhoto from "@/components/BrandPhoto";

export default function HomeSections({ content, products, now }: { content: HomeContent; products: FirebaseProduct[]; now: number }) {
  const v = content.sectionVisibility;
  return <>
    <div className="jt-stack">
      {v.hero && <HeroWall presentation={content.presentation} initialTime={now} />}
      {v.shopLines !== false && <CategoryCards lines={content.shopLines} products={products} />}
      {v.hero && v.shopLines !== false && <RowGlide />}
    </div>
    {v.newArrivals && <BestSellers products={products} />}
    <NewShirts products={products} slugs={newShirtSlugs} label="New shirts" />
    {v.social !== false && <BrandPhoto image={content.socialImages.whatsapp} />}
    <NewShirts products={products} slugs={gradientShirtSlugs} label="Gradient shirts" />
    {v.campaign !== false && <CampaignBanner image={content.campaignImage} title={content.campaignTitle} href="/collections" />}
    <CommunityPass />
    <PhotoFilm />
  </>;
}
