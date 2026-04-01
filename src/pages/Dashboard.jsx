import { useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";
import BrandDropdown from "../components/BrandDropdown";
import SalesmanDropdown from "../components/SalesmanDropdown";
import CountryDropdown from "../components/CountryDropdown";
import VehicleTypeSelect from "../components/VehicleTypeSelect";
import TimeRangeFilter from "../components/TimeRangeFilter";

import { getToken } from "../utils/auth";
import "../styles/vehicleDropdown.css";
import "../styles/timeRangeFilter.css";
import {
   LineChart,
   Line,
   BarChart,
   Bar,
   XAxis,
   YAxis,
   CartesianGrid,
   Tooltip,
   Legend,
   ResponsiveContainer,
} from "recharts";
import IncotermDropdown from "../components/IncotermDropdown";

function Dashboard() {
   // Default date filter
   const now = new Date();
   const defaultStart = new Date(now.getFullYear(), now.getMonth(), 1);
   const defaultEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
   const BASE_URL = import.meta.env.VITE_BASE_URL;

   const [data, setData] = useState({
      topSalesPerson: null,
      topCountryByOffers: null,
      offersCreated: null,
      averageOfferValue: null,
      offersOverTime: [],
      offersPerSalesman: [],
      offersValueOverTime: [],
   });

   const [activeTab, setActiveTab] = useState("Overview");
   // const [isFirstRender, setIsFirstRender] = useState(true);

   // State filter
   const [startDate, setStartDate] = useState(defaultStart);
   const [endDate, setEndDate] = useState(defaultEnd);
   const [selectedSalesmen, setSelectedSalesmen] = useState([]);
   const [selectedCountries, setSelectedCountries] = useState([]);
   const [selectedBrands, setSelectedBrands] = useState([]);
   const [selectedVehicleTypes, setSelectedVehicleTypes] = useState([]);
   const [selectedIncoterms, setSelectedIncoterms] = useState([]);

   // Function to fetch KPIs
   const fetchDashboardKPIs = async ({
      startDate,
      endDate,
      selectedSalesmen = [],
      selectedCountries = [],
      selectedBrands = [],
      selectedVehicleTypes = [],
      selectedIncoterms = [],
   }) => {
      const token = getToken();
      const params = new URLSearchParams();

      // Format date to ISO without milliseconds
      const formatDate = (date) =>
         date ? date.toISOString().split(".")[0] : null;

      if (startDate) params.append("startDate", formatDate(startDate));
      if (endDate) params.append("endDate", formatDate(endDate));

      if (selectedSalesmen.length > 0) {
         selectedSalesmen.forEach((uuid) =>
            params.append("salesPersonUuids", uuid)
         );
      }

      if (selectedCountries.length > 0) {
         selectedCountries.forEach((code) =>
            params.append("countryCodes", code)
         );
      }

      if (selectedBrands.length > 0) {
         selectedBrands.forEach((brand) =>
            params.append("vehicleBrands", brand)
         );
      }

      if (selectedVehicleTypes.length > 0) {
         selectedVehicleTypes.forEach((type) =>
            params.append("vehicleTypes", type)
         );
      }

      if (selectedIncoterms.length > 0) {
         selectedIncoterms.forEach((incoterm) =>
            params.append("incoterms", incoterm)
         );
      }

      try {
         const res = await fetch(
            `${BASE_URL}/api/dashboard-kpis?${params.toString()}`,
            {
               headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${token}`,
               },
            }
         );

         if (!res.ok) throw new Error(`Request failed: ${res.status}`);

         const data = await res.json();
         return data;
      } catch (err) {
         console.error("Error fetching dashboard KPIs:", err);
         return null;
      }
   };

   // Auto-fetch when filters change
   useEffect(() => {
      const loadData = async () => {
         const result = await fetchDashboardKPIs({
            startDate,
            endDate,
            selectedSalesmen,
            selectedCountries,
            selectedBrands,
            selectedVehicleTypes,
            selectedIncoterms,
         });

         if (result) setData(result);
      };

      loadData();
   }, [
      startDate,
      endDate,
      selectedSalesmen,
      selectedCountries,
      selectedBrands,
      selectedVehicleTypes,
      selectedIncoterms,
   ]);

   // Button clear filter
   const handleClearFilters = () => {
      setStartDate(defaultStart);
      setEndDate(defaultEnd);
      setSelectedSalesmen([]);
      setSelectedCountries([]);
      setSelectedBrands([]);
      setSelectedVehicleTypes([]);
      setSelectedIncoterms([]);
   };

   // Handlers
   const handleTimeRangeChange = ({ startDate, endDate }) => {
      setStartDate(startDate);
      setEndDate(endDate);
   };

   const handleSalesmanSelect = (values) => {
      setSelectedSalesmen(values);
   };

   const handleCountrySelect = (values) => {
      setSelectedCountries(values);
   };

   const handleBrandSelect = (values) => {
      setSelectedBrands(values);
   };

   const handleVehicleTypeSelect = (values) => {
      setSelectedVehicleTypes(values);
   };

   const handleIncotermSelect = (values) => {
      setSelectedIncoterms(values);
   };

   //general dashoard fetching
   // useEffect(() => {
   //   const token = getToken();
   //   console.log({"Authorization": `Bearer ${token}`});
   //   fetch("http://localhost:9090/api/dashboard", {
   //     headers: {
   //       "Content-Type": "application/json",
   //       "Authorization": `Bearer ${token}`
   //     }
   //   })
   //     .then((res) => res.json())
   //     .then((json) => setData(json))
   //     .catch((err) => console.error("Error fetching backend:", err));
   // }, []);

   // useEffect(() => {
   //   setIsFirstRender(false);
   // }, []);

   // const token = getToken();

   // const fetchData = useCallback(async () => {
   //   fetch("http://localhost:9090/api/dashboard-kpis", {
   //     headers: {
   //       "Content-Type": "application/json",
   //       Authorization: `Bearer ${token}`,
   //     },
   //   })
   //     .then((res) => res.json())
   //     .then((kpis) => {
   //       setData((prev) => ({
   //         ...prev,
   //         bestSalesman: kpis.topSalesPerson || "Unknown",
   //         mostOffers: kpis.topCountryByOffers || "Unknown",
   //         mostSales: kpis.topCountryBySalesOrders || "Unknown",
   //         mostRevenue: kpis.topCountryByRevenue || "Unknown",
   //         topSalesmenByOffers: kpis.topSalesmenByOffers || [],
   //         offersPerSalesmanOverTime: kpis.offersPerSalesmanOverTime || [],
   //       }));
   //     })
   //     .catch((err) => console.error("Error fetching KPIs:", err));
   // }, [token]);

   // usePolling(fetchData, 5000);

   // //time range filter
   // const handleTimeRangeChange = ({ startDate, endDate, backToDashboard }) => {
   //   if (backToDashboard) {
   //     setTimelineData(null);
   //     setSelectedBrand(null);
   //     setSelectedSalesman(null);
   //     setSelectedVehicleType("");

   //     return;
   //   }
   //   const token = getToken();
   //   const params = new URLSearchParams();

   //   const formatDate = (date) => {
   //     if (!date) return null;
   //     return date.toISOString().split(".")[0];
   //   };

   //   if (startDate) params.append("startDate", formatDate(startDate));
   //   if (endDate) params.append("endDate", formatDate(endDate));

   //   fetch(`http://localhost:9090/api/timeline?${params.toString()}`, {
   //     headers: {
   //       "Content-Type": "application/json",
   //       Authorization: `Bearer ${token}`,
   //     },
   //   })
   //     .then((res) => res.json())
   //     .then((data) => setTimelineData(data))
   //     .catch((err) => console.error("Error fetching timeline data:", err));
   // };

   // //AI button
   // const handleAskAI = async () => {
   //   const prompt = "Give me a summary of October sales";
   //   const token = getToken();
   //   try {
   //     const response = await fetch(
   //       `http://localhost:9090/api/ai/ask?prompt=${encodeURIComponent(prompt)}`,
   //       {
   //         method: "GET",
   //         headers: {
   //           Authorization: `Bearer ${token}`,
   //           "Content-Type": "application/json",
   //         },
   //       }
   //     );
   //     if (!response.ok) {
   //       throw new Error(`Request failed: ${response.status}`);
   //     }
   //     const data = await response.json();
   //     alert("AI Response:\n" + data.output);
   //   } catch (error) {
   //     console.error("AI request failed:", error);
   //     alert("Failed to get AI response. Make sure you're logged in.");
   //   }
   // };

   // //brand dropdown handling
   // const handleBrandSelect = (brand) => {
   //   const token = getToken();
   //   setSelectedBrand(brand);
   //   if (brand) {
   //     fetch(`http://localhost:9090/api/products/brand/${brand}/models`, {
   //       headers: {
   //         "Content-Type": "application/json",
   //         Authorization: `Bearer ${token}`,
   //       },
   //     })
   //       .then((res) => res.json())
   //       .then((data) => {
   //         const formatted = data.map(([model, count]) => ({
   //           model,
   //           offers: count,
   //         }));
   //         setBrandModels(formatted);
   //       })
   //       .catch((err) => console.error("Error fetching models:", err));
   //   } else {
   //     setBrandModels([]);
   //   }
   // };

   // //salesman dropdown
   // const handleSalesmanSelect = (salesman) => {
   //   setSelectedSalesman(salesman);
   //   const token = getToken();

   //   if (salesman) {
   //     fetch(`http://localhost:9090/api/salesmen/${salesman.uuid}/stats`, {
   //       headers: {
   //         "Content-Type": "application/json",
   //         Authorization: `Bearer ${token}`,
   //       },
   //     })
   //       .then((res) => res.json())
   //       .then((data) => setSalesmanStats(data))
   //       .catch((err) => console.error("Error fetching salesman stats:", err));

   //     fetch(`http://localhost:9090/api/salesmen/${salesman.uuid}/trend`, {
   //       headers: {
   //         "Content-Type": "application/json",
   //         Authorization: `Bearer ${token}`,
   //       },
   //     })
   //       .then((res) => res.json())
   //       .then((data) => {
   //         const formatted = data.map((d) => ({
   //           month: `Month ${d.month}`,
   //           offers: d.count,
   //         }));
   //         setSalesmanTrend(formatted);
   //       })
   //       .catch((err) => console.error("Error fetching salesman trend:", err));
   //   } else {
   //     setSalesmanStats(null);
   //     setSalesmanTrend([]);
   //   }
   // };

   // // Handle country filter
   // const handleCountrySelect = (countryCode) => {
   //   setSelectedCountry(countryCode);
   //   const token = getToken();

   //   if (!countryCode) {
   //     setOffersByCountry([]);
   //     setOffersByMonth([]);
   //     return;
   //   }

   //   fetch(
   //     `http://localhost:9090/api/salesmen/offers-by-country?countryCode=${countryCode}`,
   //     {
   //       headers: {
   //         "Content-Type": "application/json",
   //         Authorization: `Bearer ${token}`,
   //       },
   //     }
   //   )
   //     .then((res) => res.json())
   //     .then((data) => {
   //       const formatted = data.map(([companyName, offers]) => ({
   //         companyName,
   //         offers,
   //       }));
   //       setOffersByCountry(formatted);
   //     })
   //     .catch((err) => console.error("Error fetching offers by country:", err));

   //   fetch(
   //     `http://localhost:9090/api/salesmen/offers-per-month-by-country?countryCode=${countryCode}`,
   //     {
   //       headers: {
   //         "Content-Type": "application/json",
   //         Authorization: `Bearer ${token}`,
   //       },
   //     }
   //   )
   //     .then((res) => res.json())
   //     .then((data) => {
   //       const monthNames = [
   //         "Jan",
   //         "Feb",
   //         "Mar",
   //         "Apr",
   //         "May",
   //         "Jun",
   //         "Jul",
   //         "Aug",
   //         "Sep",
   //         "Oct",
   //         "Nov",
   //         "Dec",
   //       ];
   //       const companies = [...new Set(data.map((d) => d.companyName))];

   //       const formatted = Array.from({ length: 12 }, (_, i) => {
   //         const month = i + 1;
   //         const monthData = { month: monthNames[i] };
   //         companies.forEach((company) => {
   //           const record = data.find(
   //             (d) => d.companyName === company && d.month === month
   //           );
   //           monthData[company] = record ? record.offers : 0;
   //         });
   //         return monthData;
   //       });

   //       setOffersByMonth(formatted);
   //     })
   //     .catch((err) =>
   //       console.error("Error fetching offers per month by country:", err)
   //     );
   // };

   // //salesman KPI helper
   // const getSalesmanKPIData = () => {
   //   if (!salesmanStats) return [];
   //   return [
   //     { name: "Total Offers", value: salesmanStats.totalOffers },
   //     { name: "Active Offers", value: salesmanStats.activeOffers },
   //     { name: "Avg Offer Price (€)", value: salesmanStats.averagePrice },
   //     { name: "Total Revenue (€)", value: salesmanStats.totalRevenue },
   //   ];
   // };

   // //vehicle dropdown handling
   // const handleVehicleTypeSelect = (type) => {
   //   setSelectedVehicleType(type);
   //   if (!type) {
   //     setVehiclesByType([]);
   //     return;
   //   }

   //   const token = getToken();
   //   fetch(`http://localhost:9090/api/vehicles/by-type?type=${type}`, {
   //     headers: {
   //       "Content-Type": "application/json",
   //       Authorization: `Bearer ${token}`,
   //     },
   //   })
   //     .then((res) => res.json())
   //     .then(setVehiclesByType)
   //     .catch((err) => console.error("Error fetching vehicles:", err));
   // };

   function useDarkMode() {
      const [isDark, setIsDark] = useState(false);

      useEffect(() => {
         const match = window.matchMedia("(prefers-color-scheme: dark)");
         setIsDark(match.matches);

         const handler = (e) => setIsDark(e.matches);
         match.addEventListener("change", handler);

         return () => match.removeEventListener("change", handler);
      }, []);

      return isDark;
   }

   // currency format
   function formatCurrency(n) {
      if (n === null || n === undefined) return "-";
      return new Intl.NumberFormat("en-GB", {
         style: "currency",
         currency: "EUR",
         maximumFractionDigits: 0,
      }).format(n);
   }

   // stats box
   const StatBox = ({ title, value, change, changeType, icon, subtitle }) => {
      const changeColor =
         changeType === "positive"
            ? "text-green-600 dark:text-green-400"
            : "text-red-600 dark:text-red-400";

      return (
         <div className="bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-lg p-5">
            <div className="flex items-center justify-between mb-2">
               <p className="text-sm font-medium text-gray-500 dark:text-neutral-400 whitespace-normal break-words">
                  {title}
               </p>
               {icon}
            </div>
            <p className="text-3xl font-bold text-gray-800 dark:text-white whitespace-normal break-words">
               {value}
            </p>
            {change && (
               <p
                  className={`text-sm mt-1 ${changeColor} whitespace-normal break-words`}
               >
                  {change} vs last month
               </p>
            )}
            {subtitle && (
               <p className="text-sm mt-1 text-gray-500 dark:text-neutral-500 whitespace-normal break-words">
                  {subtitle}
               </p>
            )}
         </div>
      );
   };

   const isDarkTheme = useDarkMode();
   const textColor = isDarkTheme ? "#9ca3af" : "#6b7280";

   return (
      <div className="md:flex h-screen w-screen">
         <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />

         <main className="flex-1 bg-gray-50 dark:bg-neutral-900 text-gray-900 dark:text-white p-6 overflow-y-auto min-h-[90vh] min-w-0">
            <div className="w-full flex flex-col gap-4 mb-6">
               <div className="flex flex-wrap justify-center gap-3 w-full">
                  <TimeRangeFilter
                     startDate={startDate}
                     endDate={endDate}
                     onApply={handleTimeRangeChange}
                  />

                  <CountryDropdown
                     value={selectedCountries}
                     onChange={handleCountrySelect}
                  />

                  <SalesmanDropdown
                     value={selectedSalesmen}
                     onChange={handleSalesmanSelect}
                  />

                  <VehicleTypeSelect
                     value={selectedVehicleTypes}
                     onChange={handleVehicleTypeSelect}
                  />

                  <BrandDropdown
                     value={selectedBrands}
                     onChange={handleBrandSelect}
                  />

                  <IncotermDropdown
                     value={selectedIncoterms}
                     onChange={handleIncotermSelect}
                  />
               </div>
               <div className="flex justify-end w-full">
                  <button
                     onClick={handleClearFilters}
                     className="px-4 py-2 bg-red-500 text-white rounded-md hover:bg-red-600 transition"
                  >
                     Clear Filters
                  </button>
               </div>
            </div>

            {/* KPIs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-6 mb-6">
               <StatBox
                  title="Top Salesman (by offer count)"
                  value={data.topSalesPerson ?? "Loading..."}
               />
               <StatBox
                  title="Top Country (by offer count)"
                  value={data.topCountryByOffers ?? "Loading..."}
               />
               <StatBox
                  title="Top Vehicle Category (by value)"
                  value={data.topVehicleCategoryByValue ?? "Loading..."}
               />
               <StatBox
                  title="Offers Created"
                  value={data.offersCreated ?? "Loading..."}
               />
               <StatBox
                  title="Average Offer Value (C)"
                  value={
                     data.averageOfferValue != null
                        ? formatCurrency(data.averageOfferValue, "EUR")
                        : "Loading..."
                  }
               />
            </div>

            {/* Graphs */}
            {/* Offers Over Time */}
            <div className="card bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 p-4 rounded-md mb-6">
               <h2 className="text-center text-2xl mb-4">Offers Over Time</h2>
               <ResponsiveContainer width="100%" height={400}>
                  <LineChart
                     data={data.offersOverTime}
                     margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                  >
                     <CartesianGrid strokeDasharray="3 3" stroke={textColor} />
                     <XAxis
                        dataKey="period"
                        stroke={textColor}
                        tick={{ fill: textColor }}
                     />
                     <YAxis stroke={textColor} tick={{ fill: textColor }} />
                     <Tooltip />
                     <Legend />
                     <Line
                        type="monotone"
                        dataKey="offersCount"
                        name="Offers"
                        stroke="#3b82f6"
                        strokeWidth={2}
                     />
                  </LineChart>
               </ResponsiveContainer>
            </div>

            {/* Offers per Salesman */}
            <div className="card bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 p-4 rounded-md mb-6">
               <h2 className="text-center text-2xl mb-4">
                  Offers per Salesman
               </h2>
               <ResponsiveContainer width="100%" height={400}>
                  <BarChart
                     data={data.offersPerSalesman}
                     margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                  >
                     <CartesianGrid strokeDasharray="3 3" />
                     <XAxis
                        dataKey="salesPersonName"
                        stroke={textColor}
                        tick={{ fill: textColor }}
                     />
                     <YAxis stroke={textColor} tick={{ fill: textColor }} />
                     <Tooltip />
                     <Legend />
                     <Bar
                        dataKey="offersCount"
                        name="Offers"
                        fill="#22c55e"
                        barSize={40}
                     />
                  </BarChart>
               </ResponsiveContainer>
            </div>

            {/* Offers Per Country */}
            <div className="card bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 p-4 rounded-md mb-6">
               <h2 className="text-center text-2xl mb-4">Offers per Country</h2>
               <ResponsiveContainer width="100%" height={400}>
                  <BarChart
                     data={data.offersPerCountry}
                     margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                  >
                     <CartesianGrid strokeDasharray="3 3" />
                     <XAxis
                        dataKey="country"
                        stroke={textColor}
                        tick={{ fill: textColor }}
                     />
                     <YAxis stroke={textColor} tick={{ fill: textColor }} />
                     <Tooltip />
                     <Legend />
                     <Bar
                        dataKey="offersCount"
                        name="Offers"
                        fill="#22c55e"
                        barSize={40}
                     />
                  </BarChart>
               </ResponsiveContainer>
            </div>

            {/* Offers Value Over Time */}
            <div className="card bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 p-4 rounded-md mb-6">
               <h2 className="text-center text-2xl mb-4">
                  Offers Value Over Time
               </h2>
               <ResponsiveContainer width="100%" height={400}>
                  <LineChart
                     data={data.offersValueOverTime}
                     margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                  >
                     <CartesianGrid strokeDasharray="3 3" stroke={textColor} />
                     <XAxis
                        dataKey="period"
                        stroke={textColor}
                        tick={{ fill: textColor }}
                     />
                     <YAxis stroke={textColor} tick={{ fill: textColor }} />
                     <Tooltip />
                     <Legend />
                     <Line
                        type="monotone"
                        dataKey="totalValue"
                        name="Offers Value"
                        stroke="#3b82f6"
                        strokeWidth={2}
                     />
                  </LineChart>
               </ResponsiveContainer>
            </div>
         </main>
      </div>
   );
}

export default Dashboard;
