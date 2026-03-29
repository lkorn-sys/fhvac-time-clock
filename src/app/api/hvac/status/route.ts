import { NextResponse } from "next/server";
import { getHvacStatus } from "@/lib/ha";

export async function GET() {
  try {
    const status = await getHvacStatus();
    return NextResponse.json(status);
  } catch (err) {
    console.error("Failed to fetch HVAC status:", err);
    return NextResponse.json({ error: "Failed to fetch status" }, { status: 500 });
  }
}
