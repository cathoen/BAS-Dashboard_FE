import { useState } from "react";
import Sidebar from "../components/Sidebar";
import CartoMap from "../components/CartoMap.jsx";

export default function Geo() {
  const [activeTab, setActiveTab] = useState("Geo");

  return (
    <div className="md:flex h-screen w-screen">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
      <div className="flex-1 relative">
        <CartoMap />
      </div>
    </div>
  );
}
