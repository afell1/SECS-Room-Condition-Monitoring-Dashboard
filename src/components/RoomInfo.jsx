import { fmtTime } from "../lib/data.js";

export default function ViewReadingItem({ room, tempF, rhPercent, timestamp }) {
  return (
    <div>
      <table className="table-item">
        <tbody>
          <tr>
            <td style={{ width: "40%" }}>{fmtTime(timestamp)}</td>
            <td style={{ width: "20%" }}>{room}</td>
            <td style={{ width: "20%" }}>{tempF}</td>
            <td style={{ width: "20%" }}>{rhPercent}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}