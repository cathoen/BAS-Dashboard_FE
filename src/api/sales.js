// Simple API helper to fetch sales offer locations from backend.
// Adjust BASE_URL if your API is served from a different origin.
const BASE_URL = import.meta.env.VITE_BASE_URL;

export async function fetchSalesOffers() {
   const url = `${BASE_URL}/sales/locations`;
   const res = await fetch(url, {
      headers: {
         "Content-Type": "application/json",
         "Authorization": `Bearer ${token}`,
      },
   });
   if (!res.ok) {
      const text = await res.text();
      throw new Error(`Failed to fetch sales offers: ${res.status} ${text}`);
   }
   return res.json(); // expects array of SalesOfferLocationProjection objects
}
