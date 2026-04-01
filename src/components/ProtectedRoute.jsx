import { Navigate } from "react-router-dom";
import { getToken, getUser } from "../utils/auth";

export default function ProtectedRoute({ children }) {
  const user = getToken();
  return user ? children : <Navigate to="/login" replace />;
}
