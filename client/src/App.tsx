import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { useAuthStore } from "@/hooks/use-auth";
import { Layout } from "@/components/Layout";

// Pages
import Login from "@/pages/Login";
import RotationBoard from "@/pages/admin/RotationBoard";
import DealerManager from "@/pages/admin/DealerManager";
import Alerts from "@/pages/admin/Alerts";
import DealerDashboard from "@/pages/dealer/Dashboard";

function PrivateRoute({ component: Component, adminOnly = false }: { component: any; adminOnly?: boolean }) {
  const { user } = useAuthStore();

  if (!user) return <Redirect to="/" />;
  if (adminOnly && user.role !== "admin") return <Redirect to="/dashboard" />;
  
  return <Component />;
}

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Login} />
        
        {/* Dealer Routes */}
        <Route path="/dashboard">
          <PrivateRoute component={DealerDashboard} />
        </Route>

        {/* Admin Routes */}
        <Route path="/admin/dashboard">
          <PrivateRoute component={RotationBoard} adminOnly />
        </Route>
        <Route path="/admin/dealers">
          <PrivateRoute component={DealerManager} adminOnly />
        </Route>
        <Route path="/admin/alerts">
          <PrivateRoute component={Alerts} adminOnly />
        </Route>

        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
