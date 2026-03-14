import { useState } from "react"
import { useLocation, Link } from "wouter"
import { Layout } from "@/components/Layout"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"
import { Package, Search, Truck, Map, ShieldCheck, ArrowRight, ArrowRightCircle } from "lucide-react"

export default function Home() {
  const [trackingNumber, setTrackingNumber] = useState("")
  const [, setLocation] = useLocation()

  const handleTrack = (e: React.FormEvent) => {
    e.preventDefault()
    if (trackingNumber.trim()) {
      setLocation(`/track/${trackingNumber.trim()}`)
    }
  }

  return (
    <Layout>
      {/* Hero Section */}
      <section className="relative pt-24 pb-32 overflow-hidden bg-foreground text-background">
        <div className="absolute inset-0 z-0 opacity-40">
          {/* We assume this image exists from generation */}
          <img 
            src={`${import.meta.env.BASE_URL}images/hero-bg.png`} 
            alt="Hero Background" 
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-foreground via-foreground/90 to-transparent"></div>
        </div>
        
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-3xl">
            <h1 className="text-4xl md:text-6xl lg:text-7xl font-display font-bold leading-tight mb-6">
              Global Logistics,<br />
              <span className="text-primary">Delivered Right.</span>
            </h1>
            <p className="text-lg md:text-xl text-muted/80 mb-10 max-w-2xl">
              Professional courier services designed for speed, transparency, and peace of mind. Ship anything, anywhere, anytime.
            </p>
            
            <div className="bg-background rounded-2xl p-3 shadow-2xl max-w-2xl flex flex-col sm:flex-row gap-2">
              <form onSubmit={handleTrack} className="flex-1 flex relative">
                <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
                  <Search className="h-5 w-5 text-muted-foreground" />
                </div>
                <Input 
                  type="text" 
                  placeholder="Enter Tracking Number..." 
                  className="pl-12 h-14 bg-muted/50 border-transparent focus-visible:ring-primary text-foreground text-lg rounded-xl w-full"
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                />
              </form>
              <Button onClick={handleTrack} className="h-14 px-8 rounded-xl font-bold text-lg shadow-lg shadow-primary/25">
                Track Package
              </Button>
            </div>
            
            <div className="mt-8 flex items-center gap-6 text-sm font-medium text-muted/80">
              <div className="flex items-center gap-2"><CheckCircle className="w-5 h-5 text-green-400" /> Real-time tracking</div>
              <div className="flex items-center gap-2"><CheckCircle className="w-5 h-5 text-green-400" /> 24/7 Support</div>
            </div>
          </div>
        </div>
      </section>

      {/* Services Overview */}
      <section className="py-24 bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16 max-w-2xl mx-auto">
            <h2 className="text-3xl md:text-4xl font-display font-bold mb-4">Why choose CourierPro?</h2>
            <p className="text-muted-foreground text-lg">We provide industry-leading logistics solutions tailored to individuals and large enterprises alike.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <FeatureCard 
              icon={Truck} 
              title="Fastest Delivery" 
              desc="Next-day and same-day delivery options across all major metropolitan areas."
            />
            <FeatureCard 
              icon={ShieldCheck} 
              title="Fully Insured" 
              desc="Every package is protected. Optional premium insurance for high-value items."
            />
            <FeatureCard 
              icon={Map} 
              title="Global Coverage" 
              desc="Extensive network delivering to over 150 countries worldwide securely."
            />
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 bg-background">
        <div className="container mx-auto px-4">
          <div className="bg-primary rounded-[2.5rem] p-10 md:p-16 text-primary-foreground relative overflow-hidden shadow-2xl">
            <div className="absolute top-0 right-0 -translate-y-1/4 translate-x-1/4 w-96 h-96 bg-white/10 rounded-full blur-3xl"></div>
            <div className="absolute bottom-0 left-0 translate-y-1/4 -translate-x-1/4 w-96 h-96 bg-black/10 rounded-full blur-3xl"></div>
            
            <div className="relative z-10 max-w-2xl">
              <h2 className="text-3xl md:text-5xl font-display font-bold mb-6">Ready to ship?</h2>
              <p className="text-lg md:text-xl text-primary-foreground/80 mb-10">
                Create an account today to get started with instant bookings, address management, and discounted corporate rates.
              </p>
              <div className="flex flex-wrap gap-4">
                <Link href="/book">
                  <Button size="lg" variant="secondary" className="h-14 px-8 rounded-xl font-bold text-lg text-primary hover:bg-white">
                    Book a Shipment <ArrowRight className="ml-2 w-5 h-5" />
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </Layout>
  )
}

function FeatureCard({ icon: Icon, title, desc }: { icon: any, title: string, desc: string }) {
  return (
    <Card className="border-border/50 shadow-md hover:shadow-xl transition-all duration-300 hover:-translate-y-1 group bg-card">
      <CardContent className="p-8">
        <div className="w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-primary group-hover:text-primary-foreground transition-colors text-primary">
          <Icon className="w-7 h-7" />
        </div>
        <h3 className="text-xl font-bold font-display mb-3 text-foreground">{title}</h3>
        <p className="text-muted-foreground leading-relaxed">{desc}</p>
      </CardContent>
    </Card>
  )
}

function CheckCircle({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  )
}
