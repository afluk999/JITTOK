import type { ImageLoaderProps } from "next/image";

const UPLOAD = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.+)$/;

export function isCloudinaryImage(src: string) {
  return UPLOAD.test(src);
}

// Cloudinary resizes the photo and picks the smallest format the browser
// supports, so Vercel's image optimizer (and its monthly limit) is not used.
export function cloudinaryLoader({ src, width, quality }: ImageLoaderProps) {
  const match = UPLOAD.exec(src);
  if (!match) return src;
  const [, base, rest] = match;
  const resize = `f_auto,q_${quality || "auto"},c_limit,w_${width}`;
  // Any crop already in the URL must run before the resize.
  const version = rest.search(/(^|\/)v\d+\//);
  if (version <= 0) return `${base}${resize}/${rest}`;
  return `${base}${rest.slice(0, version)}/${resize}${rest.slice(version)}`;
}
