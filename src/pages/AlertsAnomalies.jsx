import React, { useEffect, useState, useCallback, useMemo } from "react";
import { PieChart, Pie, Cell, Tooltip, Legend } from "recharts";
import { getToken } from "../utils/auth";
import Sidebar from "../components/Sidebar";

const LEVEL_PRIORITY = {
   Critical: 3,
   Major: 2,
   Minor: 1,
};

const COLORS = ["#d32f2f", "#fb8c00", "#fbc02d"];
const BASE_URL = import.meta.env.VITE_BASE_URL;

export default function AlertsAnomalies() {
   const [activeTab, setActiveTab] = useState("Alerts & Anomalies");
   const [overview, setOverview] = useState(null);
   const [list, setList] = useState([]);
   const [loading, setLoading] = useState(true);
   const [errorMsg, setErrorMsg] = useState(null);
   const [isOpen, setIsOpen] = useState(true);
   const [isGrouped, setIsGrouped] = useState(true);
   const [expandedGroups, setExpandedGroups] = useState({});

   const [sortConfig, setSortConfig] = useState({
      key: "detectedAt",
      direction: "descending",
   });

   const token = getToken();

   const mapDataToList = useCallback((data) => {
      const mappedList = [];
      const pushItem = (item, { type, category, level, extraFields = [] }) => {
         const date = new Date(
            item.updatedAt || item.createdAt || item.expiresAt || Date.now()
         );
         const [day, month, year] = date.toLocaleDateString("en-GB").split("/");
         const extraInfo = extraFields.reduce((acc, field) => {
            acc[field] = item[field];
            return acc;
         }, {});

         mappedList.push({
            id: item.uuid,
            type,
            category,
            level,
            detectedAt: `${day}-${month}-${year}`,
            timestamp: date.getTime(),
            extraInfo,
         });
      };

      (data.expiredOffers || []).forEach((x) =>
         pushItem(x, {
            type: "Expired Offer",
            category: "Sales Offer",
            level: "Critical",
            extraFields: ["uuid", "referenceId"],
         })
      );
      (data.missingPrices || []).forEach((x) =>
         pushItem(x, {
            type: "Missing Price",
            category: "Sales Offer",
            level: "Major",
         })
      );
      (data.productsWithMissingFields || []).forEach((x) =>
         pushItem(x, {
            type: "Product Missing Fields",
            category: "Product",
            level: "Minor",
         })
      );
      (data.deliveriesWithMissingFields || []).forEach((x) =>
         pushItem(x, {
            type: "Delivery Missing Fields",
            category: "Delivery",
            level: "Major",
         })
      );
      (data.productsWithMultipleSalesOfferLines || []).forEach((x) =>
         pushItem(x, {
            type: "Product with Multiple Sales Offer Lines",
            category: "Product",
            level: "Minor",
            extraFields: ["productUuid"],
         })
      );
      (data.linesWithMissingPrice || []).forEach((x) =>
         pushItem(x, {
            type: "Sales Offer Line Missing Price",
            category: "Sales Offer Line",
            level: "Major",
         })
      );
      (data.companiesWithoutAddress || []).forEach((x) =>
         pushItem(x, {
            type: "Company Missing Address",
            category: "Company",
            level: "Minor",
            extraFields: ["id", "name"],
         })
      );
      (data.crossSellProductsMissingPrice || []).forEach((x) =>
         pushItem(x, {
            type: "Cross-Sell Product Missing Price",
            category: "Product",
            level: "Major",
         })
      );
      (data.sellersWithInvalidDepot || []).forEach((x) =>
         pushItem(x, {
            type: "Seller Invalid Depot",
            category: "Seller",
            level: "Major",
         })
      );
      (data.productsWithInvalidMileage || []).forEach((x) =>
         pushItem(x, {
            type: "Product Invalid Mileage",
            category: "Product",
            level: "Minor",
         })
      );
      (data.portsWithMissingCountryCode || []).forEach((x) =>
         pushItem(x, {
            type: "Port Missing Country Code",
            category: "Port",
            level: "Minor",
         })
      );
      (data.discountsWithMissingPrice || []).forEach((x) =>
         pushItem(x, {
            type: "Discount Missing Price",
            category: "Discount",
            level: "Major",
         })
      );

      return mappedList;
   }, []);

   const fetchData = useCallback(() => {
      setLoading(true);
      fetch(`${BASE_URL}/api/anomalies`, {
         headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
         },
      })
         .then((res) => {
            if (!res.ok) {
               throw new Error("Network response was not ok");
            }
            return res.json();
         })
         .then((data) => {
            console.log("API Response:", data);

            const mappedList = mapDataToList(data);
            setList(mappedList);

            const countsByLevel = mappedList.reduce((acc, anomaly) => {
               const level = anomaly.level;
               acc[level] = (acc[level] || 0) + 1;
               return acc;
            }, {});

            const countsByCategory = mappedList.reduce((acc, anomaly) => {
               const category = anomaly.category;
               acc[category] = (acc[category] || 0) + 1;
               return acc;
            }, {});

            setOverview({
               criticalCount: countsByLevel.Critical || 0,
               majorCount: countsByLevel.Major || 0,
               minorCount: countsByLevel.Minor || 0,
               categoryCounts: countsByCategory,
            });

            setLoading(false);
         })
         .catch((err) => {
            console.error("Error fetching anomalies:", err);
            setErrorMsg("Failed to load anomalies data.");
            setLoading(false);
         });
   }, [token, mapDataToList]);

   useEffect(() => {
      fetchData();
   }, [fetchData]);

   const sortedList = useMemo(() => {
      let sortableItems = [...list];
      if (sortConfig !== null) {
         sortableItems.sort((a, b) => {
            let aValue = a[sortConfig.key];
            let bValue = b[sortConfig.key];

            if (sortConfig.key === "level") {
               aValue = LEVEL_PRIORITY[a.level] || 0;
               bValue = LEVEL_PRIORITY[b.level] || 0;
            } else if (sortConfig.key === "detectedAt") {
               aValue = a.timestamp;
               bValue = b.timestamp;
            } else {
               if (typeof aValue === "string") aValue = aValue.toLowerCase();
               if (typeof bValue === "string") bValue = bValue.toLowerCase();
            }

            if (aValue < bValue) {
               return sortConfig.direction === "ascending" ? -1 : 1;
            }
            if (aValue > bValue) {
               return sortConfig.direction === "ascending" ? 1 : -1;
            }
            return 0;
         });
      }
      return sortableItems;
   }, [list, sortConfig]);

   const groupedList = useMemo(() => {
      return list.reduce((acc, anomaly) => {
         const type = anomaly.type;
         if (!acc[type]) {
            acc[type] = [];
         }
         acc[type].push(anomaly);
         return acc;
      }, {});
   }, [list]);

   const requestSort = (key) => {
      let direction = "ascending";
      if (sortConfig.key === key && sortConfig.direction === "ascending") {
         direction = "descending";
      }
      setSortConfig({ key, direction });
   };

   const getSortIcon = (key) => {
      if (sortConfig.key !== key) {
         return "↕";
      }
      return sortConfig.direction === "ascending" ? "↑" : "↓";
   };

   const toggleGroupExpansion = (type) => {
      setExpandedGroups((prev) => ({
         ...prev,
         [type]: !prev[type],
      }));
   };

   if (loading) {
      return (
         <div className="md:flex h-screen w-screen">
            <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
            <div className="p-6 flex-1">
               <p className="text-lg text-gray-700 dark:text-gray-300">
                  Loading anomalies...
               </p>
            </div>
         </div>
      );
   }

   if (errorMsg) {
      return (
         <div className="md:flex h-screen w-screen">
            <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
            <div className="p-6 flex-1">
               <p className="text-red-600 text-xl">{errorMsg}</p>
            </div>
         </div>
      );
   }

   const pieData = overview
      ? [
         { name: "Critical", value: overview.criticalCount || 0 },
         { name: "Major", value: overview.majorCount || 0 },
         { name: "Minor", value: overview.minorCount || 0 },
      ]
      : [];

   return (
      <div className="md:flex h-screen w-screen bg-gray-50 dark:bg-neutral-900 text-gray-900 dark:text-white">
         <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />

         <div className="p-6 flex-1 overflow-auto">
            <div className="bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-xl shadow mb-8">
               <button
                  onClick={() => setIsOpen(!isOpen)}
                  className="w-full text-left p-6"
               >
                  <div className="flex justify-between items-center">
                     <h2 className="text-2xl font-semibold">
                        Anomaly Overview
                     </h2>
                     <span className="text-xl">{isOpen ? "▾" : "▸"}</span>
                  </div>

                  <div
                     className="overflow-hidden transition-all duration-300"
                     style={{ maxHeight: isOpen ? "600px" : "0px" }}
                  >
                     <div className="grid grid-cols-1 md:grid-cols-2 p-6 gap-6">
                        <div className="flex flex-col items-center">
                           <h3 className="text-xl font-semibold mb-4 text-center">
                              Anomaly Levels
                           </h3>
                           <PieChart width={350} height={300}>
                              <Pie
                                 data={pieData}
                                 dataKey="value"
                                 cx="50%"
                                 cy="50%"
                                 outerRadius={90}
                                 label
                              >
                                 {pieData.map((entry, index) => (
                                    <Cell
                                       key={`cell-${index}`}
                                       fill={COLORS[index % COLORS.length]}
                                    />
                                 ))}
                              </Pie>
                              <Tooltip />
                              <Legend />
                           </PieChart>
                        </div>

                        <div className="overflow-y-auto max-h-[350px] pr-2">
                           <h3 className="text-xl font-semibold mb-4 text-center">
                              Anomalies by Category
                           </h3>
                           <ul className="space-y-2">
                              {overview &&
                                 overview.categoryCounts &&
                                 Object.entries(overview.categoryCounts)
                                    .sort(
                                       ([, countA], [, countB]) =>
                                          countB - countA
                                    )
                                    .map(([category, count]) => (
                                       <li
                                          key={category}
                                          className="flex justify-between p-2 rounded-md hover:bg-gray-100 dark:hover:bg-neutral-700 transition"
                                       >
                                          <span>{category}</span>
                                          <span className="font-bold">
                                             {count}
                                          </span>
                                       </li>
                                    ))}
                              {!overview && <p>No anomalies found.</p>}
                           </ul>
                        </div>
                     </div>
                  </div>
               </button>
            </div>

            <div className="bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 mt-8 rounded-xl p-6 shadow">
               <div className="flex justify-between items-center mb-4">
                  <h2 className="text-xl font-semibold">Detected Anomalies</h2>
                  <button
                     onClick={() => setIsGrouped(!isGrouped)}
                     className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition"
                  >
                     {isGrouped
                        ? "Switch to Flat View"
                        : "Switch to Grouped View"}
                  </button>
               </div>

               <div className="overflow-x-auto">
                  <table className="min-w-full border-collapse">
                     {isGrouped ? (
                        <>
                           <thead>
                              <tr className="border-b dark:border-neutral-700 bg-gray-100 dark:bg-neutral-700">
                                 <th className="py-2 pl-4 text-left w-1/2">
                                    Anomaly Type (Grouped)
                                 </th>
                                 <th className="text-center w-1/4">
                                    Total Count
                                 </th>
                                 <th className="text-center w-1/4">Action</th>
                              </tr>
                           </thead>
                           <tbody>
                              {Object.entries(groupedList).length > 0 ? (
                                 Object.entries(groupedList).map(
                                    ([type, anomalies]) => (
                                       <React.Fragment key={type}>
                                          <tr className="border-b dark:border-neutral-700 bg-gray-50 dark:bg-neutral-800 hover:bg-gray-100 dark:hover:bg-neutral-700 cursor-pointer transition">
                                             <td
                                                className="py-3 pl-4 text-left"
                                                onClick={() =>
                                                   toggleGroupExpansion(type)
                                                }
                                             >
                                                {type}
                                             </td>
                                             <td className="py-3 text-center">
                                                {anomalies.length}
                                             </td>
                                             <td className="py-3 text-center">
                                                <button
                                                   onClick={() =>
                                                      toggleGroupExpansion(type)
                                                   }
                                                   className="text-sm text-blue-500 hover:text-blue-700 dark:hover:text-blue-400"
                                                >
                                                   {expandedGroups[type]
                                                      ? "Collapse"
                                                      : "Expand"}
                                                </button>
                                             </td>
                                          </tr>

                                          {expandedGroups[type] &&
                                             anomalies.map((row) => (
                                                <tr
                                                   key={row.id}
                                                   className="border-b border-l-4 border-l-gray-300 dark:border-l-gray-600 dark:border-neutral-700 text-sm italic"
                                                >
                                                   <td className="py-2 pl-4 text-left">
                                                      {Object.entries(
                                                         row.extraInfo
                                                      ).map(([key, value]) => (
                                                         <div
                                                            key={key}
                                                            className="text-sm"
                                                         >
                                                            <span className="font-semibold">
                                                               {key}:
                                                            </span>{" "}
                                                            {value}
                                                         </div>
                                                      ))}
                                                   </td>
                                                   <td className="text-left">
                                                      Detected At:{" "}
                                                      {row.detectedAt}
                                                   </td>
                                                </tr>
                                             ))}
                                       </React.Fragment>
                                    )
                                 )
                              ) : (
                                 <tr>
                                    <td
                                       colSpan="4"
                                       className="py-4 text-gray-500 text-center"
                                    >
                                       No anomalies detected.
                                    </td>
                                 </tr>
                              )}
                           </tbody>
                        </>
                     ) : (
                        <>
                           <thead>
                              <tr className="border-b dark:border-neutral-700 bg-gray-100 dark:bg-neutral-700">
                                 <th
                                    className="py-2 pl-4 text-left cursor-pointer hover:bg-gray-200 dark:hover:bg-neutral-600 transition"
                                    onClick={() => requestSort("type")}
                                 >
                                    Type {getSortIcon("type")}
                                 </th>
                                 <th
                                    className="text-center cursor-pointer hover:bg-gray-200 dark:hover:bg-neutral-600 transition"
                                    onClick={() => requestSort("level")}
                                 >
                                    Level {getSortIcon("level")}
                                 </th>
                                 <th
                                    className="text-center cursor-pointer hover:bg-gray-200 dark:hover:bg-neutral-600 transition"
                                    onClick={() => requestSort("category")}
                                 >
                                    Category {getSortIcon("category")}
                                 </th>
                                 <th
                                    className="text-center cursor-pointer hover:bg-gray-200 dark:hover:bg-neutral-600 transition"
                                    onClick={() => requestSort("detectedAt")}
                                 >
                                    Detected At {getSortIcon("detectedAt")}
                                 </th>
                              </tr>
                           </thead>

                           <tbody>
                              {sortedList.length > 0 ? (
                                 sortedList.map((row) => (
                                    <tr
                                       key={row.id}
                                       className="border-b dark:border-neutral-700 hover:bg-gray-50 dark:hover:bg-neutral-700 transition"
                                    >
                                       <td className="py-2 pl-4 text-left">
                                          {row.type}
                                          {row.extraInfo &&
                                             Object.entries(row.extraInfo).map(
                                                ([key, value]) => (
                                                   <div
                                                      key={key}
                                                      className="text-sm"
                                                   >
                                                      {key}: {value}
                                                   </div>
                                                )
                                             )}
                                       </td>
                                       <td className="text-center">
                                          {row.level}
                                       </td>
                                       <td className="text-center">
                                          {row.category}
                                       </td>
                                       <td className="text-center">
                                          {row.detectedAt}
                                       </td>
                                    </tr>
                                 ))
                              ) : (
                                 <tr>
                                    <td
                                       colSpan="4"
                                       className="py-4 text-gray-500 text-center"
                                    >
                                       No anomalies detected.
                                    </td>
                                 </tr>
                              )}
                           </tbody>
                        </>
                     )}
                  </table>
               </div>
            </div>
         </div>
      </div>
   );
}
