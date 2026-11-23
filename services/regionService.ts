/**
 * Regional S3 endpoint discovery.
 *
 * `s3.bigt.ai` is the EU origin; the Asia and US sites are separate MinIO
 * deployments. Selecting a region is client-side on purpose — SigV4 signatures
 * are host-bound, so redirects would break signed requests (see
 * `pm/minio/GEO.md`). `GET https://s3.bigt.ai/geo` returns the nearest endpoint;
 * without Cloudflare headers it needs a hint, which we derive from the device
 * timezone.
 *
 * The `apps` bucket (APK, this guide) replicates EU↔Asia only, so a US client
 * is pointed at the EU origin to avoid the extra redirect hop.
 */
import { Platform } from "react-native";

export type S3Region = "eu" | "us" | "asia";

const GEO_URL =
  process.env.EXPO_PUBLIC_S3_GEO_URL?.replace(/\/+$/, "") ||
  "https://s3.bigt.ai/geo";
const EU_BASE = "https://s3.bigt.ai";

function deviceTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  } catch {
    return "";
  }
}

/** Same mapping as dispatch's `timezoneRegion` (IANA area prefix). */
export function regionHintFromTimezone(tz: string = deviceTimezone()): S3Region {
  const area = tz.split("/")[0]?.toUpperCase();
  switch (area) {
    case "ASIA":
    case "AUSTRALIA":
    case "PACIFIC":
      return "asia";
    case "AMERICA":
    case "ATLANTIC":
      return "us";
    default:
      return "eu";
  }
}

interface GeoResponse {
  region?: string;
  endpoint?: string;
}

let cached: Promise<{ region: S3Region; base: string }> | null = null;

async function discover(): Promise<{ region: S3Region; base: string }> {
  const hint = regionHintFromTimezone();
  if (Platform.OS === "web") return { region: hint, base: EU_BASE };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const res = await fetch(`${GEO_URL}?tz=${encodeURIComponent(deviceTimezone())}`, {
      headers: { accept: "application/json" },
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`geo HTTP ${res.status}`);
    const body = (await res.json()) as GeoResponse;
    const region = (body.region as S3Region) || hint;
    const base = (body.endpoint || EU_BASE).replace(/\/+$/, "");
    return { region, base };
  } catch {
    // Offline / blocked: the EU origin is the fallback every region can reach.
    return { region: hint, base: regionHintFromTimezone() === "asia" ? "https://s3-asia.bigt.ai" : EU_BASE };
  } finally {
    clearTimeout(timer);
  }
}

/** Clear the cached lookup (tests, or after the device changes timezone). */
export function resetRegionCache(): void {
  cached = null;
}

/** The nearest regional S3 base URL (cached for the session). */
export function s3Base(): Promise<{ region: S3Region; base: string }> {
  if (!cached) cached = discover();
  return cached;
}

/**
 * Absolute URL for an object in the regional bucket. `appsOnly` (the default)
 * keeps US clients on the EU origin because that bucket is only replicated
 * EU↔Asia.
 */
export async function regionalAssetUrl(
  path: string,
  opts: { appsOnly?: boolean } = {},
): Promise<string> {
  const { region, base } = await s3Base();
  const origin = region === "us" && (opts.appsOnly ?? true) ? EU_BASE : base;
  return `${origin}${path.startsWith("/") ? path : `/${path}`}`;
}
