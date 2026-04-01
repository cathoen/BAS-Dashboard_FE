import { useState, useEffect, useCallback } from "react";
import Sidebar from "../components/Sidebar";
import { Euro, ShoppingCart, Truck, CheckCircle } from "lucide-react";
import { getToken } from "../utils/auth";
import usePolling from "../utils/usePolling";

// API FUNCTIONS
const BASE_URL = import.meta.env.VITE_BASE_URL + '/api';

async function apiGet(path) {
   const token = getToken();

   const res = await fetch(`${BASE_URL}${path}`, {
      headers: {
         "Content-Type": "application/json",
         Authorization: `Bearer ${token}`,
      },
      credentials: "include",
   });

   if (!res.ok) {
      const text = await res.text();
      console.error("API Error Response:", text);
      throw new Error(`GET ${path} ${res.status}: ${text}`);
   }

   return res.json();
}

// API calls
const fetchOrdersStats = () => apiGet("/orders/stats");
const fetchOrdersTable = () => apiGet("/orders/table");


// PAGE HEADER COMPONENT
const PageHeader = ({ title }) => (
   <div className="flex justify-between items-center mb-6">
      {" "}
      <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
         {" "}
         {title}{" "}
      </h1>{" "}
   </div>
);

// STATS BOX COMPONENT
const StatBox = ({ title, value, icon, subtitle }) => {
   return (
      <div className="bg-white dark:bg-neutral-800 border  border-gray-200 dark:border-neutral-700 rounded-lg p-5">
         <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium text-gray-500 dark:text-neutral-400">
               {title}
            </p>
            {icon}
         </div>
         <p className="text-2xl font-bold text-gray-800 dark:text-white">
            {value}
         </p>
         {subtitle && (
            <p className="text-sm mt-1 text-gray-500 dark:text-neutral-500">
               {" "}
               {subtitle}{" "}
            </p>
         )}
      </div>
   );
};

// ORDERS TABLE COMPONENT
const getStatusInfo = (status) => {
   switch (status) {
      case "Delivered":
         return {
            text: "Delivered",
            classes:
               "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300",
         };
      case "Shipped":
         return {
            text: "Shipped",
            classes:
               "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300",
         };
      case "Pending":
         return {
            text: "Pending",
            classes:
               "bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300",
         };
      case "Cancelled":
         return {
            text: "Cancelled",
            classes: "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300",
         };
      default:
         return {
            text: "Unknown",
            classes:
               "bg-gray-200 text-gray-700 dark:bg-neutral-700 dark:text-neutral-300",
         };
   }
};
const formatSimpleDate = (isoString) => {
   try {
      return new Date(isoString).toLocaleDateString("en-US", {
         year: "numeric",
         month: "short",
         day: "numeric",
      });
   } catch (e) {
      return "Invalid Date";
   }
};
const formatCurrency = (value, currency) => {
   return new Intl.NumberFormat("de-DE", {
      style: "currency",
      currency: currency,
      maximumFractionDigits: 0,
      minimumFractionDigits: 0,
   }).format(value || 0);
};

