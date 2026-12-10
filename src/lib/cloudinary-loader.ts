"use client";

/** Inserts Cloudinary resize/format transforms into an image URL. */
export default function cloudinaryLoader({ src, width, quality }: { src: string; width: number; quality?: number }) {
  // Local files are served as-is; the width param only keeps each size's URL distinct.
  if (!src.includes("res.cloudinary.com")) return `${src}?w=${width}`;
  const transforms = `f_auto,q_${quality ?? "auto"},c_limit,w_${width}`;
  return src.replace("/image/upload/", `/image/upload/${transforms}/`);
}
