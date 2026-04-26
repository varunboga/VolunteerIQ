import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import Index from "./pages/Index.tsx";
import NotFound from "./pages/NotFound.tsx";
import Login from "./pages/Login.tsx";

import Signup from "./pages/Signup.tsx";
import NgoDashboard from "./pages/NgoDashboard.tsx";
import VolunteerDashboard from "./pages/VolunteerDashboard.tsx";
import VolunteerProfile from "./pages/VolunteerProfile.tsx";
import LiveMap from "./pages/LiveMap.tsx";
import Impact from "./pages/Impact.tsx";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner position="top-right" richColors />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/map" element={<LiveMap />} />
            <Route path="/impact" element={<Impact />} />
            <Route path="/ngo/dashboard" element={<ProtectedRoute role="ngo"><NgoDashboard /></ProtectedRoute>} />
            <Route path="/volunteer/dashboard" element={<ProtectedRoute role="volunteer"><VolunteerDashboard /></ProtectedRoute>} />
            <Route path="/volunteer/profile" element={<ProtectedRoute role="volunteer"><VolunteerProfile /></ProtectedRoute>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
