import type { ReactNode } from "react";
import world from "@/assets/world.svg?url";
import { sunLatitude, sunLongitude, terminator } from "@/lib/sun";

// The picture runs from 170°W to 180°E and from 76°N to 46°S, one unit per degree of longitude.
const WIDTH = 350;
const HEIGHT = 152.5;
const x = (lon: number) => lon + 170;
const y = (lat: number) => (76 - lat) * 1.25;

/** Where a place sits on the map, for elements laid over it. */
export const mapPosition = (lat: number, lon: number) => ({ left: `${(x(lon) / WIDTH) * 100}%`, top: `${(y(lat) / HEIGHT) * 100}%` });

/** How far to slide the daylight for a UTC hour. */
export const daylightShift = (hourUtc: number) => `${((x(sunLongitude(hourUtc)) / WIDTH) * 100).toFixed(2)}cqw`;

// Three days side by side, so daylight that leaves on one edge arrives on the other.
const SPAN = 540;
const mask = `url("${world}") center / 100% 100% no-repeat`;

function daylightPath(date: Date) {
  const sunLat = sunLatitude(date);
  const edge: string[] = [];
  for (let lon = -SPAN; lon <= SPAN; lon += 6) edge.push(`${lon} ${y(terminator(lon, sunLat)).toFixed(1)}`);
  const sunnySide = sunLat < 0 ? HEIGHT + 60 : -60;
  return `M${edge.join("L")}L${SPAN} ${sunnySide}L${-SPAN} ${sunnySide}Z`;
}

/**
 * A dotted world with the real edge between day and night for that date. The daylight is one layer
 * that only slides, so it can move every frame: set --daylight around the map to daylightShift(hour).
 */
export function WorldMap({ date, hourUtc, className = "", children }: { date: Date; hourUtc: number; className?: string; children?: ReactNode }) {
  const day = daylightPath(date);
  return (
    <div className={`@container relative ${className}`} style={{ aspectRatio: `${WIDTH} / ${HEIGHT}` }}>
      {/* 1 kB that would otherwise wait behind every script. */}
      <link rel="preload" as="image" href={world} crossOrigin="anonymous" fetchPriority="high" />
      <div aria-hidden="true" className="absolute inset-0 overflow-clip bg-map-night" style={{ mask, WebkitMask: mask }}>
        <svg
          viewBox={`${-SPAN} 0 ${SPAN * 2} ${HEIGHT}`}
          className="absolute top-0 left-0 h-full overflow-visible will-change-transform"
          style={{
            width: `${((SPAN * 2) / WIDTH) * 100}cqw`,
            marginLeft: `${(-SPAN / WIDTH) * 100}cqw`,
            transform: `translateX(var(--daylight, ${daylightShift(hourUtc)}))`,
          }}
        >
          <defs>
            <filter id="dusk" x="-5%" y="-40%" width="110%" height="180%">
              <feGaussianBlur stdDeviation="5" />
            </filter>
          </defs>
          <path d={day} className="fill-map-day" filter="url(#dusk)" />
          <path d={day} className="fill-none stroke-map-dusk" strokeWidth="11" opacity="0.8" filter="url(#dusk)" />
        </svg>
      </div>
      {children}
    </div>
  );
}
