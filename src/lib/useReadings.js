import { useCallback, useEffect, useState } from "react";
import { getReadings, getRooms } from "./data.js";

// Loads readings and rooms, and provides a refresh function
export function useReadings() {
  const [readings, setReadings] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      const [readingData, roomData] = await Promise.all([
        getReadings(),
        getRooms(),
      ]);

      setReadings(
        readingData.map((r) => ({
          ...r,
          tempF: Number(r.tempF),
          rhPercent: Number(r.rhPercent),
        }))
      );
      setRooms(roomData);
      setError(null);
      setLastUpdated(new Date());
    } catch (err) {
      setError(err?.message ?? String(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { readings, rooms, loading, refreshing, error, lastUpdated, refresh: load };
}