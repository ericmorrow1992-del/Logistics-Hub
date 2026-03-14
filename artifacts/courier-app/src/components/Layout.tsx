import { ReactNode } from "react"
import { Link, useLocation } from "wouter"
import { useAuth } from "@workspace/replit-auth-web"
import { Button } from "@/components/ui/button"
import { Package, Bell, Menu, User, LogOut, ChevronDown, LayoutDashboard, Truck } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"

export function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation()
  const { user, isAuthenticated, login, logout, isLoading } = useAuth()

  const navLinks = [
    { label: "Home", href: "/" },
    { label: "Track Shipment", href: "/track" },
  ]

  if (isAuthenticated && user?.role === 'customer') {
    navLinks.push({ label: "Book Delivery", href: "/book" })
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Navbar */}
      <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/80 backdrop-blur-xl supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2 group">
              <div className="bg-primary/10 p-2 rounded-xl group-hover:bg-primary/20 transition-colors">
                <Package className="w-6 h-6 text-primary" />
              </div>
              <span className="font-display font-bold text-xl tracking-tight text-foreground">CourierPro</span>
            </Link>

            <nav className="hidden md:flex items-center gap-1 ml-4">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`px-4 py-2 rounded-full text-sm font-medium transition-colors hover:bg-muted ${
                    location === link.href ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            {!isLoading && (
              <>
                {isAuthenticated ? (
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" size="icon" className="relative rounded-full text-muted-foreground hover:text-foreground">
                      <Bell className="w-5 h-5" />
                      <span className="absolute top-2 right-2 w-2 h-2 bg-destructive rounded-full" />
                    </Button>
                    
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="outline" className="gap-2 rounded-full pl-3 pr-4 h-10 border-border/50 shadow-sm hover:bg-muted">
                          <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold text-xs">
                            {user?.firstName?.[0] || user?.username?.[0] || 'U'}
                          </div>
                          <span className="font-medium text-sm truncate max-w-[100px]">
                            {user?.firstName || user?.username}
                          </span>
                          <ChevronDown className="w-4 h-4 text-muted-foreground" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-56 mt-2">
                        <DropdownMenuLabel className="font-normal">
                          <div className="flex flex-col space-y-1">
                            <p className="text-sm font-medium leading-none">{user?.firstName} {user?.lastName}</p>
                            <p className="text-xs leading-none text-muted-foreground">@{user?.username}</p>
                          </div>
                        </DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        {user?.role === 'admin' && (
                          <DropdownMenuItem asChild>
                            <Link href="/admin" className="cursor-pointer flex items-center gap-2">
                              <LayoutDashboard className="w-4 h-4" /> Admin Dashboard
                            </Link>
                          </DropdownMenuItem>
                        )}
                        {user?.role === 'agent' && (
                          <DropdownMenuItem asChild>
                            <Link href="/agent" className="cursor-pointer flex items-center gap-2">
                              <Truck className="w-4 h-4" /> Agent Dashboard
                            </Link>
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem asChild>
                          <Link href="/dashboard" className="cursor-pointer flex items-center gap-2">
                            <Package className="w-4 h-4" /> My Shipments
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                          <Link href="/profile" className="cursor-pointer flex items-center gap-2">
                            <User className="w-4 h-4" /> Profile Settings
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={logout} className="text-destructive focus:text-destructive cursor-pointer flex items-center gap-2">
                          <LogOut className="w-4 h-4" /> Log out
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                ) : (
                  <Button onClick={login} className="rounded-full px-6 font-semibold shadow-md shadow-primary/20 hover:shadow-lg hover:shadow-primary/30 transition-all hover:-translate-y-0.5">
                    Log In
                  </Button>
                )}
              </>
            )}

            {/* Mobile Menu */}
            <Sheet>
              <SheetTrigger asChild className="md:hidden">
                <Button variant="ghost" size="icon">
                  <Menu className="w-5 h-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-72">
                <div className="flex flex-col gap-4 mt-8">
                  {navLinks.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      className={`text-lg font-medium p-2 rounded-lg ${
                        location === link.href ? "bg-muted text-primary" : "text-foreground"
                      }`}
                    >
                      {link.label}
                    </Link>
                  ))}
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full">
        {children}
      </main>

      {/* Footer */}
      <footer className="bg-foreground text-background py-12 mt-auto">
        <div className="container mx-auto px-4 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="col-span-1 md:col-span-2">
            <Link href="/" className="flex items-center gap-2 mb-4">
              <Package className="w-6 h-6 text-primary-foreground" />
              <span className="font-display font-bold text-xl">CourierPro</span>
            </Link>
            <p className="text-muted/70 max-w-sm">
              The world's most trusted logistics platform. Fast, reliable, and transparent shipping solutions for individuals and businesses globally.
            </p>
          </div>
          <div>
            <h4 className="font-bold mb-4 font-display">Services</h4>
            <ul className="space-y-2 text-muted/70">
              <li>Standard Delivery</li>
              <li>Express Shipping</li>
              <li>Same Day Courier</li>
              <li>Heavy Freight</li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold mb-4 font-display">Support</h4>
            <ul className="space-y-2 text-muted/70">
              <li>Track Package</li>
              <li>Pricing Calculator</li>
              <li>Help Center</li>
              <li>Contact Us</li>
            </ul>
          </div>
        </div>
        <div className="container mx-auto px-4 mt-12 pt-8 border-t border-white/10 text-center text-muted/50 text-sm">
          &copy; {new Date().getFullYear()} CourierPro Logistics. All rights reserved.
        </div>
      </footer>
    </div>
  )
}
