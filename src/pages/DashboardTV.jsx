import { useEffect, useState, useMemo, useCallback } from "react";
import { getToken } from "../utils/auth";
import {
   ResponsiveContainer,
   ComposedChart,
   Bar,
   Line,
   XAxis,
   YAxis,
   CartesianGrid,
   Tooltip,
   Legend,
   BarChart,
} from "recharts";

import usePolling from "../utils/usePolling";

// const COLORS = [
//    "#0ea5e9",
//    "#14b8a6",
//    "#f59e0b",
//    "#ef4444",
//    "#a78bfa",
//    "#f97316",
// ];

const BASE_URL = import.meta.env.VITE_BASE_URL;

function formatCurrency(n) {
   if (n === null || n === undefined) return "-";
   return new Intl.NumberFormat("en-GB", {
      style: "currency",
      currency: "EUR",
      maximumFractionDigits: 0,
   }).format(n);
}

export { formatCurrency };

const DashboardTV = () => {
   const [isFirstRender, setIsFirstRender] = useState(true);
   const [data, setData] = useState({
      weekly: [],
      summary: { totalOffers: 0, totalValue: 0, leadTime: 0 },
      topSalesmen: [],
      topCountries: [],
      offersPerVehicle30: [],
   });

   const topCountries = [
      { country: "Netherlands", offers: 2000, value: 100110 },
      { country: "Germany", offers: 201231, value: 10021430 },
      { country: "France", offers: 20321984, value: 100310 },
      { country: "Belgium", offers: 200134, value: 10020 },
      { country: "United Kingdom", offers: 2001230, value: 100290 },
   ];

   // Set first render flag
   useEffect(() => {
      const timer = setTimeout(() => setIsFirstRender(false), 1500);
      return () => clearTimeout(timer);
   }, []);

   const token = getToken();

   const fetchData = useCallback(() => {
      fetch(`${BASE_URL}/api/dashboard-tv`, {
         headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
         },
      })
         .then((res) => res.json())
         .then((json) => setData(json))
         .catch((err) => console.error(err));
   }, [token]);

   usePolling(fetchData, 60000); // Poll every 60s

   const weeklyForChart = useMemo(
      () =>
         data.weekly.map((w) => ({
            week: w.week,
            Offers: w.offers,
            Value: Math.round(w.value / 1000),
         })),
      [data.weekly]
   );

   const totalOffersPerVehicle = useMemo(() => {
      const totals = {};
      data.offersPerVehicle30.forEach((day) => {
         Object.keys(day.vehicleOffers).forEach((key) => {
            totals[key] = (totals[key] || 0) + day.vehicleOffers[key];
         });
      });
      return Object.entries(totals).map(([vehicle, offers]) => ({
         vehicle,
         offers,
      }));
   }, [data.offersPerVehicle30]);

   const axisColor = "#6b7280";

   return (
      <div className="h-screen w-screen bg-gray-50 dark:bg-neutral-900 text-gray-900 dark:text-white p-6 overflow-hidden font-sans flex flex-col gap-4">
         {/* Header */}
         <div className="flex justify-between items-center">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
               SOFFT — Sales TV Dashboard
            </h1>
            <div className="text-sm text-gray-900 dark:text-white">
               Auto-refresh 10min
            </div>
         </div>

         <div className="flex flex-col gap-4 flex-1 overflow-hidden">
            {/* Top Section */}
            <div className="flex flex-row gap-4 h-[45%]">
               <div className="flex-1 bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-2xl p-5">
                  <h2 className="text-lg font-medium mb-3">
                     Offers & Value per Week (14 weeks)
                  </h2>
                  <ResponsiveContainer width="100%" height="90%" minWidth={0}>
                     <ComposedChart data={weeklyForChart}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#2d3748" />
                        <XAxis dataKey="week" stroke={axisColor} />
                        <YAxis stroke={axisColor} />
                        <Tooltip />
                        <Legend />
                        <Bar
                           dataKey="Offers"
                           barSize={16}
                           fill="#3b82f6"
                           isAnimationActive={isFirstRender}
                           animationDuration={isFirstRender ? 1000 : 0}
                        />
                        <Line
                           type="monotone"
                           dataKey="Value"
                           stroke="#22c55e"
                           strokeWidth={3}
                           dot={false}
                           isAnimationActive={isFirstRender}
                           animationDuration={isFirstRender ? 1000 : 0}
                        />
                     </ComposedChart>
                  </ResponsiveContainer>
               </div>

               <div className="w-[30%] flex flex-col justify-between gap-4">
                  <div className="bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-2xl p-4 flex justify-between items-center">
                     <div>
                        <p className="text-sm text-gray-900 dark:text-gray-300">
                           Total Offers (30d)
                        </p>
                        <p className="text-2xl font-bold text-[#3b82f6]">
                           {data.summary.totalOffers}
                        </p>
                     </div>
                     <div className="text-xs text-gray-800 dark:text-gray-400">
                        Avg / week: {Math.round(data.summary.totalOffers / 14)}
                     </div>
                  </div>
                  <div className="bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-2xl p-4 flex justify-between items-center">
                     <div>
                        <p className="text-sm text-gray-900 dark:text-gray-300">
                           Total Value (30d)
                        </p>
                        <p className="text-2xl font-bold text-[#22c55e]">
                           {formatCurrency(data.summary.totalValue)}
                        </p>
                     </div>
                     <div className="text-xs text-gray-800 dark:text-gray-400">
                        Top Country: {data.topCountries[0]?.country ?? "-"}
                     </div>
                  </div>
                  <div className="bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-2xl p-4 flex justify-between items-center">
                     <div>
                        <p className="text-sm text-gray-900 dark:text-gray-300">
                           Avg Lead Time (30d)
                        </p>
                        <p className="text-2xl font-bold text-[#3b82f6]">
                           {data.summary.leadTime} days
                        </p>
                     </div>
                     <div className="text-xs text-gray-800 dark:text-gray-400">
                        Active Offers:{" "}
                        {Math.round(data.summary.totalOffers * 0.12)}
                     </div>
                  </div>
               </div>
            </div>

            {/* Bottom Section */}
            <div className="flex flex-row gap-4 h-[55%]">
               <div className="w-[22.5%] flex flex-col gap-4">
                  <div className="bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-2xl p-4 flex-1 overflow-hidden">
                     <h3 className="text-lg font-medium mb-2">
                        Top 5 Salesmen (Last 30 days)
                     </h3>
                     <table className="w-full text-sm">
                        <thead>
                           <tr className="text-gray-400 border-b border-gray-700">
                              <th className="text-left py-2">#</th>
                              <th className="text-left py-2">Name</th>
                              <th className="text-right py-2">Offers</th>
                              <th className="text-right py-2">Value</th>
                           </tr>
                        </thead>
                        <tbody>
                           {data.topSalesmen.map((s, i) => (
                              <tr key={i} className="border-b border-gray-700">
                                 <td className="py-3">{i + 1}</td>
                                 <td className="py-3">{s.name}</td>
                                 <td className="text-right py-3">{s.offers}</td>
                                 <td className="text-right font-semibold py-3">
                                    {formatCurrency(s.value)}
                                 </td>
                              </tr>
                           ))}
                        </tbody>
                     </table>
                  </div>
               </div>

               <div className="w-[22.5%] flex flex-col gap-4">
                  <div className="bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-2xl p-4 flex-1 overflow-hidden">
                     <h3 className="text-lg font-medium mb-2">
                        Top 5 Countries (Last 30 days)
                     </h3>
                     <table className="w-full text-sm">
                        <thead>
                           <tr className="text-gray-400 border-b border-gray-700">
                              <th className="text-left py-2">#</th>
                              <th className="text-left py-2">Country</th>
                              <th className="text-right py-2">Offers</th>
                              <th className="text-right py-2">Value</th>
                           </tr>
                        </thead>
                        <tbody>
                           {topCountries.map((s, i) => (
                              <tr key={i} className="border-b border-gray-700">
                                 <td className="py-3">{i + 1}</td>
                                 <td className="py-3">{s.country}</td>
                                 <td className="text-right py-3">{s.offers}</td>
                                 <td className="text-right font-semibold py-3">
                                    {formatCurrency(s.value)}
                                 </td>
                              </tr>
                           ))}
                        </tbody>
                     </table>
                  </div>
               </div>

               <div className="flex-1 bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-2xl p-4 h-full">
                  <h3 className="text-lg font-medium mb-2">
                     Offers per Vehicle (Last 30 Days)
                  </h3>
                  <ResponsiveContainer width="100%" height="90%" minWidth={0}>
                     <BarChart data={totalOffersPerVehicle}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#2d3748" />
                        <XAxis dataKey="vehicle" stroke={axisColor} />
                        <YAxis stroke={axisColor} />
                        <Tooltip />
                        <Bar dataKey="offers" fill="#3b82f6" />
                     </BarChart>
                  </ResponsiveContainer>
               </div>
            </div>
         </div>
      </div>
   );
};

export default DashboardTV;
