
//for later improvement so we keep the apis separated from the pages

// import { getToken } from "../utils/auth";

// const BASE = "http://localhost:9090/api";

// async function apiGet(path) {
//   const token = getToken();
//   const res = await fetch(`${BASE}${path}`, {
//     headers: {
//       "Content-Type": "application/json",
//       "Authorization": `Bearer ${token}`,
//     },
//     credentials: "include",
//   });
//   if (!res.ok) {
//     const text = await res.text();
//     throw new Error(`GET ${path} ${res.status}: ${text}`);
//   }
//   return res.json();
// }

// export const fetchOffers = (limit = 25, offset = 0) =>
//   apiGet(`/offers?limit=${limit}&offset=${offset}`);

// export const fetchOffersKpis = () => apiGet("/offers/kpis");

// export const fetchRevenueBySalesRep = () =>
//   apiGet("/offers/charts/revenue-by-salesrep");

// export const fetchSentVsAccepted = () =>
//   apiGet("/offers/charts/sent-vs-accepted");
