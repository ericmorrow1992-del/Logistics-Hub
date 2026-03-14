import { useState } from "react"
import { Layout } from "@/components/Layout"
import { useAuth } from "@workspace/replit-auth-web"
import { useAgentGetDeliveries, useAgentUpdateDeliveryStatus } from "@workspace/api-client-react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { MapPin, Phone, User, Package, Map, Camera, Send } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { StatusBadge } from "@/components/StatusBadge"

export default function AgentDashboard() {
  const { user } = useAuth()
  const { data, isLoading, refetch } = useAgentGetDeliveries({ limit: 50 }, { query: { queryKey: ['agent-deliveries'] } })
  const updateStatus = useAgentUpdateDeliveryStatus()
  const { toast } = useToast()

  const [selectedShipment, setSelectedShipment] = useState<any>(null)
  const [isUpdateOpen, setIsUpdateOpen] = useState(false)
  const [updateData, setUpdateData] = useState({ status: "", location: "", notes: "" })

  const shipments = data?.shipments || []

  const handleUpdateClick = (shipment: any) => {
    setSelectedShipment(shipment)
    setUpdateData({ status: shipment.status, location: "", notes: "" })
    setIsUpdateOpen(true)
  }

  const handleSubmitUpdate = (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedShipment) return

    updateStatus.mutate({
      id: selectedShipment.id,
      data: {
        status: updateData.status as any,
        location: updateData.location,
        notes: updateData.notes
      }
    }, {
      onSuccess: () => {
        toast({ title: "Status Updated", description: "Delivery status has been recorded." })
        setIsUpdateOpen(false)
        refetch()
      },
      onError: () => toast({ title: "Error", description: "Failed to update status.", variant: "destructive" })
    })
  }

  if (isLoading) return <Layout><div className="p-12 text-center">Loading assigned deliveries...</div></Layout>

  // Filter groups
  const inTransit = shipments.filter(s => ['picked_up', 'in_transit'].includes(s.status))
  const outForDelivery = shipments.filter(s => s.status === 'out_for_delivery')
  const completed = shipments.filter(s => ['delivered', 'failed', 'returned'].includes(s.status))

  return (
    <Layout>
      <div className="bg-muted/10 min-h-screen py-8">
        <div className="container mx-auto px-4 max-w-5xl">
          <div className="mb-8 bg-card border border-border/50 p-6 rounded-2xl shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Badge variant="secondary" className="bg-blue-500/10 text-blue-600">Field Agent</Badge>
              </div>
              <h1 className="text-2xl font-display font-bold">My Deliveries</h1>
              <p className="text-muted-foreground mt-1">Hello {user?.firstName}, you have {shipments.length} assigned tasks today.</p>
            </div>
            <div className="flex gap-4 text-center">
              <div className="bg-muted px-4 py-2 rounded-lg">
                <p className="text-2xl font-bold">{outForDelivery.length}</p>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Out for delivery</p>
              </div>
              <div className="bg-muted px-4 py-2 rounded-lg">
                <p className="text-2xl font-bold text-green-600">{completed.length}</p>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Completed</p>
              </div>
            </div>
          </div>

          <Tabs defaultValue="all" className="w-full">
            <TabsList className="mb-6 grid w-full grid-cols-4 max-w-2xl bg-muted/50 p-1">
              <TabsTrigger value="all">All ({shipments.length})</TabsTrigger>
              <TabsTrigger value="in_transit">In Transit ({inTransit.length})</TabsTrigger>
              <TabsTrigger value="out">Out for Del ({outForDelivery.length})</TabsTrigger>
              <TabsTrigger value="done">Done ({completed.length})</TabsTrigger>
            </TabsList>

            <TabsContent value="all" className="space-y-4">
              <DeliveryList shipments={shipments} onUpdate={handleUpdateClick} />
            </TabsContent>
            <TabsContent value="in_transit" className="space-y-4">
              <DeliveryList shipments={inTransit} onUpdate={handleUpdateClick} />
            </TabsContent>
            <TabsContent value="out" className="space-y-4">
              <DeliveryList shipments={outForDelivery} onUpdate={handleUpdateClick} />
            </TabsContent>
            <TabsContent value="done" className="space-y-4">
              <DeliveryList shipments={completed} onUpdate={handleUpdateClick} />
            </TabsContent>
          </Tabs>

        </div>
      </div>

      {/* Update Status Modal */}
      <Dialog open={isUpdateOpen} onOpenChange={setIsUpdateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Delivery Status</DialogTitle>
          </DialogHeader>
          {selectedShipment && (
            <form onSubmit={handleSubmitUpdate} className="space-y-4 pt-4">
              <div className="bg-muted/50 p-3 rounded-lg mb-4 text-sm flex justify-between items-center">
                <span className="font-medium">{selectedShipment.trackingNumber}</span>
                <span className="text-muted-foreground">{selectedShipment.receiverCity}</span>
              </div>

              <div className="space-y-2">
                <Label>New Status</Label>
                <Select value={updateData.status} onValueChange={(val) => setUpdateData({...updateData, status: val})}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="picked_up">Picked Up</SelectItem>
                    <SelectItem value="in_transit">In Transit</SelectItem>
                    <SelectItem value="out_for_delivery">Out for Delivery</SelectItem>
                    <SelectItem value="delivered">Delivered</SelectItem>
                    <SelectItem value="failed">Failed Attempt</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Current Location (City/Area)</Label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input 
                    required 
                    className="pl-9" 
                    placeholder="e.g. Sort Facility, Downtown"
                    value={updateData.location}
                    onChange={e => setUpdateData({...updateData, location: e.target.value})}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Delivery Notes</Label>
                <Textarea 
                  placeholder="Optional notes about the delivery or issue..."
                  value={updateData.notes}
                  onChange={e => setUpdateData({...updateData, notes: e.target.value})}
                />
              </div>

              {updateData.status === 'delivered' && (
                <div className="bg-blue-500/10 border border-blue-500/20 p-4 rounded-xl flex items-center gap-3 text-blue-700">
                  <Camera className="w-5 h-5" />
                  <span className="text-sm">Proof of delivery photo upload will be required.</span>
                </div>
              )}

              <Button type="submit" className="w-full mt-2" disabled={updateStatus.isPending}>
                {updateStatus.isPending ? "Updating..." : <><Send className="w-4 h-4 mr-2" /> Submit Update</>}
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </Layout>
  )
}

function DeliveryList({ shipments, onUpdate }: { shipments: any[], onUpdate: (s: any) => void }) {
  if (shipments.length === 0) {
    return (
      <div className="text-center p-12 bg-card rounded-xl border border-dashed border-border/50">
        <Package className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
        <p className="text-muted-foreground font-medium">No deliveries found for this category.</p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {shipments.map(shipment => (
        <Card key={shipment.id} className="border-border/50 shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-5">
            <div className="flex justify-between items-start mb-4">
              <div>
                <p className="font-bold text-lg font-display">{shipment.trackingNumber}</p>
                <div className="flex items-center gap-2 mt-1">
                  <StatusBadge status={shipment.status} />
                  <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-sm capitalize">
                    {shipment.deliveryType.replace('_', ' ')}
                  </span>
                </div>
              </div>
              <Button size="sm" onClick={() => onUpdate(shipment)} variant={['delivered', 'failed'].includes(shipment.status) ? "outline" : "default"}>
                Update
              </Button>
            </div>

            <div className="space-y-3 bg-muted/30 p-3 rounded-xl border border-border/50">
              <div className="flex gap-3 items-start">
                <MapPin className="w-4 h-4 text-primary mt-0.5" />
                <div className="text-sm">
                  <p className="font-medium text-foreground">{shipment.receiverName}</p>
                  <p className="text-muted-foreground">{shipment.receiverAddress}</p>
                  <p className="text-muted-foreground">{shipment.receiverCity}, {shipment.receiverPostalCode}</p>
                </div>
              </div>
              <div className="flex gap-3 items-center pt-2 border-t border-border/50">
                <Phone className="w-4 h-4 text-muted-foreground" />
                <p className="text-sm font-medium">{shipment.receiverPhone}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
