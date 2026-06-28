"use client";

import { useEffect, useMemo, useState } from "react";

type Park = { id: string; name: string };
type Destination = { id: string; name: string; parks: Park[] };

type LiveAttraction = {
  id: string;
  name: string;
  status: string;
  waitMinutes: number | null;
};

type ParkLiveData = {
  parkId: string;
  parkName: string;
  attractions: LiveAttraction[];
  fetchedAt: string;
};

const statusStyles: Record<string, string> = {
  OPERATING: "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300",
  DOWN: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300",
  CLOSED: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400",
  REFURBISHMENT: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
};

export default function ParksPlanPage() {
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [loadingDestinations, setLoadingDestinations] = useState(true);
  const [destinationId, setDestinationId] = useState("");
  const [parkId, setParkId] = useState("");

  const [live, setLive] = useState<ParkLiveData | null>(null);
  const [loadingLive, setLoadingLive] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/parks/destinations")
      .then((res) => res.json())
      .then((data) => {
        if (data.destinations) setDestinations(data.destinations);
        else setError(data.error || "Failed to load destinations");
      })
      .catch(() => setError("Failed to load destinations"))
      .finally(() => setLoadingDestinations(false));
  }, []);

  const selectedDestination = useMemo(
    () => destinations.find((d) => d.id === destinationId),
    [destinations, destinationId]
  );

  async function fetchLive(id: string) {
    setLoadingLive(true);
    setError("");
    try {
      const res = await fetch(`/api/parks/${id}/live`);
      const data = await res.json();
      if (res.ok) setLive(data);
      else setError(data.error || "Failed to load wait times");
    } catch {
      setError("Failed to load wait times");
    } finally {
      setLoadingLive(false);
    }
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (parkId) fetchLive(parkId);
  }

  const operating = live?.attractions.filter((a) => a.waitMinutes !== null) ?? [];
  const others = live?.attractions.filter((a) => a.waitMinutes === null) ?? [];

  return (
    <div className="min-h-[calc(100vh-64px)] bg-white dark:bg-[#2a3654]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <a
          href="/"
          className="text-sm text-[#1F2A44] dark:text-[#FAF4EF] hover:text-[#FFB957] transition-colors"
        >
          &larr; Back home
        </a>

        <h1 className="mt-3 font-serif text-3xl md:text-4xl font-bold text-[#1F2A44] dark:text-[#FAF4EF]">
          Live Park Wait Times
        </h1>
        <p className="mt-2 text-[#2B2B2B] dark:text-[#E5E5E5]">
          Pick a resort and park to see real-time ride wait times, powered by ThemeParks.wiki.
        </p>

        <form
          onSubmit={onSubmit}
          className="mt-6 rounded-2xl border border-[#E5E5E5] dark:border-white/10 bg-white/80 dark:bg-white/5 backdrop-blur p-5 md:p-6 shadow-sm space-y-5"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#1F2A44] dark:text-[#FAF4EF]">
                Destination
              </label>
              <select
                value={destinationId}
                onChange={(e) => {
                  setDestinationId(e.target.value);
                  setParkId("");
                  setLive(null);
                }}
                className="mt-1 input-magical"
                disabled={loadingDestinations}
              >
                <option value="">
                  {loadingDestinations ? "Loading destinations..." : "Choose a destination..."}
                </option>
                {destinations.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#1F2A44] dark:text-[#FAF4EF]">
                Park
              </label>
              <select
                value={parkId}
                onChange={(e) => setParkId(e.target.value)}
                className="mt-1 input-magical"
                disabled={!selectedDestination}
              >
                <option value="">Choose a park...</option>
                {selectedDestination?.parks.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={!parkId || loadingLive}
            className={`px-6 py-3 rounded-full font-semibold shadow-lg transition ${
              parkId && !loadingLive
                ? "bg-[#FFB957] text-[#1F2A44] hover:scale-[1.02]"
                : "bg-[#E5E5E5] text-[#777] cursor-not-allowed"
            }`}
          >
            {loadingLive ? "Checking..." : "Check Wait Times"}
          </button>
        </form>

        {error && (
          <div className="mt-6 rounded-2xl border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-900/20 p-4 text-red-700 dark:text-red-300 text-sm">
            {error}
          </div>
        )}

        {live && (
          <div className="mt-6 rounded-2xl border border-[#E5E5E5] dark:border-white/10 p-6">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2 className="font-serif text-xl font-bold text-[#1F2A44] dark:text-[#FAF4EF]">
                {live.parkName}
              </h2>
              <button
                onClick={() => fetchLive(live.parkId)}
                disabled={loadingLive}
                className="text-sm text-[#1F2A44] dark:text-[#FFB957] hover:underline disabled:opacity-50"
              >
                Refresh
              </button>
            </div>
            <p className="text-xs text-[#777] dark:text-[#BDBDBD] mt-1">
              Updated {new Date(live.fetchedAt).toLocaleTimeString()}
            </p>

            {operating.length === 0 && others.length === 0 ? (
              <p className="mt-4 text-[#2B2B2B] dark:text-[#E5E5E5]">
                No live attraction data right now. The park may be closed.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-[#E5E5E5] dark:divide-white/10">
                {[...operating, ...others].map((a) => (
                  <li key={a.id} className="py-3 flex items-center justify-between gap-3">
                    <span className="text-[#2B2B2B] dark:text-[#E5E5E5]">{a.name}</span>
                    <span className="flex items-center gap-2 shrink-0">
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full ${
                          statusStyles[a.status] ?? statusStyles.CLOSED
                        }`}
                      >
                        {a.status}
                      </span>
                      {a.waitMinutes !== null && (
                        <span className="font-semibold text-[#1F2A44] dark:text-[#FFB957] tabular-nums w-16 text-right">
                          {a.waitMinutes} min
                        </span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
