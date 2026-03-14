import { Switch, Route, Router as WouterRouter } from "wouter"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { Toaster } from "@/components/ui/toaster"
import { TooltipProvider } from "@/components/ui/tooltip"
import NotFound from "@/pages/not-found"

// Import Pages
import Home from "@/pages/Home"
import Track from "@/pages/Track"
import BookShipment from "@/pages/Book"
import CustomerDashboard from "@/pages/customer/Dashboard"
import AdminDashboard from "@/pages/admin/AdminDashboard"
import AdminShipments from "@/pages/admin/AdminShipments"
import ShipmentDetail from "@/pages/ShipmentDetail"
import Profile from "@/pages/Profile"
import Notifications from "@/pages/Notifications"
import AdminPricing from "@/pages/admin/AdminPricing"
import AdminZones from "@/pages/admin/AdminZones"
import AdminAnalytics from "@/pages/admin/AdminAnalytics"
import AdminUsers from "@/pages/admin/AdminUsers"
import AgentDashboard from "@/pages/agent/AgentDashboard"

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
})

function Router() {
  return (
    <Switch>
      {/* Public Routes */}
      <Route path="/" component={Home} />
      <Route path="/track" component={Track} />
      <Route path="/track/:id" component={Track} />

      {/* Customer Protected Routes */}
      <Route path="/book" component={BookShipment} />
      <Route path="/dashboard" component={CustomerDashboard} />
      <Route path="/shipment/:id" component={ShipmentDetail} />
      <Route path="/profile" component={Profile} />
      <Route path="/notifications" component={Notifications} />
      
      {/* Admin Protected Routes */}
      <Route path="/admin" component={AdminDashboard} />
      <Route path="/admin/shipments" component={AdminShipments} />
      <Route path="/admin/pricing" component={AdminPricing} />
      <Route path="/admin/zones" component={AdminZones} />
      <Route path="/admin/analytics" component={AdminAnalytics} />
      <Route path="/admin/users" component={AdminUsers} />
      
      {/* Agent Routes map to same Admin layout logically but with different access rights handling internal to the components */}
      <Route path="/agent" component={AgentDashboard} />

      {/* Fallback */}
      <Route component={NotFound} />
    </Switch>
  )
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
  )
}

export default App
