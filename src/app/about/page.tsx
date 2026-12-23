import { pageMetadata } from "@/lib/seo";
import AboutPage from "./about-client";

export const metadata = pageMetadata({
  title: "About Us",
  description: "The story behind JITTOK, an Indian streetwear brand making oversized T-shirts, box-fit tees and limited drops.",
  path: "/about",
});

export default function Page() {
  return <AboutPage />;
}
