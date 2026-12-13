const pad = (n) => String(n).padStart(2, "0");

// ISO timestamp in the viewer's own timezone, e.g. 2026-12-13T16:14:00-06:00
export function toLocalIso(value) {
  const d = new Date(value);
  const offset = -d.getTimezoneOffset(); // minutes east of UTC
  const sign = offset >= 0 ? "+" : "-";
  const abs = Math.abs(offset);

  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` +
    `T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}` +
    `${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`
  );
}

// Readable time in the viewer's own timezone, e.g. Dec 13, 4:14 PM CST
export function formatLocal(date) {
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  });
}