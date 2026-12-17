/**
 * Login state for the whole app: the logged-in user, login/logout, switching student/grader role, and
 * restoring the session after a page reload.
 */
import React, { createContext, useEffect, useState } from "react";
import {
  clearAuthToken,
  getAuthToken,
  setAuthToken,
  setUnauthorizedHandler,
} from "../api/apiClient";
import { normalizeAuthUser } from "../utils/helpers";
import { switchUserRole } from "../api/authApi";

const STORAGE_KEY = "user";

export const AuthContext = createContext(null);

/** Provides the logged-in user and login/logout functions to every screen. */
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Saves the token and user after a successful login.
  const login = async (userData, token) => {
    if (!token) {
      throw new Error("Login did not return an access token. Restart the API and try again.");
    }
    setAuthToken(token);
    const normalized = normalizeAuthUser(userData);
    setUser(normalized);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    } catch (e) {
      console.error("Failed to save user", e);
    }
  };

  // Clears the user and token (log out).
  const logout = async () => {
    setUser(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      console.error("Failed to clear user", e);
    }
    clearAuthToken();
  };

  /** Student <-> Grader of the same person: swaps the session to the linked account. */
  const switchRole = async (role) => {
    const response = await switchUserRole(role);
    await login(response?.user || response?.User, response?.token || response?.Token);
    return response;
  };

  // Updates the saved user details (e.g. after a role switch).
  const updateStoredUser = async (userData) => {
    const normalized = normalizeAuthUser(userData);
    setUser(normalized);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    } catch (e) {
      console.error("Failed to save user", e);
    }
  };

  // On start-up: restores the saved user if a token is still stored.
  const loadUser = async () => {
    try {
      const savedUser = localStorage.getItem(STORAGE_KEY);
      const token = getAuthToken();
      if (savedUser && token) {
        setUser(normalizeAuthUser(JSON.parse(savedUser)));
      } else {
        localStorage.removeItem(STORAGE_KEY);
        clearAuthToken();
        setUser(null);
      }
    } catch (error) {
      console.log("Failed to load user:", error?.message);
    } finally {
      setIsLoading(false);
    }
  };

  // Logs out automatically when the API says the login expired, and restores the saved user on first load.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      logout();
    });
    loadUser();
    return () => setUnauthorizedHandler(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout, updateStoredUser, switchRole }}>
      {children}
    </AuthContext.Provider>
  );
};
