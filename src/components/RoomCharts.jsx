import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend } from "chart.js";
import { fmtTime } from "../lib/data.js";
import { ThresholdChart } from "./ThresholdChart.jsx";
import { TEMP_THRESHOLDS, HUMIDITY_THRESHOLDS } from "../lib/thresholds.js";
import { roomColor } from "../lib/roomColors.js";
import { buildSeries } from "../lib/chartSeries.js";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

export function RoomCharts({ readings = [], room }) {
  if (readings.length === 0) {
    return <p style={{ fontSize: "14px" }}>No readings in this period.</p>;
  }

  // One value per 15 minutes, per room
  const { times, series } = buildSeries(readings);
  const timeLabel = (ms) => fmtTime(new Date(ms).toISOString());
  const labels = times.map(timeLabel);

  // One line per room; show only the selected room
  const makeDatasets = (field) =>
    Object.keys(series)
      .filter((name) => room === "SHOW ALL" || name === room)
      .map((name) => {
        const color = roomColor(name);
        return {
          label: name,
          data: series[name][field],
          borderColor: color,
          backgroundColor: color,
          pointBackgroundColor: color,
          pointRadius: 0.5,
          spanGaps: false,
        };
      });

  const temperatureData = { labels, datasets: makeDatasets("tempF") };
  const humidityData = { labels, datasets: makeDatasets("rhPercent") };

  // One set of options per chart
  const makeOptions = (title) => ({
    interaction: { mode: "index", intersect: false },
    plugins: {
      title: { display: true, text: title },
      tooltip: {
        callbacks: {
          title: (items) => (items.length ? timeLabel(times[items[0].dataIndex]) : ""),
        },
      },
    },
    scales: {
      x: { ticks: { maxTicksLimit: 8, maxRotation: 0 } },
    },
  });

  const temperatureOptions = makeOptions("Temperature by Room");
  const humidityOptions = makeOptions("Humidity by Room");

  return (
    <div className="room-charts">
      <div className="chart-container">
        <ThresholdChart data={temperatureData} options={temperatureOptions} {...TEMP_THRESHOLDS} />
      </div>

      <div className="chart-container">
        <ThresholdChart data={humidityData} options={humidityOptions} {...HUMIDITY_THRESHOLDS} />
      </div>
    </div>
  );
}