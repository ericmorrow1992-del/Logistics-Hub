import { Link } from "wouter"
import { Layout } from "@/components/Layout"
import { useAuth } from "@workspace/replit-auth-web"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Package, Plus, Search, ChevronRight, PackageCheck, PackageOpen, AlertCircle } from "lucide-react"
import { useGetMyShipments } from "@workspace/api-client-react"
import { StatusBadge } from "@/components/StatusBadge"
import { format } from "date-fns"
import { Input } from "@/components/ui/input"

export default function CustomerDashboard() {
  const { user, isAuthenticated, isLoading } = useAuth()
  const { data, isLoading: shipmentsLoading } = useGetMyShipments({ limit: 10 })

  if (isLoading) return <Layout><div className="p-12 text-center">Loading...</div></Layout>

  if (!isAuthenticated) {
    window.location.href = "/"
    return null
  }

  const shipments = data?.shipments || []
  
  const activeCount = shipments.filter(s => !['delivered', 'cancelled', 'failed'].includes(s.status)).length
  const deliveredCount = shipments.filter(s => s.status === 'delivered').length

  return (
    <Layout>
      <div className="bg-muted/20 min-h-screen py-8">
        <div className="container mx-auto px-4 max-w-6xl">
          
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
            <div>
              <h1 className="text-3xl font-display font-bold">Welcome back, {user?.firstName || user?.username}!</h1>
              <p className="text-muted-foreground mt-1">Manage and track your shipments from your dashboard.</p>
            </div>
            <Link href="/book">
              <Button className="rounded-xl px-6 h-12 font-semibold shadow-lg shadow-primary/20">
                <Plus className="w-5 h-5 mr-2" /> Book New Shipment
              </Button>
            </Link>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <Card className="shadow-sm border-border/50">
              <CardContent className="p-6 flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center">
                  <Package className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Total Shipments</p>
                  <h3 className="text-2xl font-bold">{data?.total || 0}</h3>
                </div>
              </CardContent>
            </Card>
            <Card className="shadow-sm border-border/50">
              <CardContent className="p-6 flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-yellow-100 text-yellow-600 flex items-center justify-center">
                  <PackageOpen className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Active In-Transit</p>
                  <h3 className="text-2xl font-bold">{activeCount}</h3>
                </div>
              </CardContent>
            </Card>
            <Card className="shadow-sm border-border/50">
              <CardContent className="p-6 flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-green-100 text-green-600 flex items-center justify-center">
                  <PackageCheck className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Delivered</p>
                  <h3 className="text-2xl font-bold">{deliveredCount}</h3>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Recent Shipments */}
          <Card className="shadow-md border-border/50 overflow-hidden">
            <div className="p-6 border-b border-border flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-card">
              <CardTitle className="font-display text-xl">Recent Shipments</CardTitle>
              <div className="relative w-full sm:w-72">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input placeholder="Search tracking number..." className="pl-9 bg-muted/50 border-none rounded-lg" />
              </div>
            </div>
            
            <div className="overflow-x-auto">
              {shipmentsLoading ? (
                <div className="p-12 text-center text-muted-foreground">Loading shipments...</div>
              ) : shipments.length === 0 ? (
                <div className="p-16 text-center">
                  <Package className="w-12 h-12 mx-auto text-muted-foreground/30 mb-4" />
                  <h3 className="text-lg font-medium text-foreground mb-1">No shipments yet</h3>
                  <p className="text-muted-foreground mb-6">You haven't booked any shipments with us.</p>
                  <Link href="/book">
                    <Button variant="outline">Create your first shipment</Button>
                  </Link>
                </div>
              ) : (
                <table className="w-full text-sm text-left">
                  <thead className="bg-muted/50 text-muted-foreground font-medium border-b border-border">
                    <tr>
                      <th className="px-6 py-4">Tracking Info</th>
                      <th className="px-6 py-4">Destination</th>
                      <th className="px-6 py-4">Date Added</th>
                      <th className="px-6 py-4">Status</th>
                      <th className="px-6 py-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {shipments.map(shipment => (
                      <tr key={shipment.id} className="hover:bg-muted/30 transition-colors bg-card">
                        <td className="px-6 py-4">
                          <p className="font-bold text-foreground">{shipment.trackingNumber}</p>
                          <p className="text-xs text-muted-foreground capitalize">{shipment.deliveryType.replace('_', ' ')}</p>
                        </td>
                        <td className="px-6 py-4">
                          <p className="font-medium text-foreground">{shipment.receiverName}</p>
                          <p className="text-xs text-muted-foreground">{shipment.receiverCity}, {shipment.receiverCountry}</p>
                        </td>
                        <td className="px-6 py-4 text-muted-foreground">
                          {shipment.createdAt ? format(new Date(shipment.createdAt), 'MMM dd, yyyy') : '-'}
                        </td>
                        <td className="px-6 py-4">
                          <StatusBadge status={shipment.status} />
                        </td>
                        <td className="px-6 py-4 text-right">
                          <Link href={`/track/${shipment.trackingNumber}`}>
                            <Button variant="ghost" size="sm" className="font-medium text-primary hover:text-primary">
                              View Details <ChevronRight className="w-4 h-4 ml-1" />
                            </Button>
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </Card>

        </div>
      </div>
    </Layout>
  )
}
