import { requireAdmin } from "@/lib/adminAccess";

const LONGEST_SIDE = 2400;

// Phone photos are often 5 to 10 MB. The website needs far less, and the upload has a 4 MB limit.
async function shrink(file: File): Promise<Blob> {
  const picture = await createImageBitmap(file).catch(() => null);
  if (!picture) throw new Error("This photo could not be opened. Use a JPG, PNG or WebP photo.");
  const scale = Math.min(1, LONGEST_SIDE / Math.max(picture.width, picture.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(picture.width * scale);
  canvas.height = Math.round(picture.height * scale);
  canvas.getContext("2d")?.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();
  const save = (type: string) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.9));
  // WebP keeps a see-through background. Some Safari versions cannot make it and answer with a PNG.
  const webp = await save("image/webp");
  const best = webp?.type === "image/webp" || file.type === "image/png" ? webp : await save("image/jpeg");
  if (!best) throw new Error("This photo could not be prepared. Try another one.");
  return scale === 1 && file.size < best.size ? file : best;
}

// Uploads a photo and returns its web address. Nothing changes on the website until the page is saved.
export async function uploadPhoto(file: File): Promise<string> {
  const user = await requireAdmin();
  const photo = await shrink(file);
  if (photo.size > 4_000_000) throw new Error("This photo is too big. Try a smaller one.");
  const body = new FormData();
  body.append("file", photo, file.name.replace(/\.[^.]+$/, "") + (photo.type === "image/webp" ? ".webp" : photo.type === "image/png" ? ".png" : ".jpg"));
  const response = await fetch("/api/cloudinary-upload", { method: "POST", headers: { Authorization: `Bearer ${await user.getIdToken()}` }, body });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.secure_url) throw new Error(result.error || "The photo was not uploaded. Try again.");
  return result.secure_url;
}
