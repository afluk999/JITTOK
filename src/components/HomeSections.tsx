import type { HomeContent } from "@/lib/contentService";
import type { FirebaseProduct } from "@/lib/productService";
import HeroWall from "@/components/HeroWall";
import CategoryCards from "@/components/CategoryCards";
import RowGlide from "@/components/RowGlide";
import BestSellers from "@/components/Bestsellers";
import CampaignBanner from "@/components/CampaignBanner";
import NewShirts from "@/components/NewShirts";
import CommunityPass from "@/components/CommunityPass";
import PhotoFilm from "@/components/PhotoFilm";
import BrandPhoto from "@/components/BrandPhoto";

export default function HomeSections({ content, products, now }: { content: HomeContent; products: FirebaseProduct[]; now: number }) {
  const v = content.sectionVisibility;
  return <>
    <div className="jt-stack">
      {v.hero && <HeroWall presentation={content.presentation} initialTime={now} />}
      {v.shopLines && <CategoryCards lines={content.shopLines} products={products} />}
      {v.hero && v.shopLines && <RowGlide />}
    </div>
    {v.newArrivals && <BestSellers products={products} slugs={content.bestSellers} />}
    {v.newShirts && <NewShirts products={products} slugs={content.newShirts} label="New shirts" />}
    {v.brandPhoto && <BrandPhoto image={content.brandImage} />}
    {v.moreShirts && <NewShirts products={products} slugs={content.moreShirts} label="More shirts" />}
    {v.campaign && <CampaignBanner image={content.campaignImage} title={content.campaignTitle} href="/collections" />}
    {v.community && <CommunityPass image={content.communityImage} title={content.communityTitle} text={content.communityText} />}
    {v.film && <PhotoFilm photos={content.filmPhotos} products={products} />}
  </>;
}
