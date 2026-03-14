import { useState } from "react"
import { AdminLayout } from "@/components/AdminLayout"
import { 
  useAdminGetZones, 
  useAdminCreateZone, 
  useAdminUpdateZone, 
  useAdminDeleteZone 
} from "@workspace/api-client-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Plus, Edit2, Trash2, Map } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

export default function AdminZones() {
  const { data: zones = [], isLoading, refetch } = useAdminGetZones({ query: { queryKey: ['zones'] } })
  const createZone = useAdminCreateZone()
  const updateZone = useAdminUpdateZone()
  const deleteZone = useAdminDeleteZone()
  const { toast } = useToast()

  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    priceMultiplier: "1",
    basePrice: "0",
    coverageAreas: "",
    isActive: true
  })

  const [editingId, setEditingId] = useState<number | null>(null)

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault()
    createZone.mutate({
      data: {
        ...formData,
        priceMultiplier: Number(formData.priceMultiplier),
        basePrice: Number(formData.basePrice),
        coverageAreas: formData.coverageAreas.split(',').map(s => s.trim()).filter(Boolean)
      }
    }, {
      onSuccess: () => {
        toast({ title: "Zone Created", description: "Delivery zone has been added." })
        setIsCreateOpen(false)
        setFormData({ name: "", description: "", priceMultiplier: "1", basePrice: "0", coverageAreas: "", isActive: true })
        refetch()
      },
      onError: () => toast({ title: "Error", description: "Failed to create zone.", variant: "destructive" })
    })
  }

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this zone?")) {
      deleteZone.mutate({ id }, {
        onSuccess: () => {
          toast({ title: "Zone Deleted", description: "Delivery zone removed." })
          refetch()
        }
      })
    }
  }

  const handleToggleActive = (id: number, currentActive: boolean) => {
    updateZone.mutate({
      id,
      data: { isActive: !currentActive }
    }, {
      onSuccess: () => refetch()
    })
  }

  if (isLoading) return <AdminLayout><div className="p-8">Loading zones...</div></AdminLayout>

  return (
    <AdminLayout>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-display font-bold">Delivery Zones</h1>
          <p className="text-muted-foreground mt-1">Manage delivery areas and zone-specific pricing.</p>
        </div>
        
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button className="shadow-md gap-2">
              <Plus className="w-4 h-4" /> Add New Zone
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Delivery Zone</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label>Zone Name</Label>
                <Input required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="e.g. Downtown Metro" />
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Input value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} placeholder="Brief description" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Base Price ($)</Label>
                  <Input type="number" step="0.01" required value={formData.basePrice} onChange={e => setFormData({...formData, basePrice: e.target.value})} />
                </div>
                <div className="space-y-2">
                  <Label>Price Multiplier</Label>
                  <Input type="number" step="0.1" required value={formData.priceMultiplier} onChange={e => setFormData({...formData, priceMultiplier: e.target.value})} />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Coverage Areas (comma separated zip/city)</Label>
                <Input required value={formData.coverageAreas} onChange={e => setFormData({...formData, coverageAreas: e.target.value})} placeholder="10001, 10002, Northside" />
              </div>
              <div className="flex items-center justify-between pt-2">
                <Label>Active Status</Label>
                <Switch checked={formData.isActive} onCheckedChange={checked => setFormData({...formData, isActive: checked})} />
              </div>
              <Button type="submit" disabled={createZone.isPending} className="w-full mt-4">
                {createZone.isPending ? "Saving..." : "Create Zone"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {zones.map((zone: any) => (
          <Card key={zone.id} className={`border-border/50 shadow-sm transition-opacity ${!zone.isActive ? 'opacity-60' : ''}`}>
            <CardHeader className="pb-3 border-b border-border/50 bg-muted/20">
              <div className="flex justify-between items-start">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Map className="w-5 h-5 text-primary" /> {zone.name}
                </CardTitle>
                <Switch 
                  checked={zone.isActive} 
                  onCheckedChange={() => handleToggleActive(zone.id, zone.isActive)} 
                  title="Toggle active status"
                />
              </div>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              <p className="text-sm text-muted-foreground">{zone.description || 'No description provided.'}</p>
              
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="bg-muted/50 p-2 rounded-md">
                  <p className="text-muted-foreground text-xs uppercase tracking-wide">Base Price</p>
                  <p className="font-bold mt-1">${zone.basePrice}</p>
                </div>
                <div className="bg-muted/50 p-2 rounded-md">
                  <p className="text-muted-foreground text-xs uppercase tracking-wide">Multiplier</p>
                  <p className="font-bold mt-1">{zone.priceMultiplier}x</p>
                </div>
              </div>

              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wide mb-2">Coverage Areas</p>
                <div className="flex flex-wrap gap-1">
                  {(zone.coverageAreas || []).map((area: string, i: number) => (
                    <span key={i} className="text-xs bg-primary/10 text-primary px-2 py-1 rounded-full">
                      {area}
                    </span>
                  ))}
                  {(!zone.coverageAreas || zone.coverageAreas.length === 0) && (
                    <span className="text-xs text-muted-foreground">None defined</span>
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-border/50 flex justify-end gap-2">
                <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => handleDelete(zone.id)}>
                  <Trash2 className="w-4 h-4 mr-1" /> Delete
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}

        {zones.length === 0 && (
          <div className="col-span-full py-12 text-center text-muted-foreground bg-card rounded-xl border border-dashed border-border/50">
            No delivery zones configured yet.
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
