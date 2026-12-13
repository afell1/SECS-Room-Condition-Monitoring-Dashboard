import { fmtTime } from "../lib/data.js";

const PERIODS = [
  { label: "Last 24 Hours", hours: 24 },
  { label: "Last 7 Days", hours: 7 * 24 },
  { label: "Last 30 Days", hours: 30 * 24 },
];

// Same width on every table so all rows line up with the header
const fixedWidth = { width: "100%", tableLayout: "fixed" };
const headerCell = (width) => ({ border: "none", width });
const cell = (width) => ({ width });

const format = (value) => (value === null ? "—" : value.toFixed(1));

// Average of a list of numbers, or null if the list is empty
function average(values) {
  if (values.length === 0) return null;
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

// Readings with their count, averages, and high/low values
function summarize(readings, hours) {
  const cutoff = Date.now() - hours * 60 * 60 * 1000;
  const inPeriod = readings.filter(
    (r) => new Date(r.timestamp).getTime() >= cutoff
  );
  const temps = inPeriod.map((r) => r.tempF).filter(Number.isFinite);
  const humidities = inPeriod.map((r) => r.rhPercent).filter(Number.isFinite);

  return {
    count: inPeriod.length,
    avgTemp: average(temps),
    avgHumidity: average(humidities),
    highTemp: temps.length ? Math.max(...temps) : null,
    lowTemp: temps.length ? Math.min(...temps) : null,
    highHumidity: humidities.length ? Math.max(...humidities) : null,
    lowHumidity: humidities.length ? Math.min(...humidities) : null,
  };
}

// Summary tables for a room's readings
export function RoomSummary({ readings, showLatest = true }) {
  const latest = [...readings].sort(
    (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
  )[0];

  const summaries = PERIODS.map((p) => ({
    label: p.label,
    ...summarize(readings, p.hours),
  }));

  return (
    <section>
      {showLatest && (
        <p>
          {latest
            ? `Most recent reading: ${fmtTime(latest.timestamp)}, ${latest.tempF} °F, ${latest.rhPercent}% humidity`
            : "Most recent reading: none"}
        </p>
      )}

      <table className="table-header" style={fixedWidth}>
        <tbody>
          <tr>
            <td style={headerCell("25%")}>Period</td>
            <td style={headerCell("25%")}>Readings</td>
            <td style={headerCell("25%")}>Avg Temp (F)</td>
            <td style={headerCell("25%")}>Avg Humidity (%)</td>
          </tr>
        </tbody>
      </table>

      {summaries.map((s) => (
        <table className="table-item" style={fixedWidth} key={s.label}>
          <tbody>
            <tr>
              <td style={cell("25%")}>{s.label}</td>
              <td style={cell("25%")}>{s.count}</td>
              <td style={cell("25%")}>{format(s.avgTemp)}</td>
              <td style={cell("25%")}>{format(s.avgHumidity)}</td>
            </tr>
          </tbody>
        </table>
      ))}

      <table className="table-header" style={{ ...fixedWidth, marginTop: "16px" }}>
        <tbody>
          <tr>
            <td style={headerCell("22%")}>Period</td>
            <td style={headerCell("19.5%")}>High °F</td>
            <td style={headerCell("19.5%")}>Low °F</td>
            <td style={headerCell("19.5%")}>High %</td>
            <td style={headerCell("19.5%")}>Low %</td>
          </tr>
        </tbody>
      </table>

      {summaries.map((s) => (
        <table className="table-item" style={fixedWidth} key={s.label}>
          <tbody>
            <tr>
              <td style={cell("22%")}>{s.label}</td>
              <td style={cell("19.5%")}>{format(s.highTemp)}</td>
              <td style={cell("19.5%")}>{format(s.lowTemp)}</td>
              <td style={cell("19.5%")}>{format(s.highHumidity)}</td>
              <td style={cell("19.5%")}>{format(s.lowHumidity)}</td>
            </tr>
          </tbody>
        </table>
      ))}
    </section>
  );
}