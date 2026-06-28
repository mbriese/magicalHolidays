import type {
  CarOption,
  CarSearchParams,
  FlightOption,
  FlightSearchParams,
  HotelOption,
  HotelSearchParams,
  ProviderResult,
  TravelProvider,
} from "./types";
import { StubProvider } from "./stubProvider";

type DuffelCabin = "economy" | "premium_economy" | "business" | "first";

type DuffelOfferResponse = {
  data?: {
    id?: string;
    offers?: DuffelOffer[];
  };
};

type DuffelOffer = {
  id: string;
  total_amount: string;
  total_currency: string;
  owner?: {
    iata_code?: string | null;
    name?: string | null;
  };
  slices?: Array<{
    segments?: DuffelSegment[];
  }>;
};

type DuffelSegment = {
  origin?: {
    iata_code?: string | null;
  };
  destination?: {
    iata_code?: string | null;
  };
  departing_at?: string;
  arriving_at?: string;
  marketing_carrier?: {
    iata_code?: string | null;
  };
  operating_carrier?: {
    iata_code?: string | null;
    name?: string | null;
  };
  marketing_carrier_flight_number?: string | null;
};

const cabinMap: Record<NonNullable<FlightSearchParams["cabin"]>, DuffelCabin> = {
  ECONOMY: "economy",
  PREMIUM_ECONOMY: "premium_economy",
  BUSINESS: "business",
  FIRST: "first",
};

function minutesBetween(start?: string, end?: string) {
  if (!start || !end) return 0;
  const startMs = new Date(start).getTime();
  const endMs = new Date(end).getTime();
  if (Number.isNaN(startMs) || Number.isNaN(endMs)) return 0;
  return Math.max(Math.round((endMs - startMs) / 60000), 0);
}

function buildSlices(params: FlightSearchParams) {
  const origin = params.origin.toUpperCase();
  const destination = params.destination.toUpperCase();
  const slices = [
    {
      origin,
      destination,
      departure_date: params.departDate,
    },
  ];

  if (params.returnDate) {
    slices.push({
      origin: destination,
      destination: origin,
      departure_date: params.returnDate,
    });
  }

  return slices;
}

function toFlightOption(offer: DuffelOffer): FlightOption {
  const segments = (offer.slices ?? []).flatMap((slice) => slice.segments ?? []);
  const mappedSegments = segments.map((segment) => ({
    from: segment.origin?.iata_code ?? "",
    to: segment.destination?.iata_code ?? "",
    departAt: segment.departing_at ?? "",
    arriveAt: segment.arriving_at ?? "",
    carrier:
      segment.marketing_carrier?.iata_code ??
      segment.operating_carrier?.iata_code ??
      offer.owner?.iata_code ??
      undefined,
    flightNumber: segment.marketing_carrier_flight_number ?? undefined,
  }));

  const stopCount = (offer.slices ?? []).reduce((total, slice) => {
    const segmentCount = slice.segments?.length ?? 0;
    return total + Math.max(segmentCount - 1, 0);
  }, 0);

  return {
    id: offer.id,
    price: {
      amount: Number(offer.total_amount),
      currency: offer.total_currency,
    },
    stops: stopCount,
    durationMinutes: segments.reduce(
      (total, segment) => total + minutesBetween(segment.departing_at, segment.arriving_at),
      0
    ),
    validatingCarrier: offer.owner?.iata_code ?? offer.owner?.name ?? undefined,
    segments: mappedSegments,
  };
}

export class DuffelProvider implements TravelProvider {
  name = "duffel";

  private readonly fallback = new StubProvider();

  async searchFlights(params: FlightSearchParams): Promise<ProviderResult<FlightOption>> {
    const token = process.env.DUFFEL_ACCESS_TOKEN;

    if (!token) {
      throw new Error("Missing DUFFEL_ACCESS_TOKEN. Add your duffel_test_... token to .env.local.");
    }

    const response = await fetch(
      "https://api.duffel.com/air/offer_requests?return_offers=true&supplier_timeout=10000",
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Accept-Encoding": "gzip",
          "Content-Type": "application/json",
          "Duffel-Version": "v2",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          data: {
            cabin_class: cabinMap[params.cabin ?? "ECONOMY"],
            slices: buildSlices(params),
            passengers: Array.from({ length: params.adults ?? 1 }, () => ({ type: "adult" })),
          },
        }),
      }
    );

    const body = (await response.json().catch(() => null)) as DuffelOfferResponse | { errors?: unknown };

    if (!response.ok) {
      throw new Error(`Duffel flight search failed (${response.status}): ${JSON.stringify(body)}`);
    }

    const offers = "data" in body ? body.data?.offers ?? [] : [];

    return {
      meta: {
        provider: this.name,
        requestId: "data" in body ? body.data?.id : undefined,
        warnings: token.startsWith("duffel_test_")
          ? ["Duffel test mode: prices and schedules are sandbox data, not live inventory."]
          : undefined,
      },
      results: offers.slice(0, params.maxResults ?? 20).map(toFlightOption),
    };
  }

  async searchHotels(params: HotelSearchParams): Promise<ProviderResult<HotelOption>> {
    const result = await this.fallback.searchHotels(params);
    return {
      ...result,
      meta: {
        ...result.meta,
        warnings: ["Duffel is configured for flights only. Hotels are still stub data."],
      },
    };
  }

  async searchCars(params: CarSearchParams): Promise<ProviderResult<CarOption>> {
    const result = await this.fallback.searchCars(params);
    return {
      ...result,
      meta: {
        ...result.meta,
        warnings: ["Duffel is configured for flights only. Cars are still stub data."],
      },
    };
  }
}
