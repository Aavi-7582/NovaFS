import { useContext } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";

const PrivateRoute = () => {
  const { user, loading } = useContext(AuthContext);

  // 1. Wait for AuthContext to finish checking localStorage/verifying tokens
  if (loading) {
    return (
      <div style={{ padding: "2rem", textAlign: "center" }}>
        <h3>Loading your session...</h3>
      </div>
    );
  }

  // 2. If user object exists, render the child routes using <Outlet />
  // 3. If user is null, bounce them straight to the login page
  return user ? <Outlet /> : <Navigate to="/login" replace />;
};

export default PrivateRoute;