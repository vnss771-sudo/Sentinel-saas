import axios from 'axios';
import type { DiscoveredCompany, ICPConfig } from '@/types/lead-gen';
import { logger } from '@/lib/logger';

const PLACES_API = 'https://maps.googleapis.com/maps/api/place';

interface PlaceResult {
  place_id: string;
  name: string;
  formatted_address?: string;
  website?: string;
  formatted_phone_number?: string;
  international_phone_number?: string;
  business_status?: string;
  types?: string[];
  url?: string;
}

export async function searchGooglePlaces(
  icp: ICPConfig,
  location: string,
): Promise<DiscoveredCompany[]> {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY;
  if (!apiKey) {
    logger.warn('Google Places API key not configured, skipping');
    return [];
  }

  const results: DiscoveredCompany[] = [];

  for (const industry of icp.industries.slice(0, 3)) {
    try {
      const query = `${industry} company ${location}`;
      const searchResp = await axios.get(`${PLACES_API}/textsearch/json`, {
        params: { query, key: apiKey, type: 'establishment' },
        timeout: 10000,
      });

      const places: Array<{ place_id: string; name: string; formatted_address?: string }> =
        searchResp.data?.results || [];

      for (const place of places.slice(0, 10)) {
        try {
          const detailResp = await axios.get(`${PLACES_API}/details/json`, {
            params: {
              place_id: place.place_id,
              fields: 'name,formatted_address,website,formatted_phone_number,business_status',
              key: apiKey,
            },
            timeout: 8000,
          });

          const detail: PlaceResult = detailResp.data?.result || {};

          if (detail.business_status === 'CLOSED_PERMANENTLY') continue;

          const addressParts = (detail.formatted_address || '').split(',').map((s) => s.trim());
          const country = addressParts[addressParts.length - 1];

          results.push({
            name: detail.name || place.name,
            website: detail.website || undefined,
            domain: detail.website ? new URL(detail.website).hostname.replace('www.', '') : undefined,
            industry,
            location: detail.formatted_address || undefined,
            country,
            phone: detail.formatted_phone_number || undefined,
            source: 'google_places',
          });

          await delay(200);
        } catch {
          // Skip individual place detail failures
        }
      }

      await delay(500);
    } catch (err) {
      logger.warn('Google Places search failed', { industry, location, error: (err as Error).message });
    }
  }

  return results;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
