import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import Dashboard from "./pages/Dashboard";
import Login from "./pages/Login";
import Offers from "./pages/Offers";
import Orders from "./pages/Orders";
import Geo from "./pages/Geo";
import ProductInsights from "./pages/ProductInsights";
import AlertsAnomalies from "./pages/AlertsAnomalies";
import AIPage from "./pages/AIPage";
import Logout from "./pages/Logout";
import ProtectedRoute from "./components/ProtectedRoute";
import { AlertProvider } from "./context/AlertContext";
import DashboardTV from "./pages/DashboardTV";

function App() {
  return (
    <AlertProvider>
    <Router>
      <Routes>
       
        <Route path="/" element={<Navigate to="/login" replace />} />

        <Route path="/login" element={<Login />} />

        <Route path="/dashtv" element={
          <ProtectedRoute><DashboardTV /></ProtectedRoute>
        } />
        <Route path="/dashboard" element={
          <ProtectedRoute><Dashboard /></ProtectedRoute>
        } />
        <Route path="/offers" element={
          <ProtectedRoute> <Offers /> </ProtectedRoute>
        }/>
        <Route path="/orders" element={
          <ProtectedRoute> <Orders /> </ProtectedRoute>
        } />
        <Route path="/geo" element={
          <ProtectedRoute> <Geo /> </ProtectedRoute>
        } />
        <Route path="/product-insights" element={
          <ProtectedRoute> <ProductInsights /> </ProtectedRoute>
        } />
        <Route path="/alerts-anomalies" element={
          <ProtectedRoute> <AlertsAnomalies /> </ProtectedRoute>
        } />
        <Route path="/ai-report" element={
          <ProtectedRoute> <AIPage /> </ProtectedRoute>
        } />
        <Route path="/logout" element={<Logout />} />
        {/* Fallback route */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Router>
    </AlertProvider>
  );
}

export default App;
