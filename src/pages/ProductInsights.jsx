"use client";

import { useEffect, useState, useCallback } from "react";
import Sidebar from "../components/Sidebar";
import {
   LineChart,
   Line,
   BarChart,
   Bar,
   PieChart,
   Pie,
   Cell,
   XAxis,
   YAxis,
   CartesianGrid,
   Tooltip,
   Legend,
   ResponsiveContainer,
} from "recharts";
import { getToken } from "../utils/auth";
import usePolling from "../utils/usePolling";

const CustomTooltip = ({ active, payload, label }) => {
   if (active && payload && payload.length) {
      return (
         <div className="bg-white dark:bg-neutral-700 border border-gray-300 dark:border-neutral-600 p-3 rounded-md shadow-lg text-gray-800 dark:text-white">
            <p className="label text-sm font-bold">{label}</p>
            {payload.map((p, index) => (
               <p key={index} style={{ color: p.color }} className="text-sm">
                  {`${p.name}: ${typeof p.value === "number"
                     ? p.value.toLocaleString()
                     : p.value
                     }`}
               </p>
            ))}
         </div>
      );
   }
   return null;
};

export default function ProductInsights() {
   const [activeTab, setActiveTab] = useState("Overview");
   const [selectedProductName, setSelectedProductName] = useState(null);
   const [selectedProduct, setSelectedProduct] = useState(null);
   const [searchQuery, setSearchQuery] = useState("");
   const [topFiveProductsRev, setTopFiveProductsRev] = useState([]);
   const [topFiveProductsSales, setTopFiveProductsSales] = useState([]);
   const [revOverTime, setRevOverTime] = useState([]);
   const [warning, setWarning] = useState(false);
   const [error, setError] = useState(null);
   const [isFirstRender, setIsFirstRender] = useState(true);

   const BASE_URL = import.meta.env.VITE_BASE_URL;

   useEffect(() => {
      if (error) {
         const timer = setTimeout(() => {
            setError(null);
         }, 5000);

         return () => clearTimeout(timer);
      }
   }, [error]);

   useEffect(() => {
      if (warning) {
         const timer = setTimeout(() => {
            setWarning(false);
         }, 2000);

         return () => clearTimeout(timer);
      }
   }, [warning]);

   useState(() => {
      setIsFirstRender(false);
   }, []);

   const getColorForIndex = (index) => {
      const colors = ["#33FF57", "#3b82f6", "#f97316", "#a855f7", "#3c7065ff"];
      return colors[index % colors.length];
   };

   const token = getToken();

   const fetchData = useCallback(async () => {
      try {
         const [revenueData, salesData, revenue] = await Promise.all([
            fetch(
               `${BASE_URL}/api/products/topfive-csp-revenue`,
               {
                  headers: { Authorization: `Bearer ${token}` },
               }
            ).then((r) => r.json()),
            fetch(`${BASE_URL}/api/products/topfive-csp-sales`, {
               headers: { Authorization: `Bearer ${token}` },
            }).then((r) => r.json()),
            fetch(`${BASE_URL}/api/products/revenue-csp`, {
               headers: { Authorization: `Bearer ${token}` },
            }).then((r) => r.json()),
         ]);

         const formattedRevenue = revenueData
            .map((item) => ({ product: item[0], revenue: item[1] }))
            .sort((a, b) => b.revenue - a.revenue);
         setTopFiveProductsRev(formattedRevenue);

         const formattedSales = salesData
            .map((item) => ({ product: item[0], sales: item[1] }))
            .sort((a, b) => b.sales - a.sales);
         setTopFiveProductsSales(formattedSales);

         const formattedRevOverTime = revenue.map((item) => ({
            date: item[0],
            value: item[1],
         }));
         setRevOverTime(formattedRevOverTime);
      } catch (err) {
         console.log(err);
         setError("Failed to fetch initial product data");
      }
   }, [token]);

   usePolling(fetchData, 5000);

   const handleSearch = (e) => {
      e.preventDefault();
      const product = searchQuery.trim();

      if (!product) {
         setError("Please enter a product name");
         return;
      }

      fetch(`${BASE_URL}/api/products/revenue/${product}`, {
         headers: {
            "Content-type": "application/json",
            Authorization: `Bearer ${getToken()}`,
         },
      })
         .then((response) => {
            if (!response.ok) {
               if (response.status === 404) {
                  throw new Error(`Product "${product}" does not exist`);
               }
               throw new Error(
                  `Failed to fetch product data: ${response.status}`
               );
            }
            return response.json();
         })
         .then((data) => {
            if (!data || data.length === 0) {
               console.log("No data found for this product");
               setWarning(true);
               setError(`No data available for product "${product}"`);
               clearSearch();
               return;
            } else {
               setWarning(false);
               setError(null);
            }

            console.log(data);
            setSelectedProductName(searchQuery.trim());
            setSelectedProduct(
               data.map((item) => ({
                  month_start: item[0],
                  avg_price: item[1],
                  total_revenue: item[2],
                  quantity_sold: item[3],
               }))
            );
         })
         .catch((error) => {
            console.error("Error fetching product data:", error);
            setError(error.message);
            setWarning(true);
            clearSearch();
         });
   };

   const clearSearch = () => {
      setSearchQuery("");
      setSelectedProduct(null);
      setSelectedProductName(null);
   };

   const totalProductSales = (productPrice) => {
      return productPrice.reduce(
         (total, item) => total + item.quantity_sold,
         0
      );
   };

   const averageMonthSales = (product) => {
      if (!product || product.length === 0) return 0;

      const total = totalProductSales(product);
      const monthsCount = product.length;
      return total / monthsCount;
   };

   const axisColor = "#9ca3af";

   return (
      <div className="md:flex h-screen w-screen bg-gray-50 dark:bg-neutral-900 text-gray-900 dark:text-white">
         <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />

         <main className="flex-1 p-6 overflow-y-auto min-h-[90vh] min-w-0">
            {/* Warning Message Display (your existing functionality) */}
            {warning && (
               <div className="mb-4 p-4 bg-yellow-100 border border-yellow-400 text-yellow-700 rounded-md animate-fade-in">
                  <div className="flex items-center">
                     <svg
                        className="w-5 h-5 mr-2"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                     >
                        <path
                           fillRule="evenodd"
                           d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                           clipRule="evenodd"
                        />
                     </svg>
                     <span className="font-medium">Product not found</span>
                  </div>
               </div>
            )}

            <div className="flex justify-center mb-6">
               <form
                  onSubmit={handleSearch}
                  className="flex gap-2 w-full max-w-2xl"
               >
                  <input
                     type="text"
                     value={searchQuery}
                     onChange={(e) => setSearchQuery(e.target.value)}
                     placeholder="Search for a product..."
                     className="flex-1 px-4 py-2 rounded-md bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 text-gray-800 dark:text-white placeholder:text-gray-500 dark:placeholder:text-neutral-400"
                  />
                  <button
                     type="submit"
                     className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                  >
                     Search
                  </button>
                  {selectedProduct && (
                     <button
                        type="button"
                        onClick={clearSearch}
                        className="px-6 py-2 bg-gray-200 dark:bg-neutral-700 text-gray-800 dark:text-white rounded-md hover:bg-gray-300 dark:hover:bg-neutral-600 transition-colors"
                     >
                        Clear
                     </button>
                  )}
               </form>
            </div>

            {!selectedProduct && (
               <>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                     <div className="bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 p-6 rounded-lg shadow-lg">
                        <h2 className="text-center text-2xl mb-4 text-gray-800 dark:text-white font-semibold">
                           Top 5 Products by Sales
                        </h2>
                        <ResponsiveContainer
                           width="100%"
                           height={400}
                           key={JSON.stringify(topFiveProductsSales)}
                        >
                           <PieChart>
                              <Pie
                                 data={topFiveProductsSales}
                                 cx="50%"
                                 cy="50%"
                                 labelLine={false}
                                 label={({ product, sales }) => `${sales}`}
                                 outerRadius={120}
                                 dataKey="sales"
                                 isAnimationActive={isFirstRender}
                              >
                                 {topFiveProductsSales.map((entry, index) => (
                                    <Cell
                                       key={`cell-${index}`}
                                       fill={getColorForIndex(index)}
                                    />
                                 ))}
                              </Pie>
                              <Tooltip content={<CustomTooltip />} />

                              <Legend
                                 layout="horizontal"
                                 align="center"
                                 verticalAlign="bottom"
                                 wrapperStyle={{ marginTop: 20 }}
                                 content={({ payload }) => (
                                    <div className="flex justify-center flex-wrap">
                                       {payload.map((entry, index) => (
                                          <div
                                             key={`legend-${index}`}
                                             style={{
                                                margin: "0 10px",
                                                textAlign: "center",
                                             }}
                                          >
                                             <div
                                                style={{
                                                   width: 15,
                                                   height: 15,
                                                   borderRadius: "50%",
                                                   backgroundColor: entry.color,
                                                   margin: "0 auto",
                                                }}
                                             />
                                             <span className="text-gray-900 dark:text-white block mt-1">
                                                {entry.payload.product}
                                             </span>
                                          </div>
                                       ))}
                                    </div>
                                 )}
                              />
                           </PieChart>
                        </ResponsiveContainer>
                     </div>

                     <div className="bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 p-6 rounded-lg shadow-lg">
                        <h2 className="text-center text-2xl mb-4 text-gray-800 dark:text-white font-semibold">
                           Top 5 Products by Revenue
                        </h2>
                        <ResponsiveContainer width="100%" height={400}>
                           <BarChart
                              data={topFiveProductsRev}
                              margin={{
                                 top: 20,
                                 right: 30,
                                 left: 20,
                                 bottom: 5,
                              }}
                           >
                              <CartesianGrid
                                 strokeDasharray="3 3"
                                 stroke="#404040"
                              />
                              <XAxis
                                 dataKey="product"
                                 stroke={axisColor}
                                 fontSize={12}
                              />
                              <YAxis stroke={axisColor} fontSize={12} />
                              <Tooltip
                                 content={<CustomTooltip />}
                                 cursor={{ fill: "#404040", fillOpacity: 0.6 }}
                              />
                              <Legend wrapperStyle={{ color: "#fff" }} />
                              <Bar
                                 dataKey="revenue"
                                 fill="#22c55e"
                                 barSize={60}
                                 name="Revenue (€)"
                                 radius={[4, 4, 0, 0]}
                              />
                           </BarChart>
                        </ResponsiveContainer>
                     </div>
                  </div>

                  <div className="bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 p-6 rounded-lg shadow-lg mb-6">
                     <h2 className="text-center text-2xl mb-4 text-gray-800 dark:text-white font-semibold">
                        Revenue Over Time
                     </h2>
                     <ResponsiveContainer width="100%" height={400}>
                        <LineChart
                           data={revOverTime}
                           margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                           isAnimationActive={isFirstRender}
                        >
                           <CartesianGrid
                              strokeDasharray="3 3"
                              stroke="#404040"
                           />
                           <XAxis
                              dataKey="date"
                              stroke={axisColor}
                              fontSize={12}
                           />
                           <YAxis stroke={axisColor} fontSize={12} />
                           <Tooltip content={<CustomTooltip />} />
                           <Legend wrapperStyle={{ color: "#fff" }} />
                           <Line
                              type="monotone"
                              dataKey="value"
                              stroke="#3b82f6"
                              strokeWidth={3}
                              name="Revenue (€)"
                              isAnimationActive={isFirstRender}
                           />
                        </LineChart>
                     </ResponsiveContainer>
                  </div>
               </>
            )}

            {selectedProduct && selectedProduct !== "No product exists" ? (
               <>
                  <div className="bg-neutral-800 border border-neutral-700 p-6 rounded-lg shadow-lg mb-6">
                     <h1 className="text-3xl font-bold text-center text-white">
                        {selectedProductName}
                     </h1>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 mb-6">
                     <div className="bg-neutral-800 border border-neutral-700 p-6 rounded-lg shadow-lg">
                        <h2 className="font-semibold mb-2 text-sm text-neutral-400 uppercase tracking-wider">
                           Total Sales
                        </h2>
                        <p className="text-4xl font-bold text-blue-500">
                           {totalProductSales(selectedProduct)}
                        </p>
                     </div>
                     <div className="bg-neutral-800 border border-neutral-700 p-6 rounded-lg shadow-lg">
                        <h2 className="font-semibold mb-2 text-sm text-neutral-400 uppercase tracking-wider">
                           This Month
                        </h2>
                        <p className="text-4xl font-bold text-green-500">
                           {selectedProduct?.[selectedProduct.length - 1]
                              ?.quantity_sold || 0}
                        </p>
                     </div>
                     <div className="bg-neutral-800 border border-neutral-700 p-6 rounded-lg shadow-lg">
                        <h2 className="font-semibold mb-2 text-sm text-neutral-400 uppercase tracking-wider">
                           Average/Month
                        </h2>
                        <p className="text-4xl font-bold text-orange-500">
                           {averageMonthSales(selectedProduct).toFixed(0)}
                        </p>
                     </div>
                  </div>

                  <div className="bg-neutral-800 border border-neutral-700 p-6 rounded-lg shadow-lg mb-6">
                     <h2 className="text-center text-2xl mb-4 text-white font-semibold">
                        Price History
                     </h2>
                     <ResponsiveContainer width="100%" height={400}>
                        <LineChart
                           data={selectedProduct}
                           margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                        >
                           <CartesianGrid
                              strokeDasharray="3 3"
                              stroke="#404040"
                           />
                           <XAxis
                              dataKey="month_start"
                              stroke={axisColor}
                              fontSize={12}
                           />
                           <YAxis stroke={axisColor} fontSize={12} />
                           <Tooltip content={<CustomTooltip />} />
                           <Legend wrapperStyle={{ color: "#fff" }} />
                           <Line
                              type="monotone"
                              dataKey="avg_price"
                              stroke="#f97316"
                              strokeWidth={3}
                              name="Price (€)"
                           />
                        </LineChart>
                     </ResponsiveContainer>
                  </div>
               </>
            ) : null}
         </main>
      </div>
   );
}
