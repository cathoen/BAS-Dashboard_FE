import { useEffect, useState, useRef } from "react";
import { getToken } from "../utils/auth";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faChevronDown } from "@fortawesome/free-solid-svg-icons";

export default function CountryDropdown({ value = [], onChange }) {
   const [countries, setCountries] = useState([]);
   const [filtered, setFiltered] = useState([]);
   const [open, setOpen] = useState(false);
   const [selected, setSelected] = useState(value);
   const [query, setQuery] = useState("");
   const boxRef = useRef(null);
   const BASE_URL = import.meta.env.VITE_BASE_URL;

   useEffect(() => {
      setSelected(value);
   }, [value]);

   // Fetch countries
   useEffect(() => {
      const token = getToken();
      fetch(`${BASE_URL}/api/addresses/countries`, {
         headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
         },
      })
         .then((res) => res.json())
         .then((data) => {
            setCountries(data);
            setFiltered(data);
         })
         .catch((e) => console.error("Countries fetch failed:", e));
   }, []);

   // Close dropdown if clicked outside
   useEffect(() => {
      const handler = (e) => {
         if (boxRef.current && !boxRef.current.contains(e.target))
            setOpen(false);
      };
      document.addEventListener("mousedown", handler);
      return () => document.removeEventListener("mousedown", handler);
   }, []);

   // Filter countries
   const filterList = (value) => {
      setQuery(value);
      const v = value.toLowerCase();
      setFiltered(countries.filter((c) => c.toLowerCase().includes(v)));
   };

   // Toggle selection
   const toggleCountry = (c) => {
      let next;
      if (selected.includes(c)) {
         next = selected.filter((x) => x !== c);
      } else {
         next = [...selected, c];
      }
      setSelected(next);
      onChange?.(next); // send array of selected countries
   };

   // Reset to default
   const resetToDefault = () => {
      setSelected([]);
      onChange?.([]);
      setQuery("");
      setFiltered(countries);
      setOpen(false); // close dropdown
   };

   // Label
   const label =
      selected.length === 0
         ? "Country"
         : selected.length === 1
            ? `Country: ${selected[0]}`
            : `Country: ${selected.length} selected`;

   return (
      <div className="relative w-auto min-w-[160px]" ref={boxRef}>
         <button
            onClick={() => setOpen(!open)}
            className="w-full flex justify-between items-center px-2 py-2 rounded-md bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 text-bas-black dark:text-white text-left font-medium"
         >
            <span className="pr-4">{label}</span>
            <FontAwesomeIcon
               icon={faChevronDown}
               className={`transition-transform duration-200 ${open ? "rotate-180" : ""
                  }`}
               style={{ fontSize: "0.7rem" }}
            />
         </button>

         {open && (
            <div className="absolute z-50 mt-1 w-full bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-md shadow-lg max-h-64 overflow-hidden">
               {/* Reset button */}
               <div className="p-2 border-b bg-white dark:bg-neutral-800 border-gray-200 dark:border-neutral-700 sticky top-0 z-10">
                  <button
                     onClick={resetToDefault}
                     className="w-full px-2 py-1 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-md transition-colors"
                  >
                     Reset
                  </button>
               </div>

               {/* Search input */}
               <div className="p-2 border-b bg-white dark:bg-neutral-800 border-gray-200 dark:border-neutral-700 sticky top-[45px] z-10">
                  <input
                     value={query}
                     onChange={(e) => filterList(e.target.value)}
                     placeholder="Search country..."
                     className="w-full px-2 py-1 border border-gray-300 rounded-md text-sm"
                     type="text"
                  />
               </div>

               {/* Country list */}
               <ul className="max-h-52 overflow-y-auto">
                  {filtered.map((c) => (
                     <li
                        key={c}
                        className="cursor-pointer px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-2"
                        onClick={() => toggleCountry(c)}
                     >
                        <input
                           type="checkbox"
                           checked={selected.includes(c)}
                           onChange={() => toggleCountry(c)}
                        />
                        {c}
                     </li>
                  ))}
                  {filtered.length === 0 && (
                     <li className="px-3 py-2 text-gray-500 text-sm">
                        No matches
                     </li>
                  )}
               </ul>
            </div>
         )}
      </div>
   );
}
