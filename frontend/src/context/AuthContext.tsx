
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";

import type { ReactNode } from "react";

import api from "../services/api";

import type {
  User,
  LoginData,
  RegisterData,
  AuthResponse,
  ProfileResponse,
} from "../types/auth";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (data: LoginData) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<
  AuthContextType | undefined
>(undefined);

export const AuthProvider = ({
  children,
}: {
  children: ReactNode;
}) => {
  const [user, setUser] = useState<User | null>(null);

  const [loading, setLoading] = useState(true);

  const logout = useCallback(() => {
    sessionStorage.removeItem("connecthub_token");
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const token = sessionStorage.getItem(
      "connecthub_token"
    );

    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const response =
        await api.get<ProfileResponse>("/auth/me");

      if (
        sessionStorage.getItem("connecthub_token") === token
      ) {
        setUser(response.data.user);
      }
    } catch {
      if (
        sessionStorage.getItem("connecthub_token") === token
      ) {
        logout();
      }
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = async (data: LoginData) => {
    const response = await api.post<AuthResponse>(
      "/auth/login",
      data
    );

    sessionStorage.setItem(
      "connecthub_token",
      response.data.token
    );

    setUser(response.data.user);
  };

  const register = async (data: RegisterData) => {
    const response = await api.post<AuthResponse>(
      "/auth/register",
      data
    );

    sessionStorage.setItem(
      "connecthub_token",
      response.data.token
    );

    setUser(response.data.user);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider"
    );
  }

  return context;
};
