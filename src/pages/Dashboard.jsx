import ViewReadingItem from "../components/RoomInfo.jsx";
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
} from "chart.js";
import { fmtTime } from "../lib/data.js";
import { ThresholdChart } from "../components/ThresholdChart.jsx";
import { RoomSummary } from "../components/RoomStats.jsx";
import { StatusBar } from "../components/StatusBar.jsx";
import { UpdateFooter } from "../components/UpdateFooter.jsx";
import { TEMP_THRESHOLDS, HUMIDITY_THRESHOLDS } from "../lib/thresholds.js";
import { roomColor } from "../lib/roomColors.js";
import { buildSeries } from "../lib/chartSeries.js";
import { toLocalIso } from "../lib/localTime.js";
import { useReadings } from "../lib/useReadings.js";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

export default function Dashboard() {
  const [searchParams] = useSearchParams();
  // Start on the room passed in the URL (e.g. /?room=KC252), otherwise SHOW ALL
  const [view, setView] = useState(searchParams.get('room') || 'SHOW ALL');
  // Hours of data the charts show when a single room is selected
  const [period, setPeriod] = useState(24);
  const { readings, rooms: roomData, loading, refreshing, error, lastUpdated, refresh } = useReadings();

  // Export box state
  const [exportRange, setExportRange] = useState("24h");
  const [exportStart, setExportStart] = useState("");
  const [exportEnd, setExportEnd] = useState("");
  const [exportMessage, setExportMessage] = useState("");
  const [exportRoom, setExportRoom] = useState("SHOW ALL");
  const [exportOpen, setExportOpen] = useState(false);
  const navigate = useNavigate();

  // SHOW ALL goes first in the dropdowns
  const rooms = [
    { id: 'all', room: 'SHOW ALL' },
    ...roomData.filter((r) => r.room !== 'SHOW ALL'),
  ];

  const switchView = (event) => {
    setView(event.target.value);
  };

  // Filter readings based on selected room
  const filteredReadings =
    view === 'SHOW ALL' ? readings : readings.filter((reading =>
      reading.room === view
    ));

  // A single room's charts follow the selected period; SHOW ALL keeps all 30 days
  const chartReadings =
    view === 'SHOW ALL'
      ? filteredReadings
      : filteredReadings.filter(
          (reading) =>
            new Date(reading.timestamp).getTime() >=
            Date.now() - period * 60 * 60 * 1000
        );

  // One value per room for each 15-minute interval
  const { times, series } = buildSeries(chartReadings);
  const timeLabel = (ms) => fmtTime(new Date(ms).toISOString());
  const labels = times.map(timeLabel);

  const makeDataset = (room, values) => {
    const color = roomColor(room);
    return {
      label: room,
      data: values,
      borderColor: color,
      backgroundColor: color,
      pointBackgroundColor: color,
      pointRadius: 0.5,
    };
  };

  // One line per room for each chart
  const temperatureDatasets = Object.entries(series).map(
    ([room, s]) => makeDataset(room, s.tempF)
  );
  const humidityDatasets = Object.entries(series).map(
    ([room, s]) => makeDataset(room, s.rhPercent)
  );

  // Most recent reading for each room in the current view
  const latestByRoom = {};
  for (const reading of filteredReadings) {
    const current = latestByRoom[reading.room];
    if (!current || new Date(reading.timestamp) > new Date(current.timestamp)) {
      latestByRoom[reading.room] = reading;
    }
  }

  const tableReadings = Object.values(latestByRoom).sort((a, b) =>
    a.room.localeCompare(b.room)
  );

  const data = tableReadings.map(reading =>
    <ViewReadingItem
      key={reading.id}
      room={reading.room}
      tempF={reading.tempF}
      rhPercent={reading.rhPercent}
      timestamp={reading.timestamp}
    />
  );

  // Temperature chart options
  const temperatureOptions = {
    plugins: {
      title: {
        display: true,
        text: 'Temperature by Room'
      },
      tooltip: {
        callbacks: {
          title: (items) => {
            if (!items.length) return '';
            return timeLabel(times[items[0].dataIndex]);
          },
          label: (context) =>
            `${context.dataset.label}: ${context.parsed.y} °F`
        }
      }
    },
    scales: {
      x: {
        ticks: {
          maxTicksLimit: 8,
          maxRotation: 0,
        }
      },
      y: {
        title: {
          display: true,
          text: 'Temperature (°F)'
        }
      }
    }
  };

  // Humidity chart options
  const humidityOptions = {
    plugins: {
      title: {
        display: true,
        text: 'Humidity by Room'
      },
      tooltip: {
        callbacks: {
          title: (items) => {
            if (!items.length) return '';
            return timeLabel(times[items[0].dataIndex]);
          },
          label: (context) =>
            `${context.dataset.label}: ${context.parsed.y}%`
        }
      }
    },
    scales: {
      x: {
        ticks: {
          maxTicksLimit: 8,
          maxRotation: 0,
        }
      },
      y: {
        title: {
          display: true,
          text: 'Humidity (%)'
        }
      }
    }
  };

  // Current local time in the format datetime-local inputs use, e.g. 2026-12-13T15:57
  const pad = (n) => String(n).padStart(2, "0");
  const now = new Date();
  const nowLocal = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;

  // Download the readings for the selected view within the chosen time range
  const exportCsv = (event) => {
    event.preventDefault();

    const HOUR = 60 * 60 * 1000;
    const now = Date.now();
    let start = -Infinity;
    let end = Infinity;

    // Hours back from now for each preset option
    const presetHours = { "1h": 1, "6h": 6, "12h": 12, "24h": 24, "7d": 7 * 24, "30d": 30 * 24 };

    // Short range name used in the downloaded file name
    const fileLabels = {
      "1h": "lasthour",
      "6h": "last6hour",
      "12h": "last12hour",
      "24h": "last24hour",
      "7d": "last7day",
      "30d": "last30day",
      all: "all",
      range: "custom",
    };

    if (presetHours[exportRange]) {
      start = now - presetHours[exportRange] * HOUR;
    } else if (exportRange === "range") {
      start = new Date(exportStart).getTime();
      end = new Date(exportEnd).getTime();
      if (Number.isNaN(start) || Number.isNaN(end)) {
        setExportMessage("Choose a start and end time.");
        return;
      }
      if (start > end) {
        setExportMessage("Start must be before end.");
        return;
      }
    }

    // Export all rooms or just the room picked in the export box
    const roomReadings =
      exportRoom === "SHOW ALL"
        ? readings
        : readings.filter((r) => r.room === exportRoom);

    const rows = roomReadings
      .filter((r) => {
        const t = new Date(r.timestamp).getTime();
        return t >= start && t <= end;
      })
      .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

    if (rows.length === 0) {
      setExportMessage("No readings in that range.");
      return;
    }

    // Quote every field so commas in values can't break the columns
    const quote = (value) => `"${String(value).replace(/"/g, '""')}"`;
    const lines = [
      ["timestamp", "room", "tempF", "rhPercent"].join(","),
      ...rows.map((r) =>
        // Timestamps in the viewer's timezone, with its UTC offset, e.g. -06:00
        [toLocalIso(r.timestamp), r.room, r.tempF, r.rhPercent].map(quote).join(",")
      ),
    ];

    const blob = new Blob([lines.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    const roomPart = exportRoom === "SHOW ALL" ? "ALL" : exportRoom;
    // Local date of the export, e.g. 2026-12-09
    const today = new Date();
    const exportDate = [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, "0"),
      String(today.getDate()).padStart(2, "0"),
    ].join("-");
    link.download = `readings-${roomPart}-${fileLabels[exportRange]}-${exportDate}.csv`;
    link.click();
    URL.revokeObjectURL(url);

    setExportMessage(`Exported ${rows.length} readings.`);
  };

  return (
    <div>
      <h2>SECS Room Condition Monitoring Dashboard</h2>

      <StatusBar error={error} />

      <section className="room-view">
        <form>
          <p>
            <label htmlFor="room-view-select">Select a room to view readings:</label>
          </p>
          <select id="room-view-select" value={view} onChange={switchView}>
            {rooms.map(room => (
              <option key={room.id} value={room.room}>
                {room.room}
              </option>
            ))}
          </select>
          <br />
          {view === 'SHOW ALL' && (
            <button type="button" onClick={() => navigate('/details')}>
              View Details
            </button>
          )}
        </form>

        {view !== 'SHOW ALL' && (
          <div className="period-buttons" style={{ marginTop: "16px" }}>
            {[
              { hours: 24, label: "Last 24 Hours" },
              { hours: 168, label: "Last 7 Days" },
              { hours: 720, label: "Last 30 Days" },
            ].map((option) => {
              const selected = period === option.hours;
              return (
                <button
                  type="button"
                  key={option.hours}
                  onClick={() => setPeriod(option.hours)}
                  aria-pressed={selected}
                  className={selected ? "range-button active" : "range-button"}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        )}
      </section>

      <div className="main">
        <section className="charts">
          {labels.length === 0 ? (
            <p style={{ fontSize: "14px" }}>
              {loading
                ? "Loading charts…"
                : view === 'SHOW ALL'
                  ? "No readings in the last 30 days for this view."
                  : "No readings in this period for this room."}
            </p>
          ) : (
            <>
              {/* Temperature Chart */}
              <ThresholdChart
                data={{
                  labels: labels,
                  datasets: temperatureDatasets,
                }}
                options={temperatureOptions}
                {...TEMP_THRESHOLDS}
              />

              {/* Humidity Chart */}
              <ThresholdChart
                data={{
                  labels: labels,
                  datasets: humidityDatasets,
                }}
                options={humidityOptions}
                {...HUMIDITY_THRESHOLDS}
              />
            </>
          )}

        </section>

        <section className="readings-table">
          {view !== 'SHOW ALL' && (
            filteredReadings.length === 0 ? (
              <p>No readings for this room yet.</p>
            ) : (
              <RoomSummary readings={filteredReadings} />
            )
          )}
          {view === 'SHOW ALL' && (
            <>
          <p style={{ fontSize: "12px", margin: "0 0 4px", color: "#5E5A51" }}>
            Most recent reading for each room. View details for more data.
          </p>
          <table className="table-header">
            <tbody>
              <tr>
                <td style={{ border: "none", width: "40%" }}>Timestamp</td>
                <td style={{ border: "none", width: "20%" }}>Location</td>
                <td style={{ border: "none", width: "20%" }}>Temp (F)</td>
                <td style={{ border: "none", width: "20%" }}>Humidity (%)</td>
              </tr>
            </tbody>
          </table>

          {tableReadings.length === 0
            ? (!loading && <p>No readings yet.</p>)
            : data}
            </>
          )}
      {filteredReadings.length > 0 && (
        <div style={{ textAlign: "center", marginTop: "16px" }}>
          <button type="button" onClick={() => setExportOpen(true)}>
            Export as CSV
          </button>
        </div>
      )}

      {exportOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0, 0, 0, 0.3)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 10,
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="export-title"
            style={{
              backgroundColor: "#FFFBF5",
              color: "#5E5A51",
              padding: "16px",
              minWidth: "280px",
              textAlign: "center",
            }}
          >
            <h3 id="export-title" style={{ margin: "0 0 8px" }}>Export CSV</h3>

        <form
          onSubmit={exportCsv}
          style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "8px" }}
        >
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "center", gap: "8px" }}>
            <label htmlFor="export-room">Room: </label>
            <select
              id="export-room"
              value={exportRoom}
              onChange={(e) => {
                setExportRoom(e.target.value);
                setExportMessage("");
              }}
            >
              <option value="SHOW ALL">All rooms</option>
              {rooms
                .filter((r) => r.room !== "SHOW ALL")
                .map((r) => (
                  <option key={r.room} value={r.room}>
                    {r.room}
                  </option>
                ))}
            </select>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "center", gap: "8px" }}>
            <label htmlFor="export-range">Time range: </label>
            <select
              id="export-range"
              value={exportRange}
              onChange={(e) => {
                setExportRange(e.target.value);
                setExportMessage("");
              }}
            >
              <option value="1h">Last hour</option>
              <option value="6h">Last 6 hours</option>
              <option value="12h">Last 12 hours</option>
              <option value="24h">Last 24 hours</option>
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="all">All time</option>
              <option value="range">Custom range</option>
            </select>

          {exportRange === "range" && (
            <>
                <label htmlFor="export-start">Start: </label>
                <input
                  id="export-start"
                  max={nowLocal}
                  type="datetime-local"
                  value={exportStart}
                  onChange={(e) => setExportStart(e.target.value)}
                />
                <label htmlFor="export-end">End: </label>
                <input
                  id="export-end"
                  type="datetime-local"
                  value={exportEnd}
                  onChange={(e) => setExportEnd(e.target.value)}
                />
            </>
          )}
          </div>

          <div style={{ display: "flex", justifyContent: "center", gap: "8px" }}>
            <button type="submit" className="range-button">Export CSV</button>
            <button type="button" onClick={() => setExportOpen(false)}>
              Close
            </button>
          </div>

          {exportMessage && <span role="status">{exportMessage}</span>}
        </form>

          </section>
        </div>
      )}
        </section>
      </div>

      <UpdateFooter
        loading={loading}
        refreshing={refreshing}
        lastUpdated={lastUpdated}
        onRefresh={refresh}
      />
    </div>
  );
}