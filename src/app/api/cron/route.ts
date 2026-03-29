import { NextRequest, NextResponse } from "next/server";
import { setHvacMode, setTemperature } from "@/lib/ha";
import { getCurrentSlot, DEFAULT_SCHEDULE } from "@/lib/schedule";

// Called by Vercel Cron every 15 minutes
export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const slot = getCurrentSlot(DEFAULT_SCHEDULE);
  if (!slot) {
    return NextResponse.json({ message: "No active slot" });
  }

  await setHvacMode(slot.mode);
  if (slot.mode !== "off") {
    await setTemperature(slot.temperature);
  }

  return NextResponse.json({
    applied: { time: slot.time, mode: slot.mode, temperature: slot.temperature },
  });
}
