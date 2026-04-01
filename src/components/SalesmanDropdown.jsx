import { useEffect, useRef, useState } from "react";
import { getToken } from "../utils/auth";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faChevronDown } from "@fortawesome/free-solid-svg-icons";

export default function SalesmanDropdown({ value = [], onChange }) {
   const [salesmen, setSalesmen] = useState([]);
   const [filtered, setFiltered] = useState([]);
   const [open, setOpen] = useState(false);
   const [selected, setSelected] = useState(value);
   const [query, setQuery] = useState("");
   const boxRef = useRef(null);
   const BASE_URL = import.meta.env.VITE_BASE_URL;

   useEffect(() => {
      setSelected(value);
   }, [value]);

   // Fetch salesmen
   useEffect(() => {
      const token = getToken();

      fetch(`${BASE_URL}/api/salesmen`, {
         headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
         },
      })
         .then((res) => res.json())
         .then((data) => {
            setSalesmen(data);
            setFiltered(data);
         })
         .catch((err) => console.error("Error fetching salesmen:", err));
   }, []);

   // Close if clicked outside
   useEffect(() => {
      const handler = (e) => {
         if (boxRef.current && !boxRef.current.contains(e.target))
            setOpen(false);
      };
      document.addEventListener("mousedown", handler);
      return () => document.removeEventListener("mousedown", handler);
   }, []);

   // Filtering
   const filterList = (value) => {
      setQuery(value);
      const v = value.toLowerCase();
      setFiltered(salesmen.filter((s) => s.name.toLowerCase().includes(v)));
   };

   // Toggle selection
   const toggleSelection = (s) => {
      let updated;
      if (selected.includes(s.uuid)) {
         updated = selected.filter((id) => id !== s.uuid);
      } else {
         updated = [...selected, s.uuid];
      }
      setSelected(updated);
      onChange?.(updated); // send array of uuids to parent
   };

   // Reset selections
   const resetToDefault = () => {
      setSelected([]);
      setQuery("");
      setFiltered(salesmen);
      setOpen(false);
      onChange?.([]); // no salesman selected
   };

   // Label text
   const label =
      selected.length === 0
         ? "Salesmen"
         : selected.length === 1
            ? `Salesman: ${salesmen.find((s) => s.uuid === selected[0])?.name || ""
            }`
            : `Salesmen: ${selected.length} selected`;

   return (
      <div className="relative inline-block w-auto min-w-40" ref={boxRef}>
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
               {/* Reset */}
               <div className="p-2 border-b bg-white dark:bg-neutral-800 border-gray-200 dark:border-neutral-700 sticky top-0 z-10">
                  <button
                     onClick={resetToDefault}
                     className="w-full px-2 py-1 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-md transition-colors"
                  >
                     Reset
                  </button>
               </div>

               {/* Search bar */}
               <div className="p-2 border-b bg-white dark:bg-neutral-800 border-gray-200 dark:border-neutral-700 sticky top-0">
                  <input
                     value={query}
                     onChange={(e) => filterList(e.target.value)}
                     placeholder="Search salesman..."
                     className="w-full px-2 py-1 border border-gray-300 rounded-md text-sm"
                     type="text"
                  />
               </div>

               {/* Salesman list */}
               <ul className="max-h-52 overflow-y-auto">
                  {filtered.map((s) => (
                     <li
                        key={s.uuid}
                        className="cursor-pointer px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-2"
                     >
                        <input
                           type="checkbox"
                           checked={selected.includes(s.uuid)}
                           onChange={() => toggleSelection(s)}
                           className="cursor-pointer"
                        />
                        <span
                           onClick={() => toggleSelection(s)}
                           className="cursor-pointer"
                        >
                           {s.name}
                        </span>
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
