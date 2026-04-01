import { useState, useEffect } from "react";

/**
 * Custom hook for fetching and managing real-time country data.
 *
 * @param {string} apiUrl - The endpoint that returns country-level data.
 * @param {number} refreshInterval - How often to re-fetch (ms). Default: 5 min.
 * @returns {{ data: Object, loading: boolean, error: Error|null }}
 *
 * Expected API response example:
 * [
 *   { iso_a3: "ITA", value: 0.8 },
 *   { iso_a3: "FRA", value: 0.6 },
 *   { iso_a3: "DEU", value: 0.3 }
 * ]
 */
export default function useCountryData(apiUrl, refreshInterval = 300000) {
  const [data, setData] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Function to fetch and normalize data
  const fetchData = async () => {
    try {
      setLoading(true);
      const response = await fetch(apiUrl);
      if (!response.ok) throw new Error(`API error: ${response.status}`);
      const json = await response.json();

      // Transform array → dictionary { ITA: 0.8, FRA: 0.6, ... }
      const formatted = {};
      for (const entry of json) {
        if (entry.iso_a3 && typeof entry.value === "number") {
          formatted[entry.iso_a3.toUpperCase()] = entry.value;
        }
      }

      setData(formatted);
      setError(null);
    } catch (err) {
      console.error("Error fetching country data:", err);
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch on mount + at intervals
  useEffect(() => {
    fetchData();
    if (refreshInterval > 0) {
      const interval = setInterval(fetchData, refreshInterval);
      return () => clearInterval(interval);
    }
  }, [apiUrl, refreshInterval]);

  return { data, loading, error };
}
