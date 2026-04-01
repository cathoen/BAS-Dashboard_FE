import { useState, useRef, useEffect } from "react";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import "../styles/timeRangeFilter.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faChevronDown } from "@fortawesome/free-solid-svg-icons";

export default function TimeRangeFilter({ startDate: propStartDate, endDate: propEndDate, onApply }) {
  const boxRef = useRef(null);

  // Default start & end of current month 
  const now = new Date();
  const defaultStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const defaultEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);

  const [open, setOpen] = useState(false);
  const [startDate, setStartDate] = useState(propStartDate ?? null);
  const [endDate, setEndDate] = useState(propEndDate ?? null);

  function formatDate(date) {
    if (!date) return "";
    const d = new Date(date);
    const day = String(d.getDate()).padStart(2, "0");
    const month = d.toLocaleString("en-US", { month: "short" });
    const year = d.getFullYear();
    return `${day} ${month} ${year}`;
  }

  function formatLabel(start, end) {
    if (start && end) return `Time Period: ${formatDate(start)} to ${formatDate(end)}`;
    else if (start && !end) return `Time Period: ${formatDate(start)} to Now`;
    else if (!start && end) return `Time Period: Until ${formatDate(end)}`;
    else return "Time Period";
  }

  const [label, setLabel] = useState(formatLabel(propStartDate, propEndDate));

  // Sync props
  useEffect(() => {
    setStartDate(propStartDate ?? null);
    setEndDate(propEndDate ?? null);
    setLabel(formatLabel(propStartDate, propEndDate));
  }, [propStartDate, propEndDate]);

  // Close dropdown if clicked outside
  useEffect(() => {
    const handler = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const applyFilter = () => {
    setOpen(false);
    setLabel(formatLabel(startDate, endDate));
    onApply?.({ startDate, endDate });
  };

  const resetFilter = () => {
    setStartDate(defaultStart);
    setEndDate(defaultEnd);
    setLabel(formatLabel(defaultStart, defaultEnd));
    setOpen(false);
    onApply?.({ startDate: defaultStart, endDate: defaultEnd });
  };

  return (
    <div className="relative w-auto time-filter" ref={boxRef}>
      <button
        onClick={() => setOpen(!open)}
        className="w-full px-2 py-2 rounded-md bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 text-bas-black dark:text-white text-left font-medium flex justify-between items-center"
      >
        <span className="pr-4">{label}</span>
        <FontAwesomeIcon
          icon={faChevronDown}
          className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`}
          style={{ fontSize: "0.7rem" }}
        />
      </button>

      {open && (
        <div className="absolute z-50 mt-1 w-full bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-md shadow-lg p-3 space-y-3 time-filter-dropdown">
          <div className="flex flex-col space-y-2">
            <label className="text-sm font-semibold text-gray-700 dark:text-gray-200">Start Date</label>
            <DatePicker
              selected={startDate}
              onChange={setStartDate}
              placeholderText="Select start date"
              dateFormat="dd-MM-yyyy"
              className="date-input"
              isClearable
            />

            <label className="text-sm font-semibold mt-2 text-gray-700 dark:text-gray-200">End Date</label>
            <DatePicker
              selected={endDate}
              onChange={setEndDate}
              placeholderText="Select end date"
              dateFormat="dd-MM-yyyy"
              className="date-input"
              isClearable
            />
          </div>

          <div className="flex justify-between gap-2 mt-3">
            <button onClick={resetFilter} className="reset-btn">Reset</button>
            <button onClick={applyFilter} className="apply-btn">Apply</button>
          </div>
        </div>
      )}
    </div>
  );
}