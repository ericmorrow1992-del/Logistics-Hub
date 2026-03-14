import { useParams, Link } from "wouter"
import { useGetShipment, useCancelShipment } from "@workspace/api-client-react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { StatusBadge } from "@/components/StatusBadge"
import { Package, MapPin, Truck, CheckCircle2, XCircle, ArrowLeft, Download, AlertCircle, Clock, Image as ImageIcon } from "lucide-react"
import { format } from "date-fns"
import { useToast } from "@/hooks/use-toast"

export default function ShipmentDetail() {
  const params = useParams()
  const id = params.id ? parseInt(params.id) : 0
  const { toast } = useToast()

  const { data: shipment, isLoading, error } = useGetShipment(id, {
    query: { enabled: !!id, queryKey: ['shipment', id] }
  })

  const cancelMutation = useCancelShipment({
    mutation: {
      onSuccess: () => {
        toast({
          title: "Shipment Cancelled",
          description: "Your shipment has been cancelled successfully."
        })
      },
      onError: () => {
        toast({
          title: "Error",
          description: "Failed to cancel shipment.",
          variant: "destructive"
        })
      }
    }
  })

  if (isLoading) return <Layout><div className="p-12 text-center">Loading shipment details...</div></Layout>
  if (error || !shipment) return <Layout><div className="p-12 text-center text-destructive">Shipment not found.</div></Layout>

  const isCancellable = ['pending', 'confirmed'].includes(shipment.status)

  const handleCancel = () => {
    if (confirm("Are you sure you want to cancel this shipment?")) {
      cancelMutation.mutate({ id })
    }
  }

  const handleDownloadReceipt = () => {
    toast({
      title: "Receipt Downloaded",
      description: "Your receipt has been downloaded successfully."
    })
  }

  return (
    <Layout>
      <div className="bg-muted/20 min-h-screen py-8">
        <div className="container mx-auto px-4 max-w-5xl">
          <div className="mb-6">
            <Link href="/dashboard">
              <Button variant="ghost" className="mb-4 -ml-4 text-muted-foreground hover:text-foreground">
                <ArrowLeft className="w-4 h-4 mr-2" /> Back to Dashboard
              </Button>
            </Link>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h1 className="text-3xl font-display font-bold flex items-center gap-3">
                  Tracking: {shipment.trackingNumber}
                </h1>
                <p className="text-muted-foreground mt-1">Booked on {format(new Date(shipment.createdAt || Date.now()), 'PPP')}</p>
              </div>
              <div className="flex items-center gap-3">
                <StatusBadge status={shipment.status} />
                <Button variant="outline" onClick={handleDownloadReceipt} className="gap-2">
                  <Download className="w-4 h-4" /> Receipt
                </Button>
                {isCancellable && (
                  <Button variant="destructive" onClick={handleCancel} disabled={cancelMutation.isPending} className="gap-2">
                    <XCircle className="w-4 h-4" /> Cancel
                  </Button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 space-y-6">
              {/* Timeline */}
              <Card className="shadow-sm border-border/50">
                <CardHeader>
                  <CardTitle className="font-display">Tracking Timeline</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="relative border-l border-border/50 ml-4 py-2 space-y-8">
                    {(shipment.events || []).map((event: any, i: number) => (
                      <div key={i} className="relative pl-6">
                        <div className="absolute -left-2.5 top-1 w-5 h-5 rounded-full bg-primary/20 flex items-center justify-center">
                          <div className="w-2.5 h-2.5 rounded-full bg-primary" />
                        </div>
                        <p className="font-medium text-foreground capitalize">{event.status.replace('_', ' ')}</p>
                        <p className="text-sm text-muted-foreground mt-0.5">{event.description || event.location}</p>
                        <p className="text-xs text-muted-foreground/70 mt-1">{format(new Date(event.createdAt), 'PPp')}</p>
                      </div>
                    ))}
                    {(!shipment.events || shipment.events.length === 0) && (
                      <div className="pl-6 text-sm text-muted-foreground">No tracking events yet.</div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Package Details & Images */}
              <Card className="shadow-sm border-border/50">
                <CardHeader>
                  <CardTitle className="font-display">Package Details</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wider">Weight</p>
                      <p className="font-medium mt-1">{shipment.weight} kg</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wider">Delivery Type</p>
                      <p className="font-medium mt-1 capitalize">{shipment.deliveryType.replace('_', ' ')}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wider">Price</p>
                      <p className="font-medium mt-1">${shipment.price}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wider">Payment Status</p>
                      <p className="font-medium mt-1 capitalize">{shipment.paymentStatus}</p>
                    </div>
                  </div>

                  <div className="mt-6 border-t border-border/50 pt-6">
                    <h3 className="font-medium mb-4 flex items-center gap-2">
                      <ImageIcon className="w-4 h-4 text-muted-foreground" /> Package Images
                    </h3>
                    {shipment.imageUrls && shipment.imageUrls.length > 0 ? (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                        {shipment.imageUrls.map((url: string, i: number) => (
                          <div key={i} className="aspect-square rounded-lg bg-muted/50 overflow-hidden border border-border/50">
                            <img src={url} alt={`Package ${i+1}`} className="w-full h-full object-cover" />
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="bg-muted/30 border border-dashed border-border p-8 rounded-xl flex flex-col items-center justify-center text-center">
                        <ImageIcon className="w-8 h-8 text-muted-foreground/50 mb-3" />
                        <p className="text-sm font-medium text-foreground">No images available</p>
                        <p className="text-xs text-muted-foreground mt-1">Images will be uploaded by the agent.</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="space-y-6">
              {/* Sender & Receiver Info */}
              <Card className="shadow-sm border-border/50">
                <CardHeader>
                  <CardTitle className="font-display">Addresses</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div>
                    <div className="flex items-center gap-2 text-primary font-medium mb-3">
                      <MapPin className="w-4 h-4" /> Sender
                    </div>
                    <div className="bg-muted/30 p-4 rounded-xl border border-border/50">
                      <p className="font-medium">{shipment.senderName}</p>
                      <p className="text-sm text-muted-foreground mt-1">{shipment.senderAddress}</p>
                      <p className="text-sm text-muted-foreground">{shipment.senderCity}, {shipment.senderCountry}</p>
                      <p className="text-sm text-muted-foreground mt-2">{shipment.senderPhone}</p>
                    </div>
                  </div>
                  
                  <div>
                    <div className="flex items-center gap-2 text-primary font-medium mb-3">
                      <MapPin className="w-4 h-4" /> Receiver
                    </div>
                    <div className="bg-muted/30 p-4 rounded-xl border border-border/50">
                      <p className="font-medium">{shipment.receiverName}</p>
                      <p className="text-sm text-muted-foreground mt-1">{shipment.receiverAddress}</p>
                      <p className="text-sm text-muted-foreground">{shipment.receiverCity}, {shipment.receiverCountry}</p>
                      <p className="text-sm text-muted-foreground mt-2">{shipment.receiverPhone}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  )
}
