import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AuthContext } from "./auth";
import api from "../services/api";

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem("rcc_admin_user");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [authenticated, setAuthenticated] = useState(() => {
    try {
      return Boolean(localStorage.getItem("rcc_admin_user") && localStorage.getItem("rcc_admin_token"));
    } catch {
      return false;
    }
  });
  const [authChecked, setAuthChecked] = useState(() => {
    try {
      return Boolean(localStorage.getItem("rcc_admin_user") && localStorage.getItem("rcc_admin_token"));
    } catch {
      return false;
    }
  });
  const isAdminRoute = location.pathname.startsWith("/admin");
  const isLoginRoute = location.pathname === "/admin/login";
  const loading = isAdminRoute && !isLoginRoute && !authChecked;

  useEffect(() => {
    const handleSessionExpired = () => {
      setAuthenticated(false);
      setUser(null);
      localStorage.removeItem("rcc_admin_token");
      localStorage.removeItem("rcc_admin_user");
      navigate("/admin/login", { replace: true });
    };

    window.addEventListener("rcc:session-expired", handleSessionExpired);
    return () => window.removeEventListener("rcc:session-expired", handleSessionExpired);
  }, [navigate]);

  useEffect(() => {
    if (!isAdminRoute || isLoginRoute) return undefined;
    let active = true;

    async function verify() {
      try {
        const res = await api.adminGetProfile();
        if (active && res?.data) {
          setUser(res.data);
          setAuthenticated(true);
          localStorage.setItem("rcc_admin_user", JSON.stringify(res.data));
        }
      } catch (err) {
        if (active && err?.status === 401) {
          console.warn("Session check failed or expired:", err.message);
          setUser(null);
          setAuthenticated(false);
          localStorage.removeItem("rcc_admin_token");
          localStorage.removeItem("rcc_admin_user");
        }
      } finally {
        if (active) setAuthChecked(true);
      }
    }
    verify();
    return () => {
      active = false;
    };
  }, [isAdminRoute, isLoginRoute]);

  const login = async (email, password) => {
    const res = await api.adminLogin(email, password);
    if (!res?.user) {
      throw new Error("Sign-in response was incomplete. Please try again.");
    }

    setUser(res.user);
    setAuthenticated(true);
    setAuthChecked(true);
    return res;
  };

  const logout = async () => {
    try {
      await api.adminLogout();
    } catch (error) {
      console.error("Could not confirm server logout.", error);
    }
    setAuthenticated(false);
    setUser(null);
    localStorage.removeItem("rcc_admin_token");
    localStorage.removeItem("rcc_admin_user");
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: authenticated && !!user,
        loading,
        login,
        logout,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
