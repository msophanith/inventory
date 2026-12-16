import { isPublicIp } from './client-ip.js';

export interface GeoLocationInfo {
  country: string | null;
  region: string | null;
  city: string | null;
  isp: string | null;
}

export interface GeoLookupOptions {
  env?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

const DEFAULT_GEO_TIMEOUT_MS = 2_000;
const GEO_PROVIDER_BASE_URL = 'https://ipwho.is';

let regionDisplayNames: Intl.DisplayNames | null = null;
try {
  regionDisplayNames = new Intl.DisplayNames(['en'], { type: 'region' });
} catch {
  regionDisplayNames = null;
}

function safeDecodeHeader(value: string | null): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  try {
    return decodeURIComponent(trimmed).trim() || null;
  } catch {
    return trimmed;
  }
}

function resolveCountryName(codeOrName: string | null): string | null {
  if (!codeOrName) return null;
  const cleaned = codeOrName.trim();
  if (/^[A-Za-z]{2}$/.test(cleaned) && regionDisplayNames) {
    try {
      return regionDisplayNames.of(cleaned.toUpperCase()) ?? cleaned.toUpperCase();
    } catch {
      return cleaned.toUpperCase();
    }
  }
  return cleaned;
}

function extractVercelGeoHeaders(request: Request): GeoLocationInfo {
  const rawCountry = safeDecodeHeader(request.headers.get('x-vercel-ip-country'));
  const rawRegion = safeDecodeHeader(request.headers.get('x-vercel-ip-country-region'));
  const rawCity = safeDecodeHeader(request.headers.get('x-vercel-ip-city'));

  return {
    country: resolveCountryName(rawCountry),
    region: rawRegion,
    city: rawCity,
    isp: null,
  };
}

interface IpWhoIsResponse {
  success?: boolean;
  country?: string;
  region?: string;
  city?: string;
  connection?: {
    asn?: number;
    org?: string;
    isp?: string;
  };
}

function formatIsp(connection?: IpWhoIsResponse['connection']): string | null {
  if (!connection) return null;
  const provider = connection.isp?.trim() || connection.org?.trim() || '';
  if (!provider) return null;
  const asn = typeof connection.asn === 'number' && connection.asn > 0 ? `AS${connection.asn}` : '';
  return asn && !provider.includes(asn) ? `${provider} (${asn})` : provider;
}

export async function resolveIpGeolocation(
  request: Request,
  ip: string | null,
  options: GeoLookupOptions = {},
): Promise<GeoLocationInfo> {
  const vercelGeo = extractVercelGeoHeaders(request);
  const env = options.env ?? process.env;

  if (!ip || !isPublicIp(ip)) {
    return vercelGeo;
  }

  if (env.IP_GEO_LOOKUP_ENABLED?.trim().toLowerCase() === 'false') {
    return vercelGeo;
  }

  const fetchImpl = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? DEFAULT_GEO_TIMEOUT_MS;

  try {
    const url = `${GEO_PROVIDER_BASE_URL}/${encodeURIComponent(ip)}?fields=success,country,region,city,connection`;
    const response = await fetchImpl(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (!response.ok) return vercelGeo;

    const data = (await response.json()) as IpWhoIsResponse;
    if (!data || data.success !== true) return vercelGeo;

    const providerRegion = data.region?.trim() || null;
    const preferProviderRegion =
      providerRegion && (!vercelGeo.region || /^[A-Z0-9]{1,3}$/i.test(vercelGeo.region));

    return {
      country: vercelGeo.country ?? (data.country?.trim() || null),
      region: preferProviderRegion ? providerRegion : (vercelGeo.region ?? providerRegion),
      city: vercelGeo.city ?? (data.city?.trim() || null),
      isp: formatIsp(data.connection),
    };
  } catch {
    return vercelGeo;
  }
}
