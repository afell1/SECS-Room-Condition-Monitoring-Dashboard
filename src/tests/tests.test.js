import { describe, it, expect } from "vitest";
import { buildSeries } from "../lib/chartSeries.js";
import { toLocalIso } from "../lib/localTime.js";
import { roomColor } from "../lib/roomColors.js";

describe("buildSeries", () => {
  it("averages two readings that fall in the same 15-minute bucket", () => {
    // Arrange: two KC243 readings, 7 minutes apart, in one bucket
    const readings = [
      { room: "KC243", timestamp: "2026-12-13T16:00:00Z", tempF: 70, rhPercent: 40 },
      { room: "KC243", timestamp: "2026-12-13T16:07:00Z", tempF: 72, rhPercent: 50 },
    ];

    // Act
    const { times, series } = buildSeries(readings);

    // Assert: one bucket, with the averages of both readings
    expect(times).toHaveLength(1);
    expect(series.KC243.tempF).toEqual([71]);
    expect(series.KC243.rhPercent).toEqual([45]);
  });

  it("puts null in a bucket where a room has no reading", () => {
    // Arrange: KC243 reads at 16:00, KC252 reads at 16:15 (a different bucket)
    const readings = [
      { room: "KC243", timestamp: "2026-12-13T16:00:00Z", tempF: 70, rhPercent: 40 },
      { room: "KC252", timestamp: "2026-12-13T16:15:00Z", tempF: 75, rhPercent: 35 },
    ];

    // Act
    const { times, series } = buildSeries(readings);

    // Assert: each room has a gap in the bucket where it didn't read
    expect(times).toHaveLength(2);
    expect(series.KC243.tempF).toEqual([70, null]);
    expect(series.KC252.tempF).toEqual([null, 75]);
  });

  it("skips a reading whose timestamp cannot be parsed", () => {
    // Arrange: one reading with a bad timestamp
    const readings = [
      { room: "KC243", timestamp: "not a date", tempF: 70, rhPercent: 40 },
    ];

    // Act
    const { times, series } = buildSeries(readings);

    // Assert: nothing is charted, so the bad data can't break the chart
    expect(times).toEqual([]);
    expect(series).toEqual({});
  });
});

describe("toLocalIso", () => {
  it("writes a timestamp with a UTC offset that points to the same moment", () => {
    // Arrange
    const iso = "2026-12-13T16:14:00Z";

    // Act
    const local = toLocalIso(iso);

    // Assert: the format is right, and it parses back to the same time
    expect(local).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2}$/);
    expect(new Date(local).getTime()).toBe(new Date(iso).getTime());
  });
});

describe("roomColor", () => {
  it("returns the room's assigned color", () => {
    // Arrange: a room that has a color in the shared list
    // Act
    const color = roomColor("KC243");

    // Assert
    expect(color).toBe("#46827C");
  });

  it("returns the gray default for a room that is not in the list", () => {
    // Arrange: a room name that is not in the shared list
    // Act
    const color = roomColor("UNKNOWN");

    // Assert: the chart still gets a color instead of undefined
    expect(color).toBe("rgb(100, 100, 100)");
  });
});