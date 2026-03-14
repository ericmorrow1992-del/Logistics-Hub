import { AdminLayout } from "@/components/AdminLayout"
import { useAdminGetDashboard } from "@workspace/api-client-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { formatCurrency } from "@/lib/utils"
import { Package, Truck, AlertCircle, DollarSign } from "lucide-react"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { StatusBadge } from "@/components/StatusBadge"

export default function AdminDashboard() {
  const { data, isLoading } = useAdminGetDashboard()

  if (isLoading) return <AdminLayout><div className="p-8">Loading dashboard data...</div></AdminLayout>

  const stats = [
    { title: "Total Shipments", value: data?.totalShipments || 0, icon: Package, color: "text-blue-500", bg: "bg-blue-500/10" },
    { title: "Active Deliveries", value: data?.activeShipments || 0, icon: Truck, color: "text-amber-500", bg: "bg-amber-500/10" },
    { title: "Failed/Issues", value: data?.failedShipments || 0, icon: AlertCircle, color: "text-red-500", bg: "bg-red-500/10" },
    { title: "Total Revenue", value: formatCurrency(data?.totalRevenue || 0), icon: DollarSign, color: "text-green-500", bg: "bg-green-500/10" },
  ]

  const chartData = data?.revenueByMonth || [
    { month: 'Jan', revenue: 4000 },
    { month: 'Feb', revenue: 3000 },
    { month: 'Mar', revenue: 2000 },
    { month: 'Apr', revenue: 2780 },
    { month: 'May', revenue: 1890 },
    { month: 'Jun', revenue: 2390 },
  ]; // Fallback mock data if API doesn't return array

  return (
    <AdminLayout>
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold text-foreground">Operations Overview</h1>
        <p className="text-muted-foreground mt-1">Real-time metrics and system status.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((stat, i) => (
          <Card key={i} className="border-border/50 shadow-sm">
            <CardContent className="p-6 flex items-center gap-4">
              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${stat.bg} ${stat.color}`}>
                <stat.icon className="w-7 h-7" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">{stat.title}</p>
                <h3 className="text-2xl font-bold mt-0.5">{stat.value}</h3>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <Card className="lg:col-span-2 border-border/50 shadow-sm">
          <CardHeader>
            <CardTitle className="font-display">Revenue Analytics</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fill: '#6b7280', fontSize: 12}} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#6b7280', fontSize: 12}} tickFormatter={(v) => `$${v}`} />
                  <Tooltip 
                    cursor={{fill: '#f3f4f6'}}
                    contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
                  />
                  <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} maxBarSize={50} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/50 shadow-sm">
          <CardHeader>
            <CardTitle className="font-display">Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data?.recentShipments?.slice(0, 5).map(shipment => (
                <div key={shipment.id} className="flex items-center justify-between pb-4 border-b border-border/50 last:border-0 last:pb-0">
                  <div>
                    <p className="font-medium text-sm text-foreground">{shipment.trackingNumber}</p>
                    <p className="text-xs text-muted-foreground">{shipment.receiverCity}</p>
                  </div>
                  <StatusBadge status={shipment.status} />
                </div>
              ))}
              {(!data?.recentShipments || data.recentShipments.length === 0) && (
                 <p className="text-sm text-muted-foreground text-center py-4">No recent activity.</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  )
}
