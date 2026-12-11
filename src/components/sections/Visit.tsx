import { Clock, MapPin, Navigation, Phone, UserRound } from "lucide-react";
import type { Cafe } from "@/lib/types";
import { formatTime } from "@/lib/hours";
import { whatsappLink } from "@/lib/whatsapp";
import { OpenBadge } from "@/components/OpenBadge";
import { WhatsAppIcon } from "@/components/CartDrawer";
import { Reveal } from "@/components/Reveal";
import { InstagramIcon } from "@/components/icons";

/** Where to find the cafe: live open/closed status, map, call, reserve and directions. */
export function Visit({ cafe }: { cafe: Cafe }) {
  // The written address drives both the map pin and "Get directions", so they always agree.
  // Floor/flat details ("3rd Floor") only confuse map search, so they're left out of the query.
  const query = cafe.address
    ? cafe.address
        .split(",")
        .map((part) => part.trim())
        .filter((part) => !/\b(floor|flat|shop|unit)\b/i.test(part))
        .join(", ")
    : `${cafe.latitude},${cafe.longitude}`;
  const place = encodeURIComponent(query);
  const directions = `https://www.google.com/maps/dir/?api=1&destination=${place}`;
  const phoneDigits = (cafe.phone ?? "").replace(/[^\d+]/g, "");

  return (
    <div className="grid overflow-hidden rounded-[2rem] border border-latte/10 bg-roast/40 lg:grid-cols-2">
      <Reveal className="p-8 md:p-12">
        <p className="text-xs tracking-[0.35em] text-honey/80 uppercase">Visit us</p>
        <h2 className="mt-3 font-display text-4xl font-semibold text-foam md:text-5xl">
          Come say <span className="text-honey italic">hello</span>
        </h2>
        <div className="mt-5">
          <OpenBadge opensAt={cafe.opens_at} closesAt={cafe.closes_at} />
        </div>

        <ul className="mt-8 space-y-5 text-latte/80">
          {cafe.owner_name && (
            <li className="flex gap-4">
              <UserRound className="mt-0.5 h-5 w-5 shrink-0 text-honey" />
              <span>
                {cafe.owner_name}
                <span className="ml-2 text-xs tracking-[0.2em] text-latte/50 uppercase">Owner</span>
              </span>
            </li>
          )}
          {cafe.address && (
            <li className="flex gap-4">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-honey" />
              {cafe.address}
            </li>
          )}
          <li className="flex gap-4">
            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-honey" />
            Every day, {formatTime(cafe.opens_at)} – {formatTime(cafe.closes_at)}
          </li>
          {cafe.phone && (
            <li className="flex gap-4">
              <Phone className="mt-0.5 h-5 w-5 shrink-0 text-honey" />
              <a href={`tel:${phoneDigits}`} className="hover:text-honey">
                {cafe.phone}
              </a>
            </li>
          )}
          {cafe.instagram && (
            <li className="flex gap-4">
              <InstagramIcon className="mt-0.5 h-5 w-5 shrink-0" />
              <a
                href={`https://instagram.com/${cafe.instagram}`}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-honey"
              >
                @{cafe.instagram}
              </a>
            </li>
          )}
        </ul>

        <div className="mt-10 flex flex-wrap gap-3">
          <a
            href={whatsappLink(cafe.phone, `Hi ${cafe.name}! I'd like to reserve a table for __ people at __ today.`)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 rounded-full bg-honey px-6 py-3 text-sm font-medium text-espresso transition-transform hover:scale-105"
          >
            <WhatsAppIcon className="h-4 w-4" /> Reserve a table
          </a>
          <a
            href={directions}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 rounded-full border border-latte/25 px-6 py-3 text-sm text-cream transition-colors hover:border-honey hover:text-honey"
          >
            <Navigation className="h-4 w-4" /> Get directions
          </a>
        </div>
      </Reveal>

      <div className="relative min-h-[320px] lg:min-h-full">
        <iframe
          title={`Map showing ${cafe.name}`}
          src={`https://maps.google.com/maps?q=${place}&z=16&output=embed`}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="absolute inset-0 h-full w-full border-0 [filter:invert(0.92)_hue-rotate(180deg)_saturate(0.6)_brightness(0.9)]"
        />
      </div>
    </div>
  );
}
