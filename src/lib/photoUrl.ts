import { getImageProps } from "next/image";

// The resized address of a photo, for places where it has to be a CSS background.
export function photoUrl(src: string, width: number) {
  if (!src.startsWith("/") && !src.startsWith("https://res.cloudinary.com/")) return src;
  return getImageProps({ src, alt: "", width, height: width }).props.srcSet?.split(" ")[0] ?? src;
}
