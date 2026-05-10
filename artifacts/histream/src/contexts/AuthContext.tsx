import React, { createContext, useContext, useState, useEffect } from "react";
import { User, useGetMe, getGetMeQueryKey, setAuthTokenGetter } from "@workspace/api-client-react";

interface AuthContextType {
  token: string | null;
  user: User | null;
  activeProfileId: number | null;
  login: (token: string, user: User) => void;
  logout: () => void;
  setActiveProfile: (id: number) => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem("histream_token"));
  const [activeProfileId, setActiveProfileIdState] = useState<number | null>(() => {
    const stored = localStorage.getItem("histream_profile_id");
    return stored ? parseInt(stored, 10) : null;
  });

  // Set the global fetch token getter
  useEffect(() => {
    setAuthTokenGetter(() => localStorage.getItem("histream_token"));
  }, []);

  const { data: user, isLoading: isUserLoading, isError } = useGetMe({
    query: {
      queryKey: getGetMeQueryKey(),
      enabled: !!token,
      retry: false
    }
  });

  useEffect(() => {
    if (isError) {
      logout();
    }
  }, [isError]);

  const login = (newToken: string, newUser: User) => {
    localStorage.setItem("histream_token", newToken);
    setToken(newToken);
  };

  const logout = () => {
    localStorage.removeItem("histream_token");
    localStorage.removeItem("histream_profile_id");
    setToken(null);
    setActiveProfileIdState(null);
  };

  const setActiveProfile = (id: number) => {
    localStorage.setItem("histream_profile_id", id.toString());
    setActiveProfileIdState(id);
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        user: user ?? null,
        activeProfileId,
        login,
        logout,
        setActiveProfile,
        isLoading: isUserLoading && !!token,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
