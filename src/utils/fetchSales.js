const BASE_URL = import.meta.env.VITE_BASE_URL;

export async function fetchSales(countryFeature, params = {}) {
   if (!countryFeature) return { type: "FeatureCollection", features: [] };

   const iso = countryFeature.properties?.iso_a3 || countryFeature.id;
   if (!iso) return { type: "FeatureCollection", features: [] };

   try {
      // Build URL and append query params (country + optional startDate/endDate)
      const url = new URL("api/sales/locations", BASE_URL);
      url.searchParams.set("country", iso);
      if (params.startDate) url.searchParams.set("startDate", params.startDate);
      if (params.endDate) url.searchParams.set("endDate", params.endDate);

      const resp = await fetch(url.toString(), {
         headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
         },
         credentials: "include",
      });

      if (!resp.ok) {
         return { type: "FeatureCollection", features: [] };
      }

      const data = await resp.json();

      const features = (Array.isArray(data) ? data : [])
         .map((d) => {
            if (d.addressLongitude == null || d.addressLatitude == null) {
               return null;
            }
            return {
               type: "Feature",
               geometry: {
                  type: "Point",
                  coordinates: [d.addressLongitude, d.addressLatitude],
               },
               properties: {
                  address: `${d.addressStreet ? d.addressStreet + ", " : ""}${d.addressCity || ""
                     }`,
                  company: d.customerCompanyName,
                  amount: d.amount ?? 1,
                  salesOfferUuid: d.salesOfferUuid,
                  __raw: d,
               },
            };
         })
         .filter(Boolean);

      return {
         type: "FeatureCollection",
         features,
      };
   } catch (err) {
      console.error("fetchSales failed:", err);
      return { type: "FeatureCollection", features: [] };
   }
}
