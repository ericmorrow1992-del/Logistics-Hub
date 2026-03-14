import { useState, useEffect } from "react"
import { AdminLayout } from "@/components/AdminLayout"
import { useAdminGetPricing, useAdminUpdatePricing } from "@workspace/api-client-react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Save, DollarSign } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export default function AdminPricing() {
  const { data: pricing, isLoading } = useAdminGetPricing({ query: { queryKey: ['pricing'] } })
  const updatePricing = useAdminUpdatePricing()
  const { toast } = useToast()

  const [formData, setFormData] = useState({
    basePricePerKg: "0",
    standardMultiplier: "1",
    expressMultiplier: "1.5",
    sameDayMultiplier: "2",
    fragilePrice: "0",
    insuranceFee: "0"
  })

  useEffect(() => {
    if (pricing) {
      setFormData({
        basePricePerKg: String(pricing.basePricePerKg || 0),
        standardMultiplier: String(pricing.standardMultiplier || 1),
        expressMultiplier: String(pricing.expressMultiplier || 1.5),
        sameDayMultiplier: String(pricing.sameDayMultiplier || 2),
        fragilePrice: String(pricing.fragilePrice || 0),
        insuranceFee: String(pricing.insuranceFee || 0)
      })
    }
  }, [pricing])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    const payload = {
      basePricePerKg: Number(formData.basePricePerKg),
      standardMultiplier: Number(formData.standardMultiplier),
      expressMultiplier: Number(formData.expressMultiplier),
      sameDayMultiplier: Number(formData.sameDayMultiplier),
      fragilePrice: Number(formData.fragilePrice),
      insuranceFee: Number(formData.insuranceFee)
    }

    updatePricing.mutate({ data: payload }, {
      onSuccess: () => {
        toast({ title: "Pricing Updated", description: "System pricing configuration has been saved." })
      },
      onError: () => {
        toast({ title: "Error", description: "Failed to update pricing.", variant: "destructive" })
      }
    })
  }

  if (isLoading) return <AdminLayout><div className="p-8">Loading pricing configuration...</div></AdminLayout>

  return (
    <AdminLayout>
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold">Pricing Configuration</h1>
        <p className="text-muted-foreground mt-1">Configure base prices and multipliers for the pricing engine.</p>
      </div>

      <div className="max-w-3xl">
        <form onSubmit={handleSubmit}>
          <Card className="border-border/50 shadow-sm mb-6">
            <CardHeader>
              <CardTitle className="font-display">Base Rates</CardTitle>
              <CardDescription>Core pricing that applies to all shipments before multipliers.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label>Base Price per KG ($)</Label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input type="number" step="0.01" name="basePricePerKg" value={formData.basePricePerKg} onChange={handleChange} className="pl-9 font-medium" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Base Insurance Fee ($)</Label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input type="number" step="0.01" name="insuranceFee" value={formData.insuranceFee} onChange={handleChange} className="pl-9 font-medium" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Fragile Item Surcharge ($)</Label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input type="number" step="0.01" name="fragilePrice" value={formData.fragilePrice} onChange={handleChange} className="pl-9 font-medium" />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/50 shadow-sm mb-6">
            <CardHeader>
              <CardTitle className="font-display">Delivery Type Multipliers</CardTitle>
              <CardDescription>These multipliers are applied to the base rate based on the delivery speed selected.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <Label>Standard (x)</Label>
                  <Input type="number" step="0.1" name="standardMultiplier" value={formData.standardMultiplier} onChange={handleChange} className="font-medium" />
                </div>
                <div className="space-y-2">
                  <Label>Express (x)</Label>
                  <Input type="number" step="0.1" name="expressMultiplier" value={formData.expressMultiplier} onChange={handleChange} className="font-medium" />
                </div>
                <div className="space-y-2">
                  <Label>Same Day (x)</Label>
                  <Input type="number" step="0.1" name="sameDayMultiplier" value={formData.sameDayMultiplier} onChange={handleChange} className="font-medium" />
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end">
            <Button type="submit" disabled={updatePricing.isPending} size="lg" className="px-8 shadow-md">
              {updatePricing.isPending ? "Saving..." : <><Save className="w-5 h-5 mr-2" /> Save Configuration</>}
            </Button>
          </div>
        </form>
      </div>
    </AdminLayout>
  )
}
