import { useState, useEffect } from "react"
import { useRoute } from "wouter"
import { Layout } from "@/components/Layout"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Search, MapPin, Package, Truck, CheckCircle2, Clock, Calendar } from "lucide-react"
import { useTrackShipment } from "@workspace/api-client-react"
import { format } from "date-fns"
import { StatusBadge } from "@/components/StatusBadge"

export default function Track() {
  const [match, params] = useRoute("/track/:id")
  const [searchInput, setSearchInput] = useState(params?.id || "")
  const [activeTracking, setActiveTracking] = useState(params?.id || "")

  const { data: trackingInfo, isLoading, isError } = useTrackShipment(activeTracking, {
    query: { enabled: !!activeTracking, retry: false }
  })

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchInput.trim()) {
      setActiveTracking(searchInput.trim())
      window.history.pushState({}, '', `/track/${searchInput.trim()}`)
    }
  }

  return (
    <Layout>
      <div className="bg-muted/30 min-h-[calc(100vh-4rem)] pb-24">
        {/* Search Header */}
        <div className="bg-primary text-primary-foreground py-16 px-4">
          <div className="container mx-auto max-w-3xl text-center">
            <h1 className="text-3xl md:text-5xl font-display font-bold mb-6">Track Your Shipment</h1>
            <form onSubmit={handleSearch} className="flex gap-2 max-w-xl mx-auto bg-background p-2 rounded-2xl shadow-2xl">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input 
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Enter Tracking Number (e.g. TRK123456789)"
                  className="pl-12 h-14 bg-transparent border-none text-foreground text-lg focus-visible:ring-0 focus-visible:ring-offset-0"
                />
              </div>
              <Button type="submit" size="lg" className="h-14 px-8 rounded-xl font-bold">
                Track
              </Button>
            </form>
          </div>
        </div>

        {/* Results Area */}
        <div className="container mx-auto px-4 mt-8 max-w-4xl">
          {!activeTracking && !isLoading && (
            <div className="text-center py-24 text-muted-foreground">
              <Package className="w-16 h-16 mx-auto mb-4 opacity-20" />
              <p className="text-lg">Enter a tracking number above to see shipment details.</p>
            </div>
          )}

          {isLoading && (
            <div className="py-24 text-center">
              <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-muted-foreground">Locating shipment...</p>
            </div>
          )}

          {isError && (
            <Card className="border-destructive/20 bg-destructive/5 text-center py-12">
              <CardContent>
                <Search className="w-12 h-12 text-destructive/40 mx-auto mb-4" />
                <h3 className="text-xl font-bold text-destructive mb-2">Shipment Not Found</h3>
                <p className="text-destructive/80">We couldn't find a shipment with tracking number "{activeTracking}". Please check and try again.</p>
              </CardContent>
            </Card>
          )}

          {trackingInfo && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
              {/* Status Overview Card */}
              <Card className="overflow-hidden shadow-lg border-border/50">
                <div className="bg-card p-6 md:p-8 border-b border-border flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-1">Tracking Number</p>
                    <h2 className="text-2xl font-display font-bold flex items-center gap-3">
                      {trackingInfo.trackingNumber}
                      <StatusBadge status={trackingInfo.status} />
                    </h2>
                  </div>
                  {trackingInfo.estimatedDelivery && (
                    <div className="bg-muted px-4 py-3 rounded-xl border border-border flex items-center gap-3">
                      <Calendar className="text-primary w-5 h-5" />
                      <div>
                        <p className="text-xs font-medium text-muted-foreground">Estimated Delivery</p>
                        <p className="font-bold">{format(new Date(trackingInfo.estimatedDelivery), 'MMM dd, yyyy - p')}</p>
                      </div>
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-border bg-muted/10">
                  <div className="p-6 flex items-start gap-4">
                    <div className="bg-background border border-border w-10 h-10 rounded-full flex items-center justify-center text-muted-foreground shrink-0 mt-1">
                      <MapPin className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">From</p>
                      <p className="font-semibold text-lg">{trackingInfo.senderCity}, {trackingInfo.senderCountry}</p>
                    </div>
                  </div>
                  <div className="p-6 flex items-start gap-4">
                    <div className="bg-primary/10 w-10 h-10 rounded-full flex items-center justify-center text-primary shrink-0 mt-1">
                      <MapPin className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">To</p>
                      <p className="font-semibold text-lg">{trackingInfo.receiverCity}, {trackingInfo.receiverCountry}</p>
                    </div>
                  </div>
                </div>
              </Card>

              {/* Timeline Card */}
              <Card className="shadow-lg border-border/50">
                <CardContent className="p-6 md:p-8">
                  <h3 className="font-display font-bold text-xl mb-8">Tracking History</h3>
                  
                  <div className="relative border-l-2 border-muted ml-4 space-y-8 pb-4">
                    {trackingInfo.events?.map((event, index) => {
                      const isLatest = index === 0;
                      return (
                        <div key={event.id} className="relative pl-8">
                          <span className={`absolute -left-[11px] top-1 w-5 h-5 rounded-full border-4 border-background flex items-center justify-center ${isLatest ? 'bg-primary' : 'bg-muted-foreground'}`}>
                            {isLatest && <span className="w-1.5 h-1.5 bg-background rounded-full"></span>}
                          </span>
                          
                          <div className={`flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4 mb-1 ${isLatest ? 'text-foreground' : 'text-muted-foreground'}`}>
                            <h4 className="font-bold text-lg">{event.status.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</h4>
                            <span className="text-sm flex items-center gap-1 opacity-80">
                              <Clock className="w-3.5 h-3.5" /> 
                              {format(new Date(event.timestamp), 'MMM dd, yyyy - p')}
                            </span>
                          </div>
                          
                          {(event.description || event.location) && (
                            <div className={`mt-2 ${isLatest ? 'text-muted-foreground' : 'text-muted-foreground/70'}`}>
                              {event.description && <p>{event.description}</p>}
                              {event.location && <p className="text-sm mt-1 font-medium">{event.location}</p>}
                            </div>
                          )}
                        </div>
                      )
                    })}

                    {(!trackingInfo.events || trackingInfo.events.length === 0) && (
                      <div className="pl-8 text-muted-foreground italic">No tracking events available yet.</div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>
    </Layout>
  )
}
