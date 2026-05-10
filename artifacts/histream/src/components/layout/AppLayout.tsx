import React, { useEffect } from "react";
import { Navbar } from "./Navbar";
import { useAuth } from "@/contexts/AuthContext";
import { useLocation } from "wouter";
import { Loader2 } from "lucide-react";

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { token, isLoading, activeProfileId } = useAuth();
  const [location, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading && !token && location !== "/login" && location !== "/register") {
      setLocation("/login");
    }
  }, [token, isLoading, location, setLocation]);

  useEffect(() => {
    if (token && !isLoading && !activeProfileId && location !== "/profile" && location !== "/login" && location !== "/register") {
      setLocation("/profile");
    }
  }, [token, isLoading, activeProfileId, location, setLocation]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const hideNavbar = location === "/login" || location === "/register" || location.startsWith("/watch/");

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {!hideNavbar && <Navbar />}
      <main className="flex-1 flex flex-col">
        {children}
      </main>
    </div>
  );
}
