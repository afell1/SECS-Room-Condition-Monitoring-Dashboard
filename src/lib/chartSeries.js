const FIFTEEN_MINUTES = 15 * 60 * 1000;

// Average each room's readings into 15-minute intervals
// Null where the room has no reading
export function buildSeries(readings) {
  const sums = new Map(); 
  const bucketSet = new Set();
  const roomSet = new Set();

  for (const reading of readings) {
    const ms = new Date(reading.timestamp).getTime();
    if (Number.isNaN(ms)) continue;

    const bucket = Math.floor(ms / FIFTEEN_MINUTES) * FIFTEEN_MINUTES;
    const key = `${reading.room}|${bucket}`;

    let entry = sums.get(key);
    if (!entry) {
      entry = { temp: 0, rh: 0, count: 0 };
      sums.set(key, entry);
    }
    entry.temp += reading.tempF;
    entry.rh += reading.rhPercent;
    entry.count += 1;

    bucketSet.add(bucket);
    roomSet.add(reading.room);
  }

  const times = [...bucketSet].sort((a, b) => a - b);
  const rooms = [...roomSet].sort();
  const round = (n) => Math.round(n * 10) / 10;

  const series = {};
  for (const room of rooms) {
    const cells = times.map((t) => sums.get(`${room}|${t}`));
    series[room] = {
      tempF: cells.map((e) => (e ? round(e.temp / e.count) : null)),
      rhPercent: cells.map((e) => (e ? round(e.rh / e.count) : null)),
    };
  }

  return { times, series };
}