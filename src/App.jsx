import "./App.css";
import ViewReadingItem from "./components/RoomInfo.jsx";
import { useState, useEffect } from "react";
import { Line } from 'react-chartjs-2';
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
import { getReadings, getRooms, fmtTime } from "./lib/data.js";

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
  const [view, setView] = useState('SHOW ALL');
  const [readings, setReadings] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function load() {
      try {
        const [readingsData, roomsData] = await Promise.all([
          getReadings(),
          getRooms(),
        ]);
  
        setReadings(
          readingsData.map((r) => ({
            ...r,
            tempF: Number(r.tempF),
            rhPercent: Number(r.rhPercent),
          }))
        );
  
        setRooms([
          { id: 'all', room: 'SHOW ALL' },
          ...roomsData.filter((r) => r.room !== 'SHOW ALL'),
        ]);
      } catch (err) {
        setError(err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const switchView = (event) => {
    setView(event.target.value);
  }

  const filteredReadings = 
    view === 'SHOW ALL' ? readings : readings.filter((reading =>
      reading.room === view
    ))

  const data = filteredReadings.map(reading =>
    <ViewReadingItem
        key={reading.id}
        room={reading.room}
        tempF={reading.tempF}
        rhPercent={reading.rhPercent}
        timestamp={reading.timestamp}
    />
  )

  if (loading) return <p>Loading readings…</p>;
  if (error) return <p>Error loading data: {error.message}</p>;

  return (
    <div>
      <h2>SECS Room Condition Monitoring Dashboard</h2>

      <section className="room-view">
        <form>
          <p>Select a room to view readings:</p>
          <select value={view} onChange={switchView}>
            {rooms.map(room => (
              <option key={room.id} value={room.room}>
                {room.room}
              </option>
            ))}
          </select>
        </form>
      </section>
      <div className="main">
        <section className="charts"> 
          <Line 
            data={{
              labels: filteredReadings.map(reading => fmtTime(reading.timestamp)),
              datasets: [
                {
                  label: 'Temperature (°F)',
                  data: filteredReadings.map(reading => reading.tempF)
                },
              ]
            }}
          />
          <Line 
            data={{
              labels: filteredReadings.map(reading => fmtTime(reading.timestamp)),
              datasets: [
                {
                  label: 'Humidity (%)',
                  data: filteredReadings.map(reading => reading.rhPercent)
                },
              ]
            }}
          />
        </section>

        <section className="readings-table">
        <table className="table-header">
          <tbody>
            <tr>
              <td style={{border: "none", width: "40%"}}>Timestamp</td>
              <td style={{border: "none", width: "20%"}}>Location</td>
              <td style={{border: "none", width: "20%"}}>Temp (F)</td>
              <td style={{border: "none", width: "20%"}}>Humidity (%)</td>
            </tr>
          </tbody>
        </table>

          {data.toReversed()}
        </section>
      </div>
    </div>
  )
}