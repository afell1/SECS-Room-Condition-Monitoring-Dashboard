import { Line } from "react-chartjs-2";
import { Chart as ChartJS, Filler } from "chart.js";

// Filler draws the target range
ChartJS.register(Filler);

const BAND_COLOR = "rgba(144, 210, 144, 0.25)";
const ALERT_COLOR = "#8A8478";

// Line chart with a shaded target range and dashed alert lines.
export function ThresholdChart({
  data,
  options,
  comfortMin,
  comfortMax,
  alertMin,
  alertMax,
}) {
  const constant = (value) => Array(data.labels.length).fill(value);

  const hidden = (label, value, extra) => ({
    label,
    data: constant(value),
    borderWidth: 0,
    pointRadius: 0,
    ...extra,
  });

  const alert = (label, value) => ({
    label,
    data: constant(value),
    borderColor: ALERT_COLOR,
    borderWidth: 1,
    borderDash: [4, 4],
    pointRadius: 0,
  });

  const rangeDatasets = [
    hidden("_comfort-min", comfortMin),
    hidden("_comfort-max", comfortMax, { fill: "-1", backgroundColor: BAND_COLOR }),
    alert("_alert-min", alertMin),
    alert("_alert-max", alertMax),
  ];

  const chartData = {
    labels: data.labels,
    datasets: [...rangeDatasets, ...data.datasets],
  };

  const chartOptions = {
    ...options,
    animation: false,
    plugins: {
      ...options.plugins,
      legend: {
        ...options.plugins?.legend,
        labels: {
          filter: (item) => !item.text.startsWith("_"),
        },
      },
      tooltip: {
        ...options.plugins?.tooltip,
        filter: (item) => !item.dataset.label.startsWith("_"),
      },
    },
  };

  return <Line data={chartData} options={chartOptions} />;
}