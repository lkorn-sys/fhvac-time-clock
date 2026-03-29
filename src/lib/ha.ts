const HA_URL = process.env.HA_URL!;
const HA_TOKEN = process.env.HA_TOKEN!;
const CLIMATE_ENTITY = "climate.living_room";
const TEMP_SENSOR = "sensor.living_room_current_tempterature";

function headers() {
  return {
    Authorization: `Bearer ${HA_TOKEN}`,
    "Content-Type": "application/json",
  };
}

export interface HvacStatus {
  mode: string;
  targetTemp: number | null;
  currentTemp: number | null;
  action: string | null;
}

export async function getHvacStatus(): Promise<HvacStatus> {
  const [climateRes, sensorRes] = await Promise.all([
    fetch(`${HA_URL}/api/states/${CLIMATE_ENTITY}`, { headers: headers(), cache: "no-store" }),
    fetch(`${HA_URL}/api/states/${TEMP_SENSOR}`, { headers: headers(), cache: "no-store" }),
  ]);

  const climate = await climateRes.json();
  const sensor = await sensorRes.json();

  return {
    mode: climate.state,
    targetTemp: climate.attributes?.temperature ?? null,
    currentTemp: sensor.state ? parseFloat(sensor.state) : null,
    action: climate.attributes?.hvac_action ?? null,
  };
}

export async function setHvacMode(mode: string): Promise<void> {
  await fetch(`${HA_URL}/api/services/climate/set_hvac_mode`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ entity_id: CLIMATE_ENTITY, hvac_mode: mode }),
  });
}

export async function setTemperature(temperature: number): Promise<void> {
  await fetch(`${HA_URL}/api/services/climate/set_temperature`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ entity_id: CLIMATE_ENTITY, temperature }),
  });
}
