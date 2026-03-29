"use client";

import { useEffect, useState, useCallback } from "react";
import { type Schedule, type TimeSlot, type HvacMode, DEFAULT_SCHEDULE, getCurrentSlot } from "@/lib/schedule";

interface HvacStatus {
  mode: string;
  targetTemp: number | null;
  currentTemp: number | null;
  action: string | null;
}

const MODE_COLORS: Record<string, string> = {
  heat: "text-orange-400",
  cool: "text-blue-400",
  off: "text-gray-400",
  auto: "text-green-400",
};

const MODE_OPTIONS: HvacMode[] = ["heat", "cool", "auto", "off"];

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function Clock() {
  const [time, setTime] = useState("");
  useEffect(() => {
    const update = () => {
      const now = new Date();
      setTime(`${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`);
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, []);
  return <span>{time}</span>;
}

function StatusCard({
  status,
  onControl,
}: {
  status: HvacStatus | null;
  onControl: (mode: string, temp?: number) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [temp, setTemp] = useState<number>(70);

  useEffect(() => {
    if (status?.targetTemp) setTemp(status.targetTemp);
  }, [status?.targetTemp]);

  async function apply(mode: string, temperature?: number) {
    setLoading(true);
    await onControl(mode, temperature);
    setLoading(false);
  }

  if (!status) {
    return <div className="bg-gray-900 rounded-2xl p-6 animate-pulse h-48" />;
  }

  const modeColor = MODE_COLORS[status.mode] ?? "text-gray-400";

  return (
    <div className="bg-gray-900 rounded-2xl p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-300">Current Status</h2>
        <span className={`text-sm font-medium uppercase tracking-wide ${modeColor}`}>
          {status.action ?? status.mode}
        </span>
      </div>

      <div className="flex items-end gap-6">
        <div>
          <p className="text-xs text-gray-500 mb-1">Current Temp</p>
          <p className="text-4xl font-bold">
            {status.currentTemp !== null ? `${status.currentTemp}°F` : "—"}
          </p>
        </div>
        <div>
          <p className="text-xs text-gray-500 mb-1">Target</p>
          <p className="text-2xl font-semibold text-gray-300">
            {status.targetTemp !== null ? `${status.targetTemp}°F` : "—"}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3 pt-2 flex-wrap">
        <div className="flex gap-2 flex-wrap">
          {MODE_OPTIONS.map((m) => (
            <button
              key={m}
              onClick={() => apply(m)}
              disabled={loading}
              className={`px-3 py-1 rounded-lg text-sm font-medium border transition-colors
                ${
                  status.mode === m
                    ? "bg-indigo-600 border-indigo-500 text-white"
                    : "bg-gray-800 border-gray-700 text-gray-300 hover:bg-gray-700"
                }`}
            >
              {m}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 ml-auto">
          <button
            onClick={() => setTemp((t) => t - 1)}
            className="w-8 h-8 rounded-lg bg-gray-800 text-gray-300 hover:bg-gray-700 flex items-center justify-center text-lg"
          >
            −
          </button>
          <span className="w-12 text-center font-semibold">{temp}°F</span>
          <button
            onClick={() => setTemp((t) => t + 1)}
            className="w-8 h-8 rounded-lg bg-gray-800 text-gray-300 hover:bg-gray-700 flex items-center justify-center text-lg"
          >
            +
          </button>
          <button
            onClick={() => apply(status.mode, temp)}
            disabled={loading}
            className="px-3 py-1 rounded-lg bg-indigo-600 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
          >
            Set
          </button>
        </div>
      </div>
    </div>
  );
}

function SlotRow({
  slot,
  active,
  onChange,
  onDelete,
}: {
  slot: TimeSlot;
  active: boolean;
  onChange: (updated: TimeSlot) => void;
  onDelete: () => void;
}) {
  return (
    <div
      className={`flex items-center gap-3 py-2 border-b border-gray-800 last:border-0 ${
        active ? "pl-4 border-l-2 border-l-green-500" : "pl-4"
      }`}
    >
      <input
        type="checkbox"
        checked={slot.enabled}
        onChange={(e) => onChange({ ...slot, enabled: e.target.checked })}
        className="accent-indigo-500"
      />
      <input
        type="time"
        value={slot.time}
        onChange={(e) => onChange({ ...slot, time: e.target.value })}
        className="bg-gray-800 text-gray-100 rounded-lg px-2 py-1 text-sm w-24"
      />
      <select
        value={slot.mode}
        onChange={(e) => onChange({ ...slot, mode: e.target.value as HvacMode })}
        className="bg-gray-800 text-gray-100 rounded-lg px-2 py-1 text-sm"
      >
        {MODE_OPTIONS.map((m) => (
          <option key={m} value={m}>
            {m}
          </option>
        ))}
      </select>
      <div className="flex items-center gap-1 ml-auto">
        <button
          onClick={() => onChange({ ...slot, temperature: slot.temperature - 1 })}
          className="w-6 h-6 rounded bg-gray-800 text-gray-300 hover:bg-gray-700 text-sm flex items-center justify-center"
        >
          −
        </button>
        <span className="w-12 text-center text-sm">{slot.temperature}°F</span>
        <button
          onClick={() => onChange({ ...slot, temperature: slot.temperature + 1 })}
          className="w-6 h-6 rounded bg-gray-800 text-gray-300 hover:bg-gray-700 text-sm flex items-center justify-center"
        >
          +
        </button>
      </div>
      <button onClick={onDelete} className="text-red-500 hover:text-red-400 text-sm px-1">
        ✕
      </button>
    </div>
  );
}

function SchedulePanel({
  schedule,
  onChange,
}: {
  schedule: Schedule;
  onChange: (s: Schedule) => void;
}) {
  const activeSlot = getCurrentSlot(schedule);

  function updateSlot(day: keyof Schedule, index: number, updated: TimeSlot) {
    const slots = [...schedule[day]];
    slots[index] = updated;
    onChange({ ...schedule, [day]: slots });
  }

  function deleteSlot(day: keyof Schedule, index: number) {
    onChange({ ...schedule, [day]: schedule[day].filter((_, i) => i !== index) });
  }

  function addSlot(day: keyof Schedule) {
    onChange({
      ...schedule,
      [day]: [
        ...schedule[day],
        {
          id: `${day}-${Date.now()}`,
          time: "08:00",
          mode: "heat" as HvacMode,
          temperature: 70,
          enabled: true,
        },
      ],
    });
  }

  return (
    <div className="space-y-4">
      {(["weekday", "weekend"] as const).map((day) => (
        <div key={day} className="bg-gray-900 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-300 capitalize">{day}</h2>
            <button
              onClick={() => addSlot(day)}
              className="text-sm text-indigo-400 hover:text-indigo-300"
            >
              + Add slot
            </button>
          </div>
          {schedule[day].map((slot, i) => (
            <SlotRow
              key={slot.id}
              slot={slot}
              active={activeSlot?.id === slot.id}
              onChange={(updated) => updateSlot(day, i, updated)}
              onDelete={() => deleteSlot(day, i)}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

const STORAGE_KEY = "fhvac-schedule";

function loadSchedule(): Schedule {
  if (typeof window === "undefined") return DEFAULT_SCHEDULE;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : DEFAULT_SCHEDULE;
  } catch {
    return DEFAULT_SCHEDULE;
  }
}

export default function Home() {
  const [status, setStatus] = useState<HvacStatus | null>(null);
  const [schedule, setSchedule] = useState<Schedule>(DEFAULT_SCHEDULE);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setSchedule(loadSchedule());
  }, []);

  const fetchStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/hvac/status");
      const data = await res.json();
      setStatus(data);
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    fetchStatus();
    const id = setInterval(fetchStatus, 30_000);
    return () => clearInterval(id);
  }, [fetchStatus]);

  async function handleControl(mode: string, temperature?: number) {
    await fetch("/api/hvac/control", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode, temperature }),
    });
    await fetchStatus();
  }

  function saveSchedule(s: Schedule) {
    setSchedule(s);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <main className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">FHVAC Time Clock</h1>
        <span className="text-xl font-mono text-gray-400">
          <Clock />
        </span>
      </div>

      <StatusCard status={status} onControl={handleControl} />

      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wide">Schedule</h2>
        {saved && <span className="text-green-400 text-sm">Saved</span>}
      </div>

      <SchedulePanel schedule={schedule} onChange={saveSchedule} />

      <p className="text-xs text-gray-600 text-center">
        Schedule auto-applies every 15 min via Vercel Cron · Changes save to this browser
      </p>
    </main>
  );
}
