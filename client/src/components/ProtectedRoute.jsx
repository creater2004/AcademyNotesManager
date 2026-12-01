import React from "react";
import { Navigate } from "react-router-dom";
export default function ProtectedRoute({ user, children, admin = false }) {
  if (!user || user.status !== "approved") return <Navigate to="/" replace />;
  if (admin && user.role !== "admin") return <Navigate to="/" replace />;
  return children;
}
