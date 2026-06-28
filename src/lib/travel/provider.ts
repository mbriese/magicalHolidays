import type { TravelProvider } from "./types";
import { StubProvider } from "./stubProvider";
import { DuffelProvider } from "./duffelProvider";

export function getTravelProvider(): TravelProvider {
  const provider = process.env.TRAVEL_PROVIDER?.toLowerCase() ?? "stub";

  switch (provider) {
    case "stub":
      return new StubProvider();
    case "duffel":
      return new DuffelProvider();
    default:
      return new StubProvider();
  }
}
