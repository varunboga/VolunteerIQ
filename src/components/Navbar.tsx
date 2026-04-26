import { Link, useNavigate } from "react-router-dom";
import { Heart, LogOut, Map, BarChart3, LayoutDashboard, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";

export const Navbar = () => {
  const { user, role, signOut } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/80 backdrop-blur-md">
      <div className="container flex h-16 items-center justify-between">
        <Link to="/" className="flex items-center gap-2 font-bold text-lg">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg gradient-hero">
            <Heart className="h-5 w-5 text-white" fill="currentColor" />
          </div>
          <span>VolunteerIQ</span>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          <Link to="/map">
            <Button variant="ghost" size="sm"><Map className="h-4 w-4 mr-2" />Live Map</Button>
          </Link>
          <Link to="/impact">
            <Button variant="ghost" size="sm"><BarChart3 className="h-4 w-4 mr-2" />Impact</Button>
          </Link>
          {user && role === "ngo" && (
            <Link to="/ngo/dashboard">
              <Button variant="ghost" size="sm"><LayoutDashboard className="h-4 w-4 mr-2" />Dashboard</Button>
            </Link>
          )}
          {user && role === "volunteer" && (
            <>
              <Link to="/volunteer/dashboard">
                <Button variant="ghost" size="sm"><LayoutDashboard className="h-4 w-4 mr-2" />Dashboard</Button>
              </Link>
              <Link to="/volunteer/profile">
                <Button variant="ghost" size="sm"><User className="h-4 w-4 mr-2" />Profile</Button>
              </Link>
            </>
          )}
        </nav>

        <div className="flex items-center gap-2">
          {user ? (
            <Button variant="outline" size="sm" onClick={async () => { await signOut(); navigate("/"); }}>
              <LogOut className="h-4 w-4 mr-2" />Sign Out
            </Button>
          ) : (
            <>
              <Link to="/login"><Button variant="ghost" size="sm">Log In</Button></Link>
              <Link to="/signup"><Button size="sm" className="gradient-hero text-white border-0">Get Started</Button></Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
