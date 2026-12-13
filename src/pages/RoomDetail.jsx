import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { RoomCharts } from "../components/RoomCharts.jsx";
import { RoomSummary } from "../components/RoomStats.jsx";
import { StatusBar } from "../components/StatusBar.jsx";
import { UpdateFooter } from "../components/UpdateFooter.jsx";
import { useReadings } from "../lib/useReadings.js";

// Summaries and averages for all rooms
export default function RoomDetail() {
  const navigate = useNavigate();

  const { readings, rooms, loading, refreshing, error, lastUpdated, refresh } = useReadings();
  const [period, setPeriod] = useState(24);

  // Keep readings within the selected period
  const cutoffTime = Date.now() - period * 60 * 60 * 1000;
  const filteredReadings = readings.filter(
    (reading) => new Date(reading.timestamp).getTime() >= cutoffTime
  );

  // Average temperature and humidity for each room
  const roomNames = [...new Set(filteredReadings.map((r) => r.room))];
  const roomAverages = roomNames.map((name) => {
    const rows = filteredReadings.filter((r) => r.room === name);
    const avg = (key) =>
      rows.reduce((sum, r) => sum + r[key], 0) / rows.length;
    return { name, temp: avg("tempF"), humidity: avg("rhPercent") };
  });

  // Room dropdown: "all" first, then each room
  const roomOptions = rooms.filter((r) => r.room !== "SHOW ALL");

  return (
    <div>
      <h2>All Rooms Details</h2>

      <StatusBar error={error} />

      <section className="room-view">
        <form>
          <p>
            <label htmlFor="room-detail-select">Select a room to view readings:</label>
          </p>
          <select
            id="room-detail-select"
            value="all"
            onChange={(e) =>
              navigate(
                e.target.value === "all"
                  ? "/"
                  : `/?room=${e.target.value}`
              )
            }
          >
            <option value="all">SHOW ALL</option>
            {roomOptions.map((room) => (
              <option key={room.room} value={room.room}>
                {room.room}
              </option>
            ))}
          </select>
        </form>

        <button type="button" onClick={() => navigate("/")}>
          View General
        </button>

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
      </section>

      <div className="main">
        <section className="charts">
          {loading ? (
            <p style={{ fontSize: "14px" }}>Loading charts…</p>
          ) : (
            <RoomCharts readings={filteredReadings} room="SHOW ALL" />
          )}
        </section>

        <div className="readings-table">
          {!loading && readings.length === 0 ? (
            <p>No readings yet.</p>
          ) : (
            <RoomSummary readings={readings} showLatest={false} />
          )}

          <section>
            <table className="table-header" style={{ width: "100%", tableLayout: "fixed" }}>
              <tbody>
                <tr>
                  <td style={{ border: "none", width: "30%" }}>Room</td>
                  <td style={{ border: "none", width: "30%" }}>Avg Temp (F)</td>
                  <td style={{ border: "none", width: "30%" }}>Avg Humidity (%)</td>
                </tr>
              </tbody>
            </table>

            {roomAverages.length === 0 && !loading && (
              <p>No readings in this period.</p>
            )}

            {roomAverages.map((a) => (
              <table className="table-item" style={{ width: "100%", tableLayout: "fixed" }} key={a.name}>
                <tbody>
                  <tr>
                    <td style={{ width: "30%" }}>{a.name}</td>
                    <td style={{ width: "30%" }}>{a.temp.toFixed(1)}</td>
                    <td style={{ width: "30%" }}>{a.humidity.toFixed(1)}</td>
                  </tr>
                </tbody>
              </table>
            ))}
          </section>
        </div>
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