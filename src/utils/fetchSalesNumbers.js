/**
 * Fetches sales numbers data from the backend API
 * Accepts optional params object: { startDate, endDate } where values are strings in ISO-like format (e.g. "2025-10-01T00:00:00")
 * Returns: object of { [ISO_A3]: number }
 */
const BASE_URL = import.meta.env.VITE_BASE_URL;
export async function fetchSalesNumbers(params = {}) {
   try {
      const url = new URL("api/sales/numbers", BASE_URL);
      const search = new URLSearchParams();
      if (params.startDate) search.append("startDate", params.startDate);
      if (params.endDate) search.append("endDate", params.endDate);
      url.search = search.toString();

      const resp = await fetch(url.toString(), {
         headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
         },
         credentials: "include",
      });

      if (!resp.ok) {
         console.error(
            "Failed to fetch sales numbers:",
            resp.status,
            resp.statusText
         );
         return {};
      }

      const data = await resp.json();

      if (typeof data !== "object" || data === null) {
         console.error("Invalid data format received for sales numbers");
         return {};
      }

      return data;
   } catch (err) {
      console.error("Error fetching sales numbers:", err);
      return {};
   }
}
