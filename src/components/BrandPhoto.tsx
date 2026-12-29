import ProductImage from "@/components/ProductImage";

// One wide photo with the JITTOK CULTURE logo in it. Phones show its middle, where the logo is.
export default function BrandPhoto({ image }: { image: string }) {
  return <section className="jt jt-brandphoto" aria-label="JITTOK CULTURE">
    <ProductImage src={image} alt="JITTOK CULTURE" width={1983} height={793} sizes="(max-width: 760px) 200vw, 100vw" />
  </section>;
}
