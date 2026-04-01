import { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faFileExport } from "@fortawesome/free-solid-svg-icons";
import Sidebar from "../components/Sidebar";
import ChatWindow from "../components/Chat/ChatWindow";
import { getToken } from "../utils/auth";

export default function AIReport() {
   const [activeTab, setActiveTab] = useState("AI Report");
   const [initialSummary, setInitialSummary] = useState(null);

   const BASE_URL = import.meta.env.VITE_BASE_URL;

   //aI summary for the last month when page loads
   useEffect(() => {
      const fetchLastMonthSummary = async () => {
         try {
            const token = getToken();
            const res = await fetch(
               `${BASE_URL}/api/ai/last-month-summary`,
               {
                  headers: {
                     Authorization: `Bearer ${token}`,
                     "Content-Type": "application/json",
                  },
               }
            );

            if (!res.ok) throw new Error("Failed to fetch AI summary");

            const text = await res.text();
            setInitialSummary(text);
         } catch (err) {
            console.error("Failed to load summary:", err);
         }
      };

      fetchLastMonthSummary();
   }, []);

   const handleExport = () => {
      alert("Export report clicked!");
   };

   return (
      <div className="md:flex h-screen w-screen bg-gray-50 dark:bg-neutral-900 text-gray-900 dark:text-white relative">
         <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />

         <div className="flex-1 p-4 md:p-6 relative">
            <button
               onClick={handleExport}
               className="absolute top-6 right-10 flex items-center gap-2 px-3 py-2 rounded-lg bg-bas-green hover:bg-bas-green-dark text-white shadow-md transition"
            >
               <FontAwesomeIcon icon={faFileExport} />
               <span className="hidden sm:inline">Export Report</span>
            </button>

            <ChatWindow initialSummary={initialSummary} />
         </div>
      </div>
   );
}
