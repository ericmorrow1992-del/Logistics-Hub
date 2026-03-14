import { useState } from "react"
import { AdminLayout } from "@/components/AdminLayout"
import { 
  useAdminGetShipments, 
  useAdminAssignAgent,
  useAdminUpdateShipment
} from "@workspace/api-client-react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Search, MoreVertical, Edit, UserPlus } from "lucide-react"
import { StatusBadge } from "@/components/StatusBadge"
import { format } from "date-fns"
import { useQueryClient } from "@tanstack/react-query"
import { useToast } from "@/hooks/use-toast"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

export default function AdminShipments() {
  const [search, setSearch] = useState("")
  const { data, isLoading } = useAdminGetShipments({ limit: 50, search })
  const queryClient = useQueryClient()
  const { toast } = useToast()
  
  const updateMutation = useAdminUpdateShipment()

  const handleStatusChange = async (id: number, newStatus: any) => {
    try {
      await updateMutation.mutateAsync({ id, data: { status: newStatus } })
      queryClient.invalidateQueries({ queryKey: [`/api/admin/shipments`] })
      toast({ title: "Status updated successfully" })
    } catch (e: any) {
      toast({ title: "Update failed", variant: "destructive" })
    }
  }

  return (
    <AdminLayout>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <h1 className="text-3xl font-display font-bold text-foreground">Shipment Management</h1>
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input 
            placeholder="Search tracking #, name, city..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-card border-border/50 shadow-sm rounded-xl" 
          />
        </div>
      </div>

      <Card className="border-border/50 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left whitespace-nowrap">
            <thead className="bg-muted/50 text-muted-foreground font-medium border-b border-border">
              <tr>
                <th className="px-6 py-4">Tracking Number</th>
                <th className="px-6 py-4">Customer</th>
                <th className="px-6 py-4">Destination</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Agent</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-card">
              {isLoading ? (
                <tr><td colSpan={6} className="px-6 py-12 text-center text-muted-foreground">Loading shipments...</td></tr>
              ) : data?.shipments?.length === 0 ? (
                <tr><td colSpan={6} className="px-6 py-12 text-center text-muted-foreground">No shipments found.</td></tr>
              ) : (
                data?.shipments?.map(shipment => (
                  <tr key={shipment.id} className="hover:bg-muted/20 transition-colors">
                    <td className="px-6 py-4">
                      <span className="font-bold">{shipment.trackingNumber}</span>
                      <p className="text-xs text-muted-foreground">{format(new Date(shipment.createdAt || ''), 'MMM dd, yy')}</p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-medium">{shipment.senderName}</p>
                      <p className="text-xs text-muted-foreground">{shipment.senderPhone || 'No phone'}</p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-medium text-foreground">{shipment.receiverCity}</p>
                      <p className="text-xs text-muted-foreground">{shipment.receiverCountry}</p>
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge status={shipment.status} />
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">
                      {shipment.agentName ? (
                        <span className="inline-flex items-center gap-1.5 bg-primary/10 text-primary px-2 py-1 rounded-md text-xs font-semibold">
                          <UserPlus className="w-3 h-3" /> {shipment.agentName}
                        </span>
                      ) : (
                        <span className="text-xs italic opacity-60">Unassigned</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground">
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem className="cursor-pointer" onClick={() => handleStatusChange(shipment.id, 'picked_up')}>
                            Mark Picked Up
                          </DropdownMenuItem>
                          <DropdownMenuItem className="cursor-pointer" onClick={() => handleStatusChange(shipment.id, 'in_transit')}>
                            Mark In Transit
                          </DropdownMenuItem>
                          <DropdownMenuItem className="cursor-pointer text-green-600 focus:text-green-600" onClick={() => handleStatusChange(shipment.id, 'delivered')}>
                            Mark Delivered
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </AdminLayout>
  )
}
