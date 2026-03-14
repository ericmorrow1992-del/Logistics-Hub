import { useState } from "react"
import { useLocation } from "wouter"
import { Layout } from "@/components/Layout"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { useForm } from "react-hook-form"
import { useCreateShipment } from "@workspace/api-client-react"
import { useToast } from "@/hooks/use-toast"
import { ArrowRight, Package, Loader2, MapPin } from "lucide-react"

// Simplified form for demonstration - in production would use Zod resolver
export default function BookShipment() {
  const [step, setStep] = useState(1)
  const [, setLocation] = useLocation()
  const { toast } = useToast()
  const { register, handleSubmit, formState: { errors }, watch } = useForm({
    defaultValues: {
      deliveryType: "standard",
      weightKg: 1
    }
  })

  const createMutation = useCreateShipment()

  const onSubmit = async (data: any) => {
    try {
      // Ensure numeric types
      data.weightKg = Number(data.weightKg)
      data.dimensionLength = Number(data.dimensionLength || 0)
      data.dimensionWidth = Number(data.dimensionWidth || 0)
      data.dimensionHeight = Number(data.dimensionHeight || 0)

      const result = await createMutation.mutateAsync({ data })
      toast({
        title: "Shipment Created Successfully!",
        description: `Tracking Number: ${result.trackingNumber}`,
      })
      setLocation(`/dashboard`)
    } catch (error: any) {
      toast({
        title: "Failed to create shipment",
        description: error.message || "Please check the form and try again.",
        variant: "destructive"
      })
    }
  }

  const nextStep = () => setStep(s => Math.min(s + 1, 3))
  const prevStep = () => setStep(s => Math.max(s - 1, 1))

  return (
    <Layout>
      <div className="bg-muted/20 min-h-screen py-12">
        <div className="container mx-auto px-4 max-w-3xl">
          
          <div className="mb-8">
            <h1 className="text-3xl font-display font-bold mb-2">Book a Shipment</h1>
            <p className="text-muted-foreground">Fill in the details below to generate a label.</p>
          </div>

          {/* Stepper */}
          <div className="flex items-center justify-between mb-8 relative">
            <div className="absolute top-1/2 left-0 w-full h-1 bg-border -translate-y-1/2 z-0"></div>
            <div className="absolute top-1/2 left-0 h-1 bg-primary -translate-y-1/2 z-0 transition-all duration-300" style={{ width: `${(step-1)*50}%` }}></div>
            
            {[1, 2, 3].map(i => (
              <div key={i} className={`relative z-10 w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-colors ${
                step >= i ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/30' : 'bg-card border-2 border-border text-muted-foreground'
              }`}>
                {i}
              </div>
            ))}
          </div>

          <form onSubmit={handleSubmit(onSubmit)}>
            <Card className="shadow-xl border-border/50 overflow-hidden">
              <div className="h-2 bg-gradient-to-r from-primary to-accent"></div>
              <CardContent className="p-8">
                
                {/* Step 1: Sender & Receiver */}
                <div className={step === 1 ? 'block' : 'hidden'}>
                  <h2 className="text-xl font-bold font-display flex items-center gap-2 mb-6">
                    <MapPin className="text-primary w-5 h-5" /> Addresses
                  </h2>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* Sender */}
                    <div className="space-y-4">
                      <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">Sender Info</h3>
                      <Input {...register("senderName", { required: true })} placeholder="Full Name *" />
                      <Input {...register("senderPhone")} placeholder="Phone Number" />
                      <Input {...register("senderAddress", { required: true })} placeholder="Street Address *" />
                      <div className="grid grid-cols-2 gap-2">
                        <Input {...register("senderCity", { required: true })} placeholder="City *" />
                        <Input {...register("senderCountry", { required: true })} placeholder="Country *" />
                      </div>
                    </div>

                    {/* Receiver */}
                    <div className="space-y-4">
                      <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">Receiver Info</h3>
                      <Input {...register("receiverName", { required: true })} placeholder="Full Name *" />
                      <Input {...register("receiverPhone")} placeholder="Phone Number" />
                      <Input {...register("receiverAddress", { required: true })} placeholder="Street Address *" />
                      <div className="grid grid-cols-2 gap-2">
                        <Input {...register("receiverCity", { required: true })} placeholder="City *" />
                        <Input {...register("receiverCountry", { required: true })} placeholder="Country *" />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Step 2: Package Details */}
                <div className={step === 2 ? 'block' : 'hidden'}>
                  <h2 className="text-xl font-bold font-display flex items-center gap-2 mb-6">
                    <Package className="text-primary w-5 h-5" /> Package Details
                  </h2>
                  
                  <div className="space-y-6">
                    <div>
                      <label className="text-sm font-medium mb-1 block">Description of contents *</label>
                      <Input {...register("packageDescription", { required: true })} placeholder="E.g., Electronics, Documents, Clothing" className="h-12" />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      <div>
                        <label className="text-sm font-medium mb-1 block">Weight (kg) *</label>
                        <Input type="number" step="0.1" {...register("weightKg", { required: true, min: 0.1 })} placeholder="1.5" />
                      </div>
                      <div>
                        <label className="text-sm font-medium mb-1 block">Delivery Speed *</label>
                        <select 
                          {...register("deliveryType")} 
                          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                        >
                          <option value="standard">Standard (3-5 Days)</option>
                          <option value="express">Express (1-2 Days)</option>
                          <option value="same_day">Same Day Delivery</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="text-sm font-medium mb-2 block">Dimensions (cm) - Optional</label>
                      <div className="grid grid-cols-3 gap-4">
                        <Input type="number" {...register("dimensionLength")} placeholder="Length" />
                        <Input type="number" {...register("dimensionWidth")} placeholder="Width" />
                        <Input type="number" {...register("dimensionHeight")} placeholder="Height" />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Step 3: Review & Submit */}
                <div className={step === 3 ? 'block' : 'hidden'}>
                  <h2 className="text-xl font-bold font-display mb-6">Review & Confirm</h2>
                  <div className="bg-muted/50 rounded-xl p-6 mb-6">
                    <p className="text-sm text-muted-foreground mb-4">Please review your shipment details before generating the label.</p>
                    <ul className="space-y-3 text-sm">
                      <li className="flex justify-between border-b border-border/50 pb-2">
                        <span className="text-muted-foreground">To:</span>
                        <span className="font-semibold">{watch("receiverName")} - {watch("receiverCity")}</span>
                      </li>
                      <li className="flex justify-between border-b border-border/50 pb-2">
                        <span className="text-muted-foreground">Contents:</span>
                        <span className="font-semibold">{watch("packageDescription")}</span>
                      </li>
                      <li className="flex justify-between border-b border-border/50 pb-2">
                        <span className="text-muted-foreground">Weight:</span>
                        <span className="font-semibold">{watch("weightKg")} kg</span>
                      </li>
                      <li className="flex justify-between">
                        <span className="text-muted-foreground">Speed:</span>
                        <span className="font-semibold capitalize">{watch("deliveryType")?.replace('_', ' ')}</span>
                      </li>
                    </ul>
                  </div>
                </div>

                {/* Form Navigation */}
                <div className="mt-10 flex justify-between border-t border-border pt-6">
                  {step > 1 ? (
                    <Button type="button" variant="outline" onClick={prevStep} className="px-6">Back</Button>
                  ) : <div></div>}
                  
                  {step < 3 ? (
                    <Button type="button" onClick={nextStep} className="px-8 rounded-xl font-bold">
                      Continue <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  ) : (
                    <Button type="submit" disabled={createMutation.isPending} className="px-8 rounded-xl font-bold bg-green-600 hover:bg-green-700 text-white">
                      {createMutation.isPending ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : null}
                      Confirm & Book
                    </Button>
                  )}
                </div>

              </CardContent>
            </Card>
          </form>

        </div>
      </div>
    </Layout>
  )
}
