import { useState } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import AuthPage from "./components/AuthPage";
import StudentDashboard from "./components/StudentDashboard";
import TeacherDashboard from "./components/TeacherDashboard";

const queryClient = new QueryClient();

type UserRole = 'student' | 'teacher' | null;

interface UserData {
  role: UserRole;
  data: any;
}

const App = () => {
  const [user, setUser] = useState<UserData>({ role: null, data: null });

  const handleLogin = (role: 'student' | 'teacher', data: any) => {
    setUser({ role, data });
  };

  const handleLogout = () => {
    setUser({ role: null, data: null });
  };

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        
        {!user.role && (
          <AuthPage onLogin={handleLogin} />
        )}
        
        {user.role === 'student' && (
          <StudentDashboard 
            studentData={user.data} 
            onLogout={handleLogout} 
          />
        )}
        
        {user.role === 'teacher' && (
          <TeacherDashboard 
            teacherData={user.data} 
            onLogout={handleLogout} 
          />
        )}
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;