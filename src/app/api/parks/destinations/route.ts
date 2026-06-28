import { NextResponse } from "next/server";
import { getDestinations } from "@/lib/parks/themeParksApi";

export async function GET() {
  try {
    const destinations = await getDestinations();
    return NextResponse.json({ destinations });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unknown error" },
      { status: 502 }
    );
  }
}
