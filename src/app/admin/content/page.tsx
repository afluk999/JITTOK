import { redirect } from "next/navigation";

// The old address of the website settings.
export default function OldContentPage() {
  redirect("/admin/homepage");
}
