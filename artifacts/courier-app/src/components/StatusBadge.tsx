import { cn } from "@/lib/utils"
import { ShipmentStatus } from "@workspace/api-client-react"
import { Badge } from "@/components/ui/badge"
import { CheckCircle2, Clock, Truck, Package, XCircle, AlertCircle, MapPin } from "lucide-react"

export function StatusBadge({ status, className }: { status: ShipmentStatus | string, className?: string }) {
  const statusConfig: Record<string, { label: string, color: string, icon: any }> = {
    pending: { label: "Pending", color: "bg-yellow-100 text-yellow-800 border-yellow-200", icon: Clock },
    confirmed: { label: "Confirmed", color: "bg-blue-100 text-blue-800 border-blue-200", icon: CheckCircle2 },
    picked_up: { label: "Picked Up", color: "bg-purple-100 text-purple-800 border-purple-200", icon: Package },
    in_transit: { label: "In Transit", color: "bg-indigo-100 text-indigo-800 border-indigo-200", icon: Truck },
    at_facility: { label: "At Facility", color: "bg-cyan-100 text-cyan-800 border-cyan-200", icon: MapPin },
    out_for_delivery: { label: "Out for Delivery", color: "bg-orange-100 text-orange-800 border-orange-200", icon: Truck },
    delivered: { label: "Delivered", color: "bg-green-100 text-green-800 border-green-200", icon: CheckCircle2 },
    cancelled: { label: "Cancelled", color: "bg-gray-100 text-gray-800 border-gray-200", icon: XCircle },
    failed: { label: "Failed", color: "bg-red-100 text-red-800 border-red-200", icon: AlertCircle },
  }

  const config = statusConfig[status as string] || statusConfig.pending
  const Icon = config.icon

  return (
    <Badge variant="outline" className={cn("font-medium px-2.5 py-0.5 flex items-center gap-1.5 whitespace-nowrap", config.color, className)}>
      <Icon className="w-3.5 h-3.5" />
      {config.label}
    </Badge>
  )
}
