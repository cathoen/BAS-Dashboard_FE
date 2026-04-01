import { useEffect, useRef, useState } from "react";
import { getToken } from "../utils/auth";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faChevronDown } from "@fortawesome/free-solid-svg-icons";

export default function IncotermDropdown({ value = [], onChange }) {
   const [incoterms, setIncoterms] = useState([]);
   const [filtered, setFiltered] = useState([]);
   const [open, setOpen] = useState(false);
   const [selected, setSelected] = useState(value);
   const [query, setQuery] = useState("");
   const boxRef = useRef(null);
   const BASE_URL = import.meta.env.VITE_BASE_URL;

   useEffect(() => {
      setSelected(value);
   }, [value]);

   // Fetch incoterms
   useEffect(() => {
      const token = getToken();
      fetch(`${BASE_URL}/api/incoterms`, {
         headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
         },
      })
         .then((res) => res.json())
         .then((data) => {
            setIncoterms(data);
            setFiltered(data);
         })
         .catch((err) => console.error("Error fetching incoterms:", err));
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

   // Filter incoterms
   const filterList = (value) => {
      setQuery(value);
      const lower = value.toLowerCase();
      setFiltered(incoterms.filter((i) => i.toLowerCase().includes(lower)));
   };

   // Toggle selection
   const toggleIncoterm = (i) => {
      let next;
      if (selected.includes(i)) next = selected.filter((x) => x !== i);
      else next = [...selected, i];

      setSelected(next);
      onChange?.(next);
   };

   // Reset selections
   const resetSelection = () => {
      setSelected([]);
      setQuery("");
      setFiltered(incoterms);
      onChange?.([]);
      setOpen(false);
   };

   // Label
   const label =
      selected.length === 0
         ? "Incoterms"
         : selected.length === 1
            ? `Incoterm: ${selected[0]}`
            : `Incoterm: ${selected.length} selected`;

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
                     onClick={resetSelection}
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
                     placeholder="Search incoterm..."
                     className="w-full px-2 py-1 border border-gray-300 rounded-md text-sm"
                     type="text"
                  />
               </div>

               {/* Incoterm list */}
               <ul className="max-h-52 overflow-y-auto">
                  {filtered.map((i) => (
                     <li
                        key={i}
                        className="cursor-pointer px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-2"
                        onClick={() => toggleIncoterm(i)}
                     >
                        <input
                           type="checkbox"
                           checked={selected.includes(i)}
                           onChange={() => toggleIncoterm(i)}
                        />
                        {i}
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
