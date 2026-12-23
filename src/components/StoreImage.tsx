"use client";
import Image, { type ImageProps } from "next/image";
import { cloudinaryLoader, isCloudinaryImage } from "@/lib/cloudinaryUrl";

// next/image, with Cloudinary photos resized by Cloudinary instead of Vercel.
export default function StoreImage({ alt, ...props }: ImageProps) {
  const cloudinary = typeof props.src === "string" && isCloudinaryImage(props.src);
  return <Image {...props} alt={alt} loader={cloudinary ? cloudinaryLoader : undefined} />;
}
