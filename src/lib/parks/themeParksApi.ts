// Server-side client for the free ThemeParks.wiki API (https://api.themeparks.wiki)
// No API key required.

const BASE_URL = "https://api.themeparks.wiki/v1";

export type Park = {
  id: string;
  name: string;
};

export type ParkDestination = {
  id: string;
  name: string;
  parks: Park[];
};

export type LiveAttraction = {
  id: string;
  name: string;
  status: "OPERATING" | "DOWN" | "CLOSED" | "REFURBISHMENT" | string;
  waitMinutes: number | null;
};

export type ParkLiveData = {
  parkId: string;
  parkName: string;
  attractions: LiveAttraction[];
  fetchedAt: string;
};

type DestinationsResponse = {
  destinations: Array<{
    id: string;
    name: string;
    parks: Array<{ id: string; name: string }>;
  }>;
};

type LiveResponse = {
  id: string;
  name: string;
  liveData?: Array<{
    id: string;
    name: string;
    entityType: string;
    status?: string;
    queue?: {
      STANDBY?: { waitTime: number | null };
    };
  }>;
};

async function fetchJson<T>(path: string, revalidateSeconds: number): Promise<T> {
  const response = await fetch(`${BASE_URL}${path}`, {
    headers: { Accept: "application/json" },
    next: { revalidate: revalidateSeconds },
  });

  if (!response.ok) {
    throw new Error(`ThemeParks.wiki request failed (${response.status}) for ${path}`);
  }

  return response.json() as Promise<T>;
}

// Destinations change rarely; cache for a day.
export async function getDestinations(): Promise<ParkDestination[]> {
  const data = await fetchJson<DestinationsResponse>("/destinations", 86400);

  return data.destinations
    .filter((d) => d.parks.length > 0)
    .map((d) => ({
      id: d.id,
      name: d.name,
      parks: d.parks.map((p) => ({ id: p.id, name: p.name })),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

// Live wait times; cache for 60s to stay polite to the free API.
export async function getParkLive(parkId: string): Promise<ParkLiveData> {
  const data = await fetchJson<LiveResponse>(`/entity/${encodeURIComponent(parkId)}/live`, 60);

  const attractions = (data.liveData ?? [])
    .filter((entity) => entity.entityType === "ATTRACTION")
    .map((entity) => ({
      id: entity.id,
      name: entity.name,
      status: entity.status ?? "CLOSED",
      waitMinutes: entity.queue?.STANDBY?.waitTime ?? null,
    }))
    .sort((a, b) => (b.waitMinutes ?? -1) - (a.waitMinutes ?? -1));

  return {
    parkId: data.id,
    parkName: data.name,
    attractions,
    fetchedAt: new Date().toISOString(),
  };
}
