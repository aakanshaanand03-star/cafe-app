import { Star } from "lucide-react";

/** Five stars filled to the exact rating, e.g. 4.5 shows four and a half stars. */
export function Stars({ value, className = "h-4 w-4" }: { value: number; className?: string }) {
  return (
    <span className="inline-flex items-center gap-0.5 text-honey" role="img" aria-label={`${value} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, i) => {
        const fill = Math.min(Math.max(value - i, 0), 1);
        return (
          <span key={i} className="relative inline-block">
            <Star className={`${className} opacity-40`} />
            {fill > 0 && (
              <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
                <Star className={`${className} fill-honey`} />
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}
