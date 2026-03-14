import { ReactNode } from "react"
import { Link, useLocation } from "wouter"
import { useAuth } from "@workspace/replit-auth-web"
import { Button } from "@/components/ui/button"
import { 
  LayoutDashboard, Package, Users, DollarSign, Map, BarChart3, 
  LogOut, ArrowLeft, Menu, Truck 
} from "lucide-react"

export function AdminLayout({ children }: { children: ReactNode }) {
  const [location] = useLocation()
  const { user, logout, isLoading } = useAuth()

  if (isLoading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;

  if (!user || !['admin', 'agent'].includes(user.role)) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-muted/30 p-4 text-center">
        <h1 className="text-3xl font-display font-bold text-foreground mb-2">Access Denied</h1>
        <p className="text-muted-foreground mb-6">You don't have permission to view the operations dashboard.</p>
        <Link href="/" className="text-primary hover:underline font-medium flex items-center gap-2">
          <ArrowLeft className="w-4 h-4" /> Return Home
        </Link>
      </div>
    )
  }

  const isAdmin = user.role === 'admin';

  const menuItems = isAdmin ? [
    { icon: LayoutDashboard, label: "Dashboard", href: "/admin" },
    { icon: Package, label: "Shipments", href: "/admin/shipments" },
    { icon: Users, label: "Users & Roles", href: "/admin/users" },
    { icon: DollarSign, label: "Pricing config", href: "/admin/pricing" },
    { icon: Map, label: "Delivery Zones", href: "/admin/zones" },
    { icon: BarChart3, label: "Analytics", href: "/admin/analytics" },
  ] : [
    { icon: Truck, label: "My Deliveries", href: "/agent" },
  ];

  return (
    <div className="min-h-screen flex bg-muted/20">
      {/* Sidebar - Desktop */}
      <aside className="hidden lg:flex w-64 flex-col bg-card border-r border-border shadow-sm">
        <div className="h-16 flex items-center px-6 border-b border-border">
          <Link href="/" className="flex items-center gap-2 group">
            <div className="bg-primary p-1.5 rounded-lg text-primary-foreground">
              <Package className="w-5 h-5" />
            </div>
            <span className="font-display font-bold text-lg tracking-tight text-foreground">
              {isAdmin ? 'Operations' : 'Agent Portal'}
            </span>
          </Link>
        </div>
        
        <div className="p-4 flex-1 overflow-y-auto">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-2">Menu</p>
            {menuItems.map((item) => {
              const Icon = item.icon
              const isActive = location === item.href || location.startsWith(item.href + '/')
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive 
                      ? "bg-primary/10 text-primary" 
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  <Icon className={`w-5 h-5 ${isActive ? "text-primary" : "text-muted-foreground"}`} />
                  {item.label}
                </Link>
              )
            })}
          </div>
        </div>

        <div className="p-4 border-t border-border">
          <div className="flex items-center gap-3 mb-4 px-2">
            <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold text-sm">
              {user.firstName?.[0] || 'U'}
            </div>
            <div className="flex-1 overflow-hidden">
              <p className="text-sm font-medium truncate">{user.firstName} {user.lastName}</p>
              <p className="text-xs text-muted-foreground capitalize">{user.role}</p>
            </div>
          </div>
          <Button variant="outline" className="w-full justify-start text-muted-foreground" onClick={logout}>
            <LogOut className="w-4 h-4 mr-2" /> Log Out
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* Mobile Header */}
        <header className="lg:hidden h-16 bg-card border-b border-border flex items-center px-4 justify-between sticky top-0 z-30">
          <Link href="/" className="flex items-center gap-2">
            <Package className="w-6 h-6 text-primary" />
            <span className="font-display font-bold text-lg">Operations</span>
          </Link>
          {/* Menu logic would go here for mobile */}
          <Button variant="ghost" size="icon">
            <Menu className="w-6 h-6" />
          </Button>
        </header>

        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  )
}
