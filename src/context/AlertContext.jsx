import React, { createContext, useState, useContext } from "react";
import Alert from "@mui/material/Alert";
import AlertTitle from "@mui/material/AlertTitle";

const AlertContext = createContext();
export const useAlert = () => useContext(AlertContext);

export const AlertProvider = ({ children }) => {
  const [alert, setAlert] = useState({
    visible: false,
    show: false,
    severity: "info",
    title: "",
    message: "",
  });

  const showAlert = ({ severity = "info", title = "", message = "" }) => {
    setAlert({ visible: true, show: false, severity, title, message });
    setTimeout(() => setAlert((prev) => ({ ...prev, show: true })), 10);
  };

  const hideAlert = () => {
    setAlert((prev) => ({ ...prev, show: false }));
    setTimeout(() => setAlert((prev) => ({ ...prev, visible: false })), 500);
  };

  return (
    <AlertContext.Provider value={{ showAlert, hideAlert }}>
      {children}
      {alert.visible && (
        <div
          className={`
            fixed top-6 left-1/2 z-50 min-w-[300px] max-w-sm
            transform -translate-x-1/2 transition-all duration-500
            ${alert.show ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-12"}
          `}
        >
          <Alert
            severity={alert.severity}
            onClose={hideAlert}
            className="shadow-xl text-lg font-semibold rounded-lg"
          >
            {alert.title && <AlertTitle>{alert.title}</AlertTitle>}
            {alert.message}
          </Alert>
        </div>
      )}
    </AlertContext.Provider>
  );
};