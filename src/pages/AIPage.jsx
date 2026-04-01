import { useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";
import ChatModal from "../components/ChatModal";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faComment, faFileExport } from "@fortawesome/free-solid-svg-icons";
import { getToken } from "../utils/auth";

export default function AIPage() {
  const BASE_URL = import.meta.env.VITE_BASE_URL;
  const [activeTab, setActiveTab] = useState("AI Report");
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [activeCard, setActiveCard] = useState(null);
  const [chatHistory, setChatHistory] = useState({});
  const [salesOffersSummary, setSalesOffersSummary] = useState();
  const [customerProfitabilityBehavior, setCustomerProfitabilityBehavior] =
    useState();
  const [deliveryOptimizationSummary, setDeliveryOptimizationSummary] =
    useState();
  const [loading, setLoading] = useState(false);

  const handleExport = () => {
    alert("Export report clicked!");
  };

  const fetchData = async () => {
    const token = getToken();

    try {
      setLoading(true);
      const [
        salesOffersSummaryData,
        customerProfitabilityBehaviorData,
        deliveryOptimizationSummaryData,
      ] = await Promise.all([
        fetch(`${BASE_URL}/api/ai/sales-offers-summary`, {
          headers: { Authorization: `Bearer ${token}` },
        }).then((r) => r.json()),
        fetch(`${BASE_URL}/api/ai/customer-profitability-summary`, {
          headers: { Authorization: `Bearer ${token}` },
        }).then((r) => r.json()),
        fetch(`${BASE_URL}/api/ai/delivery-optimization-summary`, {
          headers: { Authorization: `Bearer ${token}` },
        }).then((r) => r.json()),
      ]);
      setCustomerProfitabilityBehavior(
        customerProfitabilityBehaviorData.summary
      );
      setDeliveryOptimizationSummary(deliveryOptimizationSummaryData.summary);
      setSalesOffersSummary(salesOffersSummaryData.summary);
    } catch (ex) {
      console.log(ex);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  return (
    <div className="md:flex w-screen h-screen bg-gray-50 dark:bg-neutral-900 text-gray-900 dark:text-white">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />

      <main className="p-8 flex-1 w-full overflow-y-auto">
        <div className="mb-4 flex justify-between">
          <h1 className="text-3xl font-bold pl-2">AI Report</h1>
          <button
            onClick={handleExport}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-bas-green hover:bg-bas-green-dark text-white shadow-md transition"
          >
            <FontAwesomeIcon icon={faFileExport} />
            <span className="hidden sm:inline">Sales And Offers Summary</span>
          </button>
        </div>
        <div className="grid grid-cols-3 gap-6 mt-8">
          <div className="bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-2xl p-6 flex flex-col h-full">
            <h1 className="text-2xl font-bold mb-4 text-center">
              Sales And Offers Summary
            </h1>
            <p className="mb-4">
              {loading ? "Loading..." : salesOffersSummary}
            </p>
            <div className="mt-auto flex justify-end">
              <button
                onClick={() => {
                  setActiveCard("Sales And Offers Summary");
                  setIsChatOpen(true);
                }}
                className="bg-gray-500 hover:bg-gray-600 text-white py-2 px-4 rounded-full"
              >
                <FontAwesomeIcon icon={faComment} />
              </button>
            </div>
          </div>

          <div className="bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-2xl p-6 flex flex-col h-full">
            <h1 className="text-2xl font-bold mb-4 text-center">
              Customer Profitability Behavior
            </h1>
            <p className="mb-4">
              {loading ? "Loading..." : customerProfitabilityBehavior}
            </p>
            <div className="mt-auto flex justify-end">
              <button
                onClick={() => {
                  setActiveCard("Customer Profitability Behavior");
                  setIsChatOpen(true);
                }}
                className="bg-gray-500 hover:bg-gray-600 text-white py-2 px-4 rounded-full"
              >
                <FontAwesomeIcon icon={faComment} />
              </button>
            </div>
          </div>

          <div className="bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-2xl p-6 flex flex-col h-full">
            <h1 className="text-2xl font-bold mb-4 text-center">
              Delivery Optimization Summary
            </h1>
            <p className="mb-4">
              {loading ? "Loading..." : deliveryOptimizationSummary}
            </p>
            <div className="mt-auto flex justify-end">
              <button
                onClick={() => {
                  setActiveCard("Delivery Optimization Summary");
                  setIsChatOpen(true);
                }}
                className="bg-gray-500 hover:bg-gray-600 text-white py-2 px-4 rounded-full"
              >
                <FontAwesomeIcon icon={faComment} />
              </button> 
            </div>
          </div>
        </div>

        <ChatModal
          isOpen={isChatOpen}
          onClose={() => setIsChatOpen(false)}
          messages={chatHistory[activeCard] || []}
          setMessages={(msgs) =>
            setChatHistory((prev) => ({
              ...prev,
              [activeCard]:
                typeof msgs === "function"
                  ? msgs(prev[activeCard] || [])
                  : msgs,
            }))
          }
          topic={activeCard}
        />
      </main>
    </div>
  );
}
