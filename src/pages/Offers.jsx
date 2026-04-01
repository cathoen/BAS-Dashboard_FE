import { useCallback, useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";
import { Percent, Target, Send, CalendarClock, LayoutGrid, CheckCircle2, Clock, AlertCircle, Euro } from "lucide-react";
import {
   ResponsiveContainer,
   BarChart as ReBarChart,
   Bar,
   LineChart,
   Line,
   XAxis,
   YAxis,
   CartesianGrid,
   Tooltip,
   Legend,
   PieChart,
   Pie,
   Cell
} from "recharts";
import { getToken } from "../utils/auth";
import usePolling from "../utils/usePolling";

//API functions
const BASE_URL = import.meta.env.VITE_BASE_URL + '/api';

async function apiGet(path) {
   const token = getToken();

   const res = await fetch(`${BASE_URL}${path}`, {
      headers: {
         "Content-Type": "application/json",
         "Authorization": `Bearer ${token}`,
      },
      credentials: "include",
   });

   if (!res.ok) {
      const text = await res.text();
      throw new Error(`GET ${path} ${res.status}: ${text}`);
   }

   return res.json();
}

const fetchOffers = (limit = 25, offset = 0) =>
   apiGet(`/offers?limit=${limit}&offset=${offset}`);

const fetchOffersKpis = () => apiGet("/offers/kpis");

const fetchRevenueBySalesRep = () =>
   apiGet("/offers/charts/revenue-by-salesrep");

const fetchSentVsAccepted = () =>
   apiGet("/offers/charts/sent-vs-accepted");

const fetchStatusBreakdown = () => apiGet("/offers/charts/status-breakdown");
const fetchConversionFunnel = () => apiGet("/offers/charts/conversion-funnel");
const fetchLeadTime = () => apiGet("/offers/charts/lead-time");

// page header
const PageHeader = ({ title }) => (
   <div className="flex justify-between items-center mb-6">
      <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
         {title}
      </h1>
   </div>
);

//stats box
const StatBox = ({ title, value, change, changeType, icon, subtitle }) => {

   const changeColor = changeType === 'positive'
      ? 'text-green-600 dark:text-green-400'
      : 'text-red-600 dark:text-red-400';

   return (
      <div className="bg-white dark:bg-neutral-800 border  border-gray-200 dark:border-neutral-700 rounded-lg p-5">
         <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium text-gray-500 dark:text-neutral-400">{title}</p>
            {icon}
         </div>
         <p className="text-3xl font-bold text-gray-800 dark:text-white">{value}</p>
         {change && (
            <p className={`text-sm mt-1 ${changeColor}`}>
               {change} vs last month
            </p>
         )}
         {subtitle && (
            <p className="text-sm mt-1 text-gray-500 dark:text-neutral-500">
               {subtitle}
            </p>
         )}
      </div>
   );
};

//helper functions
const getStatusInfo = (statusInt) => {
   switch (statusInt) {
      case 1:
         return { text: 'Draft', classes: 'bg-gray-200 text-gray-700 dark:bg-neutral-700 dark:text-neutral-300' };
      case 2:
         return { text: 'Sent', classes: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300' };
      case 3:
         return { text: 'Accepted', classes: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300' };
      case 4:
         return { text: 'Expired', classes: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300' };
      default:
         return { text: 'Unknown', classes: 'bg-gray-200 text-gray-700 dark:bg-neutral-700 dark:text-neutral-300' };
   }
};

const formatSimpleDate = (isoString) => {
   try {
      return new Date(isoString).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
   } catch {
      return 'Invalid Date';
   }
};

const formatCurrency = (value, currency) =>
   new Intl.NumberFormat('de-DE', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
      minimumFractionDigits: 0
   }).format(value ?? 0);

const CustomTooltip = ({ active, payload, label }) => {
   if (active && payload && payload.length) {

      const dataPoint = payload[0].payload || {};
      const title = label || dataPoint.name || dataPoint.month || dataPoint.stage || dataPoint.range || payload[0].name;

      return (
         <div className="bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 p-3 rounded-lg shadow-xl text-gray-800 dark:text-white text-xs">

            <p className="font-bold mb-2 border-b border-gray-100 dark:border-neutral-700 pb-1">
               {title}
            </p>

            {payload.map((p, i) => {
               const value = p.value;
               const name = p.name;

               let formattedValue = value.toLocaleString();
               if (name === 'Revenue') {
                  formattedValue = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(value);
               }

               return (
                  <p key={i} style={{ color: p.color || p.fill }} className="mb-1">
                     <span className="font-semibold">{name}:</span> {formattedValue}
                  </p>
               );
            })}
         </div>
      );
   }
   return null;
};

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];
const STATUS_COLORS = {
   "Draft": "#e5e7eb",
   "Sent": "#3b82f6",
   "Accepted": "#22c55e",
   "Expired": "#ef4444"
};

//main offers page
export default function Offers() {
   const [activeTab, setActiveTab] = useState("Offers");
   const [loading, setLoading] = useState(true);
   const [err, setErr] = useState(null);
   const [rows, setRows] = useState([]);

   // KPIs
   const [kpi, setKpi] = useState({
      totalAcceptedValue: 0,
      offersSentLast30d: 0,
      conversionRateLast30d: 0,
      avgTimeToCloseDays: null,
      topSalesRep: null,
      topSalesRepAcceptedValue: 0,

      totalOffersCreated: 0,
      totalActiveOffers: 0,
      totalCompletedOffers: 0,
      totalOfferValue: 0,
      openOffersOlderThan30d: 0
   });

   // Charts
   const [salesRepData, setSalesRepData] = useState([]);
   const [offerTrendData, setOfferTrendData] = useState([]);

   const [isFirstRender, setIsFirstRender] = useState(true);

   const [statusData, setStatusData] = useState([]);
   const [funnelData, setFunnelData] = useState([]);
   const [leadTimeData, setLeadTimeData] = useState([]);

   useEffect(() => { setIsFirstRender(false) }, [])
   const fetchData = useCallback(async () => {
      try {
         const [list, kpis, repRevenue, sentAccepted, statusBreakdown, funnel, leadTime] = await Promise.all([
            fetchOffers(50, 0),
            fetchOffersKpis(),
            fetchRevenueBySalesRep(),
            fetchSentVsAccepted(),
            fetchStatusBreakdown(),
            fetchConversionFunnel(),
            fetchLeadTime()
         ]);

         // prevent crashes when data is undefined/null
         setRows(Array.isArray(list) ? list : []);

         setKpi({
            totalAcceptedValue: kpis?.totalAcceptedValue ?? 0,
            offersSentLast30d: kpis?.offersSentLast30d ?? 0,
            conversionRateLast30d: kpis?.conversionRateLast30d ?? 0,
            avgTimeToCloseDays: kpis?.avgTimeToCloseDays ?? null,
            topSalesRep: kpis?.topSalesRep ?? null,
            topSalesRepAcceptedValue: kpis?.topSalesRepAcceptedValue ?? 0,

            totalOffersCreated: kpis?.totalOffersCreated ?? 0,
            totalActiveOffers: kpis?.totalActiveOffers ?? 0,
            totalCompletedOffers: kpis?.totalCompletedOffers ?? 0,
            totalOfferValue: kpis?.totalOfferValue ?? 0,

            // map new field
            openOffersOlderThan30d: kpis?.openOffersOlderThan30d ?? 0
         });

         setSalesRepData(Array.isArray(repRevenue) ? repRevenue.map(r => ({
            name: r.name || r.salesPersonName || "Unknown",
            Revenue: Number(r.total || r.revenue || 0)
         })) : []);

         setOfferTrendData(Array.isArray(sentAccepted) ? sentAccepted.map(m => ({
            month: m.month,
            Sent: Number(m.sent || 0),
            Accepted: Number(m.accepted || 0)
         })) : []);

         // map Status (assuming API returns [statusInt, count])
         const statusMap = { 1: "Draft", 2: "Sent", 3: "Accepted", 4: "Expired" };
         setStatusData(Array.isArray(statusBreakdown) ? statusBreakdown.map(s => ({ name: statusMap[s[0]] || "Unknown", value: s[1] })) : []);

         setFunnelData(Array.isArray(funnel) ? funnel : []);
         setLeadTimeData(Array.isArray(leadTime) ? leadTime : []);

      } catch (e) {
         console.error("Fetch error:", e);
         setErr(e.message);
      } finally {
         setLoading(false);
      }
   }, [])

   usePolling(fetchData, 10000) // Increased polling to 10s to reduce load

   const axisColorLight = "#6b7280";
   const axisColorDark = "#9ca3af";

   return (
      <div className="md:flex h-screen w-screen bg-gray-50 dark:bg-neutral-900 text-gray-900 dark:text-white">
         <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
         <main className="flex-1 overflow-y-auto p-8">
            <PageHeader title="Offers Dashboard" />

            {err && (
               <div className="mb-4 text-red-600 dark:text-red-400 text-sm">
                  Error: {err}
               </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mt-6 mb-8">
               <StatBox
                  title="Total Offers Created"
                  value={kpi.totalOffersCreated.toLocaleString()}
                  icon={<LayoutGrid className="text-gray-400 dark:text-neutral-500" size={20} />}
               />
               <StatBox
                  title="Total Active Offers"
                  value={kpi.totalActiveOffers.toLocaleString()}
                  subtitle="Draft & Sent"
                  icon={<Clock className="text-blue-500" size={20} />}
               />
               <StatBox
                  title="Total Completed"
                  value={kpi.totalCompletedOffers.toLocaleString()}
                  subtitle="Accepted & Expired"
                  icon={<CheckCircle2 className="text-green-500" size={20} />}
               />
               <StatBox
                  title="Total Offer Value (C)"
                  value={formatCurrency(kpi.totalOfferValue, 'EUR')}
                  icon={<Euro className="text-purple-500" size={20} />}
               />
               <StatBox
                  title="Stale Offers (>30d)"
                  value={kpi.openOffersOlderThan30d.toLocaleString()}
                  subtitle="Open Offers Older than 30 days"
                  icon={<AlertCircle className="text-orange-500" size={20} />}
               />
            </div>

            <h2 className="text-lg font-semibold text-gray-700 dark:text-gray-300 mb-4">Last 30 Days Performance</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mt-2">
               <StatBox title="Total Value (Accepted)" value={formatCurrency(kpi.totalAcceptedValue, 'EUR')} icon={<Euro className="text-gray-400 dark:text-neutral-500" size={20} />} />
               <StatBox title="Offers Sent" value={(kpi.offersSentLast30d || 0).toLocaleString()} icon={<Send className="text-gray-400 dark:text-neutral-500" size={20} />} />
               <StatBox title="Conversion Rate" value={`${(kpi.conversionRateLast30d || 0).toFixed(1)}%`} icon={<Percent className="text-gray-400 dark:text-neutral-500" size={20} />} />
               <StatBox title="Avg. Time to Close" value={kpi.avgTimeToCloseDays != null ? `${kpi.avgTimeToCloseDays} Days` : "—"} icon={<CalendarClock className="text-gray-400 dark:text-neutral-500" size={20} />} />
               <StatBox title="Top Rep" value={kpi.topSalesRep || "—"} subtitle={kpi.topSalesRep ? `${formatCurrency(kpi.topSalesRepAcceptedValue || 0, 'EUR')} (Accepted)` : undefined} icon={<Target className="text-gray-400 dark:text-neutral-500" size={20} />} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-8">

               {/* Status Breakdown */}
               <div className="bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-lg p-4 h-80 flex flex-col">
                  <h3 className="text-sm font-medium text-gray-600 dark:text-neutral-400 mb-2">Offer Status Breakdown</h3>
                  <div className="flex-1 w-full min-h-0">
                     <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                           <Pie
                              data={statusData}
                              cx="50%" cy="50%"
                              innerRadius={60}
                              outerRadius={80}
                              paddingAngle={5}
                              dataKey="value"
                           >
                              {statusData.map((entry, index) => (
                                 <Cell key={`cell-${index}`} fill={STATUS_COLORS[entry.name] || COLORS[index % COLORS.length]} />
                              ))}
                           </Pie>
                           <Tooltip content={<CustomTooltip />} />
                           <Legend verticalAlign="bottom" height={36} iconType="circle" />
                        </PieChart>
                     </ResponsiveContainer>
                  </div>
               </div>

               {/* Conversion Funnel */}
               <div className="bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-lg p-4 h-80 flex flex-col">
                  <h3 className="text-sm font-medium text-gray-600 dark:text-neutral-400 mb-2">Conversion Funnel</h3>
                  <div className="flex-1 w-full min-h-0">
                     <ResponsiveContainer width="100%" height="100%">
                        <ReBarChart
                           layout="vertical"
                           data={funnelData}
                           margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                        >
                           <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#e5e7eb" />
                           <XAxis type="number" hide />
                           <YAxis
                              dataKey="stage"
                              type="category"
                              width={70}
                              tick={{ fill: axisColorLight, fontSize: 12 }}
                              axisLine={false}
                           />
                           <Tooltip
                              cursor={{ fill: 'transparent' }}
                              content={<CustomTooltip />}
                           />
                           <Bar dataKey="count" barSize={24} radius={[0, 4, 4, 0]}>
                              {funnelData.map((entry, index) => (
                                 <Cell key={`cell-${index}`} fill={entry.fill} />
                              ))}
                           </Bar>
                        </ReBarChart>
                     </ResponsiveContainer>
                  </div>
               </div>

               {/* Lead Time Distribution */}
               <div className="bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-lg p-4 h-80 flex flex-col">
                  <h3 className="text-sm font-medium text-gray-600 dark:text-neutral-400 mb-2">Time to Close (Days)</h3>
                  <div className="flex-1 w-full min-h-0">
                     <ResponsiveContainer width="100%" height="100%">
                        <ReBarChart data={leadTimeData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                           <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                           <XAxis
                              dataKey="range"
                              stroke={axisColorLight}
                              fontSize={10}
                              tickLine={false}
                              axisLine={false}
                           />
                           <YAxis
                              stroke={axisColorLight}
                              fontSize={10}
                              tickLine={false}
                              axisLine={false}
                           />
                           <Tooltip
                              cursor={{ fill: 'rgba(0,0,0,0.05)' }}
                              content={<CustomTooltip />}
                           />
                           <Bar dataKey="count" name="Offers" fill="#09b170ff" radius={[4, 4, 0, 0]} barSize={40} />
                        </ReBarChart>
                     </ResponsiveContainer>
                  </div>
               </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
               {/* Revenue by Rep */}
               <div className="w-full h-80 bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-lg p-4 flex flex-col">
                  <h3 className="text-sm font-medium text-gray-600 dark:text-neutral-400 mb-4">
                     Revenue by Sales Rep (Accepted • 30d)
                  </h3>
                  <ResponsiveContainer width="100%" height="100%">
                     <ReBarChart data={salesRepData} margin={{ top: 5, right: 0, left: -20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                        <XAxis dataKey="name" stroke={axisColorLight} fontSize={12} tickLine={false} axisLine={false} />
                        <YAxis stroke={axisColorLight} fontSize={12} tickFormatter={(v) => `€${Math.round(v / 1000)}k`} tickLine={false} axisLine={false} />
                        <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(0,0,0,0.05)" }} />
                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                        <Bar dataKey="Revenue" fill="#22c55e" radius={[4, 4, 0, 0]} barSize={30} />
                     </ReBarChart>
                  </ResponsiveContainer>
               </div>

               {/* Sent vs Accepted */}
               <div className="w-full h-80 bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-lg p-4 flex flex-col">
                  <h3 className="text-sm font-medium text-gray-600 dark:text-neutral-400 mb-4">
                     Offers Sent vs. Accepted (Last 6 Months)
                  </h3>
                  <ResponsiveContainer width="100%" height="100%">
                     <LineChart
                        data={offerTrendData}
                        margin={{ top: 5, right: 10, left: -20, bottom: 5 }}
                        isAnimationActive={isFirstRender}
                     >
                        <CartesianGrid
                           strokeDasharray="3 3"
                           stroke="#e5e7eb"
                           dark:stroke="#404040"
                        />
                        <XAxis
                           dataKey="month"
                           stroke={axisColorLight}
                           dark:stroke={axisColorDark}
                           fontSize={12}
                        />
                        <YAxis
                           stroke={axisColorLight}
                           dark:stroke={axisColorDark}
                           fontSize={12}
                           domain={[0, 400]}
                        />
                        <Tooltip content={<CustomTooltip />} />
                        <Legend wrapperStyle={{ fontSize: "14px" }} />
                        <Line
                           type="monotone"
                           dataKey="Sent"
                           stroke="#3b82f6"
                           strokeWidth={2}
                           activeDot={{ r: 8 }}
                           isAnimationActive={isFirstRender}
                        />
                        <Line
                           type="monotone"
                           dataKey="Accepted"
                           stroke="#22c55e"
                           strokeWidth={2}
                           activeDot={{ r: 8 }}
                           isAnimationActive={isFirstRender}
                        />
                     </LineChart>
                  </ResponsiveContainer>
               </div>
            </div>

            {/* Table */}
            <div className="mt-8">
               <h2 className="text-xl font-semibold text-gray-800 dark:text-white mb-4">All Sales Offers</h2>
               <div className="bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-lg overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 dark:divide-neutral-700">
                     <thead className="bg-gray-100 dark:bg-neutral-900/50">
                        <tr>
                           <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-neutral-400 uppercase tracking-wider">Reference ID</th>
                           <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-neutral-400 uppercase tracking-wider">Customer</th>
                           <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-neutral-400 uppercase tracking-wider">Sales Rep</th>
                           <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-neutral-400 uppercase tracking-wider">Status</th>
                           <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-neutral-400 uppercase tracking-wider">Expires At</th>
                           <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-neutral-400 uppercase tracking-wider">Value</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-gray-100 dark:divide-neutral-700">
                        {loading ? (
                           <tr>
                              <td className="px-6 py-4 text-gray-500 dark:text-neutral-400" colSpan={6}>
                                 Loading…
                              </td>
                           </tr>
                        ) : rows.length === 0 ? (
                           <tr>
                              <td className="px-6 py-4 text-gray-500 dark:text-neutral-400" colSpan={6}>
                                 No offers found.
                              </td>
                           </tr>
                        ) : (
                           rows.map((offer) => {
                              const statusInfo = getStatusInfo(offer.status);
                              return (
                                 <tr key={offer.uuid} className="hover:bg-gray-50 dark:hover:bg-neutral-700/50 transition-colors">
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-800 dark:text-white">
                                       {offer.referenceId}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-neutral-300">
                                       {offer.customerName}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-neutral-300">
                                       {offer.salesPersonName}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                                       <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${statusInfo.classes}`}>
                                          {statusInfo.text}
                                       </span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-neutral-400">
                                       {formatSimpleDate(offer.expiresAt)}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-800 dark:text-white">
                                       {formatCurrency(offer.totalValue, offer.currency)}
                                    </td>
                                 </tr>
                              );
                           })
                        )}
                     </tbody>
                  </table>
               </div>
            </div>
         </main>
      </div>
   );
}
