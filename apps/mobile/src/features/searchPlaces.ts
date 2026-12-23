import { pointSchema, type Point } from '@biyahe/shared';

type NominatimItem = {
  display_name?: string;
  name?: string;
  lat?: string;
  lon?: string;
};

export async function searchCalbayogPlaces(query: string, signal?: AbortSignal): Promise<Point[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const params = new URLSearchParams({
    q: `${trimmed}, Calbayog, Samar`,
    format: 'jsonv2',
    limit: '8',
    viewbox: '124.4,12.3,124.8,11.9',
    bounded: '1',
    countrycodes: 'ph',
  });

  const response = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`, {
    headers: { 'Accept-Language': 'en', 'User-Agent': 'BiyaheTrikeApp/1.0' },
    signal,
  });
  if (!response.ok) return [];
  const items = (await response.json()) as NominatimItem[];

  const results: Point[] = [];
  for (const item of items) {
    const lat = Number(item.lat);
    const lng = Number(item.lon);
    const rawLabel = item.name || item.display_name?.split(',')[0] || '';
    const label = rawLabel.trim().slice(0, 140);
    const parsed = pointSchema.safeParse({ lat, lng, label });
    if (parsed.success && !results.some((r) => r.label === parsed.data.label)) {
      results.push(parsed.data);
    }
  }
  return results;
}
