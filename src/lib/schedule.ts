export type HvacMode = "heat" | "cool" | "off" | "auto";
export type DayType = "weekday" | "weekend";

export interface TimeSlot {
  id: string;
  time: string; // "HH:MM" 24-hour
  mode: HvacMode;
  temperature: number;
  enabled: boolean;
}

export interface Schedule {
  weekday: TimeSlot[];
  weekend: TimeSlot[];
}

export const DEFAULT_SCHEDULE: Schedule = {
  weekday: [
    { id: "wd-1", time: "06:30", mode: "heat", temperature: 70, enabled: true },
    { id: "wd-2", time: "08:00", mode: "off", temperature: 68, enabled: true },
    { id: "wd-3", time: "17:00", mode: "heat", temperature: 70, enabled: true },
    { id: "wd-4", time: "22:00", mode: "off", temperature: 65, enabled: true },
  ],
  weekend: [
    { id: "we-1", time: "08:00", mode: "heat", temperature: 70, enabled: true },
    { id: "we-2", time: "23:00", mode: "off", temperature: 65, enabled: true },
  ],
};

export function getCurrentSlot(schedule: Schedule): TimeSlot | null {
  const now = new Date();
  const day = now.getDay();
  const isWeekend = day === 0 || day === 6;
  const slots = isWeekend ? schedule.weekend : schedule.weekday;

  const enabledSlots = slots.filter((s) => s.enabled);
  if (enabledSlots.length === 0) return null;

  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  // Find the last slot that has passed
  let current: TimeSlot | null = null;
  for (const slot of enabledSlots) {
    const [h, m] = slot.time.split(":").map(Number);
    const slotMinutes = h * 60 + m;
    if (slotMinutes <= nowMinutes) {
      current = slot;
    }
  }

  // If no slot has passed today, use the last slot from yesterday (wrap around)
  if (!current) {
    current = enabledSlots[enabledSlots.length - 1];
  }

  return current;
}
