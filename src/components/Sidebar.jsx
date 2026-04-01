import { useState, useEffect } from "react";
import { NavLink } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBars, faX } from "@fortawesome/free-solid-svg-icons";
import Logo from "../assets/Logo.svg";
import LogoLight from "../assets/logo-bas-world-black.png";
import profilePicture from "../assets/profilePicture.png";
import { getToken, getUser } from "../utils/auth";

const tabs = [
  { name: "Overview", path: "/dashboard" },
  { name: "Offers", path: "/offers" },
  { name: "Orders", path: "/orders" },
  { name: "Geo", path: "/geo" },
  { name: "Product Insights", path: "/product-insights" },
  { name: "Alerts & Anomalies", path: "/alerts-anomalies" },
  { name: "Dashboard TV", path: "/dashtv" },
  { name: "AI Report", path: "/ai-report" },
  { name: "Logout", path: "/logout" },
];

export default function Sidebar() {
  const [user, setUser] = useState({ fullName: "", email: "" });
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const token = getToken();
    const fetchUser = async (token) => {
      console.log(token);
      if (!token) return;

      const userData = await getUser(token);
      setUser(userData);
    };

    fetchUser(token);

    document.body.style.overflow = isOpen ? "hidden" : "auto";
    return () => {
      document.body.style.overflow = "auto";
    };
  }, [isOpen]);

  return (
    <>
      {/* Mobile Topbar */}
      <header className="md:hidden fixed top-0 left-0 w-full bg-white dark:bg-black text-black dark:text-white flex justify-between items-center p-3 z-50">
        <button onClick={() => setIsOpen(!isOpen)}>
          <FontAwesomeIcon icon={faBars} size="lg" />
        </button>
        {/* Light Logo */}
        <img
          src={LogoLight}
          alt="BAS World Logo"
          className="h-6 pr-2 dark:hidden"
        />
        {/* Dark Logo */}
        <img
          src={Logo}
          alt="BAS World Logo"
          className="h-6 pr-2 hidden dark:block"
        />
      </header>

      {/* Sidebar */}
      <aside
        className={`
          fixed top-0 left-0 h-full bg-white dark:bg-black text-black dark:text-white flex flex-col 
          w-64 transform transition-transform duration-300 z-50
          ${isOpen ? "translate-x-0" : "-translate-x-full"} 
          md:translate-x-0 md:relative
        `}
      >
        {/* Sidebar Header (Mobile only) */}
        <div className="flex justify-between items-center p-4 border-b border-gray-300 dark:border-gray-700 md:hidden">
          <h2 className="text-black dark:text-white text-xl font-bold">Menu</h2>
          <button onClick={() => setIsOpen(false)}>
            <FontAwesomeIcon icon={faX} size="lg" />
          </button>
        </div>

        {/* Desktop Light Logo */}
        <div className="hidden dark:hidden md:flex items-center gap-3 p-4 text-lg font-bold">
          <img src={LogoLight} alt="BAS World Logo" className="h-10" />
        </div>

        {/* Desktop Dark Logo */}
        <div className="hidden dark:block dark:md:flex items-center gap-3 p-6 text-lg font-bold">
          <img src={Logo} alt="BAS World Logo" />
        </div>

        <hr className="hidden md:block border-t-2 border-gray-300 dark:border-gray-700 mx-0 my-1" />

        {/* Profile Box */}
        <div className="flex items-center gap-2 py-2 px-3 border-2 border-gray-300 dark:border-gray-700 rounded-xl m-2 mt-4 bg-white dark:bg-black">
          <img
            src={profilePicture}
            alt="User"
            className="w-12 h-12 rounded-full mr-3"
          />
          <div>
            <p className="font-semibold">{user.fullName}</p>
            <p className="text-xs text-slate-400 dark:text-gray-400 mt-1">
              Project Manager
            </p>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex flex-col items-center mt-2">
          {tabs.map((tab) => (
            <NavLink
              key={tab.name}
              to={tab.path}
              className={({ isActive }) =>
                `w-11/12 text-left px-3 py-2 rounded-md mb-2 ${
                  isActive
                    ? "bg-green-600 text-white"
                    : "hover:bg-gray-200 dark:hover:bg-gray-700 text-black dark:text-white"
                }`
              }
            >
              {tab.name}
            </NavLink>
          ))}
        </nav>
      </aside>

      {/* Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-white dark:bg-black opacity-50 z-40 md:hidden"
          onClick={() => setIsOpen(false)}
        ></div>
      )}

      <div className="md:hidden h-16"></div>
    </>
  );
}
