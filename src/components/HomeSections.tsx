"use client";

import type { HomeContent } from "@/lib/contentService";
import type { FirebaseProduct } from "@/lib/productService";
import HeroWall from "@/components/HeroWall";
import ShopLines from "@/components/ShopLines";
import BestSellers from "@/components/Bestsellers";
import AccessoriesSection from "@/components/Accessoriesection";
import ReelsSection from "@/components/ReelsSection";
import CustomerLoveSection from "@/components/CustomerLoveSection";
import BrandStatement from "@/components/BrandStatement";
import TrustStrip from "@/components/TrustStrip";
import Story from "@/components/story";
import LandscapePromoBanner from "@/components/LandscapePromoBanner";
import PosterStrip from "@/components/PosterStrip";
import StoreBestSellers from "@/components/StoreBestSellers";
import SocialButtons from "@/components/SocialButtons";
import HomeGallery from "@/components/HomeGallery";
import HomeProductGrid from "@/components/HomeProductGrid";

export default function HomeSections({ content, products, now }: { content: HomeContent; products: FirebaseProduct[]; now: number }) {
  const v = content.sectionVisibility;
  return <>
    {v.hero && <HeroWall presentation={content.presentation} initialTime={now} />}
    {v.posterStrip !== false && <PosterStrip />}
    {v.shopLines !== false && <ShopLines lines={content.shopLines} products={products} />}
    {v.jittokLineup && <Story />}
    {v.newArrivals && <BestSellers products={products} />}
    {v.campaign !== false && <LandscapePromoBanner image={content.campaignImage} href="/collections" wordmark />}
    {v.editorial && <LandscapePromoBanner image={content.landscapeBannerImage} mobile={content.presentation.bannerMobile} href={content.presentation.bannerHref} />}
    {v.social !== false && <SocialButtons content={content} />}
    {v.gallery !== false && <HomeGallery items={content.galleryItems} products={products} />}
    {v.productGrid !== false && <HomeProductGrid products={products} />}
    {v.accessories !== false && <AccessoriesSection />}
    {v.storeBestSellers !== false && <StoreBestSellers />}
    {v.reels && <ReelsSection />}
    {v.customerLove && <CustomerLoveSection />}
    {v.brandStatement && <BrandStatement />}
    {v.trustStrip && <TrustStrip />}
  </>;
}
