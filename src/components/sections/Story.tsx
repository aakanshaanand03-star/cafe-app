import Image from "next/image";
import { Star } from "lucide-react";
import type { Cafe } from "@/lib/types";
import { formatTime } from "@/lib/hours";
import { Reveal } from "@/components/Reveal";

const captions = ["Warm corners", "Pulled with love", "Sunsets on the lake", "Your reading nook"];

/** Who we are: the cafe's story, what makes it cozy, and a peek inside. */
export function Story({ cafe, dishCount }: { cafe: Cafe; dishCount: number }) {
  const stats = [
    { value: cafe.rating ? `${cafe.rating}★` : "New", label: "Guest rating" },
    { value: String(dishCount), label: "Dishes on the menu" },
    { value: `${formatTime(cafe.opens_at)}–${formatTime(cafe.closes_at)}`, label: "Open every day" },
  ];
  const photos = cafe.gallery_urls.slice(0, 3);

  return (
    <div className="grid items-center gap-14 lg:grid-cols-[1fr_1.15fr]">
      <Reveal>
        <p className="text-xs tracking-[0.35em] text-honey/80 uppercase">Our story</p>
        <h2 className="mt-3 font-display text-4xl leading-tight font-semibold text-foam md:text-5xl">
          A little corner of {cafe.city ?? "the city"} that feels like <span className="text-honey italic">home</span>
        </h2>
        {cafe.description && <p className="mt-5 leading-relaxed text-latte/75">{cafe.description}</p>}

        <ul className="mt-6 flex flex-wrap gap-2">
          {cafe.tags.map((t) => (
            <li key={t} className="rounded-full border border-latte/15 px-3 py-1.5 text-xs text-latte/80">
              {t}
            </li>
          ))}
        </ul>

        <dl className="mt-10 grid grid-cols-3 gap-4 border-t border-latte/10 pt-8">
          {stats.map((s) => (
            <div key={s.label}>
              <dt className="sr-only">{s.label}</dt>
              <dd className="font-display text-xl text-foam sm:text-2xl md:text-3xl">{s.value}</dd>
              <dd className="mt-1 text-xs text-latte/55">{s.label}</dd>
            </div>
          ))}
        </dl>
        {cafe.rating && (
          <p className="mt-6 flex items-center gap-1 text-honey" aria-label={`Rated ${cafe.rating} out of 5`}>
            {Array.from({ length: 5 }, (_, i) => (
              <Star key={i} className={`h-4 w-4 ${i < Math.round(cafe.rating!) ? "fill-honey" : ""}`} />
            ))}
            <span className="ml-2 text-xs text-latte/60">Loved by students, couples and coffee nerds</span>
          </p>
        )}
      </Reveal>

      <div className="grid grid-cols-2 gap-3 md:gap-4">
        {photos.map((src, i) => (
          <Reveal
            key={src}
            delay={i * 0.1}
            className={`group relative overflow-hidden rounded-3xl ${i === 0 ? "row-span-2 aspect-[3/4] h-full" : "aspect-square"}`}
          >
            <Image
              src={src}
              alt={captions[i] ?? "Inside the cafe"}
              fill
              sizes="(min-width: 1024px) 28vw, 50vw"
              className="object-cover transition-transform duration-[1.5s] ease-out group-hover:scale-110"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
            <span className="absolute bottom-3 left-4 font-display text-sm text-cream italic md:text-base">
              {captions[i]}
            </span>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
