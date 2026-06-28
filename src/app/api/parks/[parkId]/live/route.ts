import { NextResponse } from "next/server";
import { getParkLive } from "@/lib/parks/themeParksApi";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ parkId: string }> }
) {
  try {
    const { parkId } = await params;
    const live = await getParkLive(parkId);
    return NextResponse.json(live);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unknown error" },
      { status: 502 }
    );
  }
}
