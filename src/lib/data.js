
import { supabase } from "./supabaseClient";

export const fmtTime = (ts) =>
  new Date(ts).toLocaleString("en-US", {
    timeZone: "America/Chicago",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    timeZoneName: "short",
  });

export async function getReadings() {
  const thirtyDaysAgo = new Date(
    Date.now() - 30 * 24 * 60 * 60 * 1000
  ).toISOString();

  let allReadings = [];
  let start = 0;
  const pageSize = 1000;

  while (true) {
    const { data, error } = await supabase
      .from("readings_with_room")
      .select("reading_id, timestamp, room_name, temp_f, humidity_percent")
      .gte("timestamp", thirtyDaysAgo)
      .order("timestamp", { ascending: false })
      .order("reading_id", { ascending: false })
      .range(start, start + pageSize - 1);

    if (error) throw error;

    allReadings = [...allReadings, ...data];

    if (data.length < pageSize) {
      break;
    }

    start += pageSize;
  }

  return allReadings.reverse().map((r) => ({
    id: r.reading_id,
    timestamp: r.timestamp,
    room: r.room_name,
    tempF: r.temp_f,
    rhPercent: r.humidity_percent,
  }));
}

export async function getRooms() {
  const { data, error } = await supabase
    .from("rooms")
    .select("room_id, room_name")
    .order("room_name");

  if (error) throw error;

  return data.map((r) => ({
    id: r.room_id,
    room: r.room_name
  }));
}
