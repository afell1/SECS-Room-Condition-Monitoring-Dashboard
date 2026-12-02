import { supabase } from "./supabaseClient"; // keep your existing import path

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
  const { data, error } = await supabase
    .from("readings_with_room")
    .select("reading_id, timestamp, room_name, temp_f, humidity_percent")
    .order("timestamp", { ascending: false })
    .limit(50);

  if (error) throw error;

  return data.reverse().map((r) => ({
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

  return data.map((r) => ({ id: r.room_id, room: r.room_name }));
}