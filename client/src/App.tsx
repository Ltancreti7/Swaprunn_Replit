import { Switch, Route, Redirect } from "wouter";
import { useStore } from "@/lib/store";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import AuthPage from "@/pages/auth";
import DealerDashboard from "@/pages/dealer/dashboard";
import CreateDelivery from "@/pages/dealer/create-delivery";
import JobFeed from "@/pages/driver/job-feed";
import ActiveJobs from "@/pages/driver/active-job";
import NotFound from "@/pages/not-found";
import Layout from "@/components/layout";

function PrivateRoute({ component: Component, role }: { component: any, role?: string }) {
  const { currentUser } = useStore();

  if (!currentUser) return <Redirect to="/" />;
  if (role && currentUser.role !== role && !(role === 'salesperson' && currentUser.role === 'dealer_admin')) {
    // Redirect to their home if wrong role
    return <Redirect to={currentUser.role === 'driver' ? '/driver/feed' : '/dealer/dashboard'} />;
  }

  return <Component />;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={AuthPage} />
      
      {/* Dealer Routes */}
      <Route path="/dealer/dashboard">
        <PrivateRoute component={DealerDashboard} role="salesperson" />
      </Route>
      <Route path="/dealer/create">
        <PrivateRoute component={CreateDelivery} role="salesperson" />
      </Route>

      {/* Driver Routes */}
      <Route path="/driver/feed">
        <PrivateRoute component={JobFeed} role="driver" />
      </Route>
      <Route path="/driver/active">
        <PrivateRoute component={ActiveJobs} role="driver" />
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Layout>
          <Router />
        </Layout>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
