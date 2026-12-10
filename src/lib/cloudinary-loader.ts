"use client";

/** Inserts Cloudinary resize/format transforms into an image URL. */
export default function cloudinaryLoader({ src, width, quality }: { src: string; width: number; quality?: number }) {
  if (!src.includes("res.cloudinary.com")) return src;
  const transforms = `f_auto,q_${quality ?? "auto"},c_limit,w_${width}`;
  return src.replace("/image/upload/", `/image/upload/${transforms}/`);
}