const OrdersTable = ({ allOrders }) => {
   return (
      <div className="bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-lg overflow-x-auto">
         <table className="min-w-full divide-y divide-gray-200 dark:divide-neutral-700">
            <thead className="bg-gray-100 dark:bg-neutral-900/50">
               <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-neutral-400 uppercase tracking-wider">
                     Order ID
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-neutral-400 uppercase tracking-wider">
                     Customer
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-neutral-400 uppercase tracking-wider">
                     Sales Rep
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-neutral-400 uppercase tracking-wider">
                     Date Placed
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-neutral-400 uppercase tracking-wider">
                     Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-neutral-400 uppercase tracking-wider">
                     Total Value
                  </th>
               </tr>
            </thead>
            <tbody className="divide-y divide-neutral-700">
               {allOrders.map((order) => {
                  const statusInfo = getStatusInfo(order.status);
                  return (
                     <tr
                        key={order.uuid}
                        className="hover:bg-neutral-700/50 transition-colors"
                     >
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-800 dark:text-white">
                           {order.orderId}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-neutral-300">
                           {order.customerName}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-neutral-300">
                           {order.salesPersonName}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-neutral-400">
                           {formatSimpleDate(order.placedAt)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                           <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${statusInfo.classes}`}
                           >
                              {statusInfo.text}
                           </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-800 dark:text-white">
                           {formatCurrency(order.totalValue, order.currency)}
                        </td>
                     </tr>
                  );
               })}
            </tbody>
         </table>
      </div>
   );
};

// MAIN ORDERS PAGE COMPONENT
export default function Orders() {
   const [activeTab, setActiveTab] = useState("Orders");

   // state for all data
   const [stats, setStats] = useState({
      totalRevenue: 0,
      pendingOrders: 0,
      shippedOrders: 0,
      deliveredOrdersLast30d: 0,
   });
   const [orders, setOrders] = useState([]);

   const [isLoading, setIsLoading] = useState(true);
   const [error, setError] = useState(null);

   // fetchFastData: take table quickly and disable main loading
   const fetchFastData = useCallback(async () => {
      try {
         const tableData = await fetchOrdersTable();
         setOrders(Array.isArray(tableData) ? tableData : []);
         setError(null); // clear error if table fetch succeeds
      } catch (err) {
         console.error("Table Fetch error:", err);
      } finally {
         setIsLoading(false);
      }
   }, []);

   // fetchSlowData: fetch stats (slow) in the background
   const fetchSlowData = useCallback(async () => {
      try {
         const statsData = await fetchOrdersStats();
         setStats(statsData || {});
         setError(null); // clear error if stats succeeded
      } catch (err) {
         console.error("Stats Fetch error:", err);
         setError(err.message); // show error if stats fetch fails
      }
   }, []);

   useEffect(() => {
      const loadInitialData = async () => {
         try {
            // fetch fast data first
            const tableData = await fetchOrdersTable();
            setOrders(Array.isArray(tableData) ? tableData : []);

            // then slow data
            const statsData = await fetchOrdersStats();
            setStats(statsData || {});

            setError(null);
         } catch (err) {
            console.error("Initial fetch error:", err);
            setError(err.message);
         } finally {
            setIsLoading(false);
         }
      };

      loadInitialData();
   }, []);

   // polling corrected to fetch both fast and slow data
   usePolling(fetchFastData, 5000);
   usePolling(fetchSlowData, 15000);

   // helper to format KPI values from stats object
   const formatKpiValue = (key, isCurrency = false) => {
      const value = stats ? stats[key] : 0;

      // check if the value coming from the backend already formatted
      if (key === 'totalRevenue') {
         if (typeof value === 'string') {
            return value;
         }
      }

      if (isCurrency) {
         // if number and flagged as currency, format it.
         return formatCurrency(value, 'EUR');
      }

      return (value || 0).toLocaleString();
   };


   // handle loading and error states
   if (isLoading) {
      // user will only see this while waiting for the table
      return (
         <div className="md:flex h-screen w-screen bg-gray-50 dark:bg-neutral-900 text-gray-900 dark:text-white">
            <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
            <main className="flex-1 p-8 text-center">Loading dashboard...</main>
         </div>
      );
   }

   // renders when all data is loaded successfully
   return (
      <div className="md:flex h-screen w-screen bg-gray-50 dark:bg-neutral-900 text-gray-900 dark:text-white">
         <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />

         <main className="flex-1 overflow-y-auto p-8">
            <PageHeader title="Orders Dashboard" />

            {/* Show error message if fetch failed */}
            {error && (
               <div className="mb-4 text-red-600 dark:text-red-400 p-4 bg-white dark:bg-neutral-800 rounded-lg">
                  <strong>Error fetching data:</strong> {error}
               </div>
            )}

            {/* KPI Stat Boxes */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mt-6">
               <StatBox
                  title="Total Revenue"
                  value={formatKpiValue('totalRevenue', true)}
                  subtitle="From delivered orders"
                  icon={
                     <Euro className="text-gray-500 dark:text-neutral-500" size={20} />
                  }
               />
               <StatBox
                  title="Pending Orders"
                  value={formatKpiValue('pendingOrders')}
                  subtitle="Awaiting fulfillment"
                  icon={
                     <ShoppingCart
                        className="text-gray-500 dark:text-neutral-500"
                        size={20}
                     />
                  }
               />
               <StatBox
                  title="Orders Shipped"
                  value={formatKpiValue('shippedOrders')}
                  subtitle="Currently in transit"
                  icon={
                     <Truck
                        className="text-gray-500 dark:text-neutral-500"
                        size={20}
                     />
                  }
               />
               <StatBox
                  title="Orders Delivered (30d)"
                  value={formatKpiValue('deliveredOrdersLast30d')}
                  subtitle="Completed"
                  icon={
                     <CheckCircle
                        className="text-gray-500 dark:text-neutral-500"
                        size={20}
                     />
                  }
               />
            </div>

            {/* Table */}
            <div className="mt-8">
               <h2 className="text-xl font-semibold text-gray-800 dark:text-white mb-4">
                  All Orders
               </h2>

               <div className="mt-4">
                  {orders.length === 0 && !isLoading && (
                     <div className="p-4 text-center text-gray-500 dark:text-neutral-500">
                        No orders found.
                     </div>
                  )}
                  {orders.length > 0 && <OrdersTable allOrders={orders} />}
               </div>
            </div>
         </main>
      </div>
   );
}
