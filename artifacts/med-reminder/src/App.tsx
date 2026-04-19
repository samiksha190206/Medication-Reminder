import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import LoginPage from "@/pages/login";
import RegisterPage from "@/pages/register";
import DashboardPage from "@/pages/dashboard";
import MedicationsPage from "@/pages/medications";
import RemindersPage from "@/pages/reminders";
import HealthPage from "@/pages/health";
import ReportsPage from "@/pages/reports";
import CaregiversPage from "@/pages/caregivers";
import { Layout } from "@/components/Layout";
import { useAuth } from "@/hooks/useAuth";
import { useNotifications } from "@/hooks/useNotifications";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30000,
    },
  },
});

function AuthGuard({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  useNotifications(isAuthenticated);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    setTimeout(() => setLocation("/login"), 0);
    return null;
  }

  return <Layout>{children}</Layout>;
}

function Router() {
  return (
    <Switch>
      <Route path="/login" component={LoginPage} />
      <Route path="/register" component={RegisterPage} />
      <Route path="/">
        {() => (
          <AuthGuard>
            <DashboardPage />
          </AuthGuard>
        )}
      </Route>
      <Route path="/medications">
        {() => (
          <AuthGuard>
            <MedicationsPage />
          </AuthGuard>
        )}
      </Route>
      <Route path="/reminders">
        {() => (
          <AuthGuard>
            <RemindersPage />
          </AuthGuard>
        )}
      </Route>
      <Route path="/health">
        {() => (
          <AuthGuard>
            <HealthPage />
          </AuthGuard>
        )}
      </Route>
      <Route path="/reports">
        {() => (
          <AuthGuard>
            <ReportsPage />
          </AuthGuard>
        )}
      </Route>
      <Route path="/caregivers">
        {() => (
          <AuthGuard>
            <CaregiversPage />
          </AuthGuard>
        )}
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
