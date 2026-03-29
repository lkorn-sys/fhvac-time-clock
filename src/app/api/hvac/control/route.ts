import { NextRequest, NextResponse } from "next/server";
import { setHvacMode, setTemperature } from "@/lib/ha";

export async function POST(req: NextRequest) {
  try {
    const { mode, temperature } = await req.json();

    if (mode) await setHvacMode(mode);
    if (temperature !== undefined) await setTemperature(temperature);

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Failed to control HVAC:", err);
    return NextResponse.json({ error: "Failed to control HVAC" }, { status: 500 });
  }
}
