import { pageMetadata } from "@/lib/seo";
import SearchPage from "./search-client";

export const metadata = pageMetadata({
  title: "Search",
  description: "Search JITTOK products.",
  path: "/search",
  index: false,
});

export default function Page() {
  return <SearchPage />;
}
