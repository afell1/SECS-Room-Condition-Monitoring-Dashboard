import { fmtTime } from "../lib/data.js";

export default function ViewReadingItem({ room, tempF, rhPercent, timestamp }) {
  return (
    <table className="table-item">
      <tbody>
        <tr>
          <td style={{ width: "40%" }}>{fmtTime(timestamp)}</td>
          <td style={{ width: "20%" }}>{room}</td>
          <td style={{ width: "20%" }}>{tempF.toFixed(1)}</td>
          <td style={{ width: "20%" }}>{rhPercent.toFixed(1)}</td>
        </tr>
      </tbody>
    </table>
  );
}