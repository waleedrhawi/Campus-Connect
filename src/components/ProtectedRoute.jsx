import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { ErrorMessage, Loading } from "./StateMessage.jsx";

export default function ProtectedRoute({ role }) {
  const { user, ready } = useAuth();
  const location = useLocation();

  if (!ready) return <Loading />;
  if (!user)
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (role && user.role !== role)
    return (
      <section className="section container">
        <ErrorMessage message="You do not have permission to view this page." />
      </section>
    );
  return <Outlet />;
}
