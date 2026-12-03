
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

  // Assign a color to each room
  const roomColors = {
    KC243: '#46827C',
    KC267: '#42344F',
    KC269: '#375738',
    KC252: '#825F46',
    KCTEST: '#59183F',
  };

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
  };

  // Filter readings based on selected room
  const filteredReadings =
    view === 'SHOW ALL' ? readings : readings.filter((reading =>
      reading.room === view
    ));

  // Get readings from the past 30 days for charts
  const thirtyDaysAgo = Date.now() - (30 * 24 * 60 * 60 * 1000);

  const chartReadings = filteredReadings.filter(reading =>
    new Date(reading.timestamp).getTime() >= thirtyDaysAgo
  );

  // Group chart readings by room
  const readingsByRoom = chartReadings.reduce((groups, reading) => {
    if (!groups[reading.room]) {
      groups[reading.room] = [];
    }

    groups[reading.room].push(reading);
    return groups;
  }, {});

  // Get all unique timestamps and sort chronologically
  const timestamps = [...new Set(
    chartReadings.map(reading => reading.timestamp)
  )].sort((a, b) => new Date(a) - new Date(b));

  // Format timestamps for chart labels
  const labels = timestamps.map(timestamp => fmtTime(timestamp));

  // Create temperature datasets (one line per room)
  const temperatureDatasets = Object.entries(readingsByRoom).map(
    ([room, roomReadings]) => ({
      label: room,
      data: timestamps.map(timestamp => {
        const reading = roomReadings.find(r =>
          r.timestamp === timestamp
        );

        return reading ? reading.tempF : null;
      }),
      borderColor: roomColors[room] || 'rgb(100, 100, 100)',
      backgroundColor: roomColors[room] || 'rgb(100, 100, 100)',
      pointBackgroundColor: roomColors[room] || 'rgb(100, 100, 100)',
      showLine: true,
      tension: 0,
      pointRadius: 0.5,
    })
  );

  // Create humidity datasets (one line per room)
  const humidityDatasets = Object.entries(readingsByRoom).map(
    ([room, roomReadings]) => ({
      label: room,
      data: timestamps.map(timestamp => {
        const reading = roomReadings.find(r =>
          r.timestamp === timestamp
        );

        return reading ? reading.rhPercent : null;
      }),
      borderColor: roomColors[room] || 'rgb(100, 100, 100)',
      backgroundColor: roomColors[room] || 'rgb(100, 100, 100)',
      pointBackgroundColor: roomColors[room] || 'rgb(100, 100, 100)',
      showLine: true,
      tension: 0,
      pointRadius: 0.5,
    })
  );

  // Show only the 50 most recent readings in the table
  const tableReadings = [...filteredReadings]
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .slice(0, 50);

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
    responsive: true,
    spanGaps: false,
    plugins: {
      title: {
        display: true,
        text: 'Temperature by Room'
      },
      legend: {
        display: true
      },
      tooltip: {
        callbacks: {
          title: (items) => {
            if (!items.length) return '';
            return fmtTime(timestamps[items[0].dataIndex]);
          },
          label: (context) =>
            `${context.dataset.label}: ${context.parsed.y} °F`
        }
      }
    },
    scales: {
      x: {
        ticks: {
          autoSkip: true,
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
    responsive: true,
    spanGaps: false,
    plugins: {
      title: {
        display: true,
        text: 'Humidity by Room'
      },
      legend: {
        display: true
      },
      tooltip: {
        callbacks: {
          title: (items) => {
            if (!items.length) return '';
            return fmtTime(timestamps[items[0].dataIndex]);
          },
          label: (context) =>
            `${context.dataset.label}: ${context.parsed.y}%`
        }
      }
    },
    scales: {
      x: {
        ticks: {
          autoSkip: true,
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

          {/* Temperature Chart */}
          <Line
            data={{
              labels: labels,
              datasets: temperatureDatasets,
            }}
            options={temperatureOptions}
          />

          {/* Humidity Chart */}
          <Line
            data={{
              labels: labels,
              datasets: humidityDatasets,
            }}
            options={humidityOptions}
          />

        </section>

        <section className="readings-table">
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

          {data}
        </section>
      </div>
    </div>
  );
}