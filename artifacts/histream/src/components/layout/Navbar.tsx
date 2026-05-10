import React from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { Search, Bell, User, LogOut, UserCircle, Settings, Film } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function Navbar() {
  const { user, logout, activeProfileId } = useAuth();
  const [, setLocation] = useLocation();
  const [scrolled, setScrolled] = React.useState(false);

  React.useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 60);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleLogout = () => {
    logout();
    setLocation("/login");
  };

  return (
    <header className={`fixed top-0 left-0 right-0 z-50 flex h-16 items-center px-4 md:px-8 transition-all duration-300 ${scrolled ? "bg-background/95 backdrop-blur-sm shadow-lg" : "bg-gradient-to-b from-black/80 to-transparent"}`}>
      <div className="flex items-center gap-8 w-full">
        <Link href="/" className="text-primary font-bold text-2xl tracking-tighter">
          HISTREAM
        </Link>
        
        {activeProfileId && (
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-muted-foreground">
            <Link href="/" className="hover:text-foreground transition-colors">Home</Link>
            <Link href="/browse?type=series" className="hover:text-foreground transition-colors">Series</Link>
            <Link href="/browse?type=movie" className="hover:text-foreground transition-colors">Movies</Link>
            <Link href="/browse" className="hover:text-foreground transition-colors">Browse</Link>
          </nav>
        )}

        <div className="ml-auto flex items-center gap-4">
          {activeProfileId && (
            <>
              <Link href="/browse" className="text-muted-foreground hover:text-foreground transition-colors">
                <Search className="h-5 w-5" />
              </Link>
              <button className="text-muted-foreground hover:text-foreground transition-colors">
                <Bell className="h-5 w-5" />
              </button>
            </>
          )}

          {user && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 outline-none">
                  <div className="h-8 w-8 rounded-sm bg-primary/20 border border-primary/50 flex items-center justify-center overflow-hidden">
                    <User className="h-5 w-5 text-primary" />
                  </div>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48 bg-background border-border">
                <DropdownMenuLabel>{user.name}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => setLocation("/profile")} className="cursor-pointer">
                  <UserCircle className="mr-2 h-4 w-4" />
                  <span>Switch Profile</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setLocation("/account")} className="cursor-pointer">
                  <Settings className="mr-2 h-4 w-4" />
                  <span>Account</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setLocation("/manage")} className="cursor-pointer">
                  <Film className="mr-2 h-4 w-4" />
                  <span>Manage Videos</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="cursor-pointer text-destructive focus:text-destructive">
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Sign out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>
    </header>
  );
}
