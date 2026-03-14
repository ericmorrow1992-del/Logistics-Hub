import { useState } from "react"
import { useGetUserProfile, useUpdateUserProfile } from "@workspace/api-client-react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { User, Mail, Phone, Shield, Save } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export default function Profile() {
  const { data: profile, isLoading } = useGetUserProfile({ query: { queryKey: ['profile'] } })
  const updateProfile = useUpdateUserProfile()
  const { toast } = useToast()

  const [formData, setFormData] = useState({
    firstName: profile?.firstName || "",
    lastName: profile?.lastName || "",
    phone: profile?.phone || ""
  })

  if (isLoading) return <Layout><div className="p-12 text-center">Loading profile...</div></Layout>

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    updateProfile.mutate({ data: formData }, {
      onSuccess: () => {
        toast({ title: "Profile updated", description: "Your profile has been saved successfully." })
      },
      onError: () => {
        toast({ title: "Error", description: "Failed to update profile.", variant: "destructive" })
      }
    })
  }

  return (
    <Layout>
      <div className="bg-muted/20 min-h-screen py-8">
        <div className="container mx-auto px-4 max-w-4xl">
          <div className="mb-8">
            <h1 className="text-3xl font-display font-bold">Profile Settings</h1>
            <p className="text-muted-foreground mt-1">Manage your account details and preferences.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="space-y-6">
              <Card className="border-border/50 shadow-sm">
                <CardContent className="p-6 text-center">
                  <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center text-primary mx-auto mb-4 text-3xl font-display font-bold">
                    {profile?.firstName?.[0] || profile?.username?.[0] || 'U'}
                  </div>
                  <h2 className="text-xl font-bold">{profile?.firstName} {profile?.lastName}</h2>
                  <p className="text-muted-foreground text-sm">@{profile?.username}</p>
                  <div className="mt-4 inline-flex items-center gap-1.5 bg-muted px-3 py-1 rounded-full text-xs font-medium capitalize text-muted-foreground">
                    <Shield className="w-3.5 h-3.5" />
                    {profile?.role} User
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="md:col-span-2 space-y-6">
              <Card className="border-border/50 shadow-sm">
                <CardHeader>
                  <CardTitle className="font-display">Personal Information</CardTitle>
                  <CardDescription>Update your personal details here.</CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="firstName">First Name</Label>
                        <div className="relative">
                          <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                          <Input id="firstName" name="firstName" value={formData.firstName || profile?.firstName || ""} onChange={handleChange} className="pl-9" />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="lastName">Last Name</Label>
                        <div className="relative">
                          <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                          <Input id="lastName" name="lastName" value={formData.lastName || profile?.lastName || ""} onChange={handleChange} className="pl-9" />
                        </div>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="email">Email Address</Label>
                        <div className="relative">
                          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                          <Input id="email" value={profile?.email || ""} disabled className="pl-9 bg-muted" />
                        </div>
                        <p className="text-xs text-muted-foreground">Email cannot be changed.</p>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="phone">Phone Number</Label>
                        <div className="relative">
                          <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                          <Input id="phone" name="phone" value={formData.phone || profile?.phone || ""} onChange={handleChange} className="pl-9" />
                        </div>
                      </div>
                    </div>

                    <div className="pt-4 flex justify-end">
                      <Button type="submit" disabled={updateProfile.isPending} className="px-6 rounded-lg shadow-md">
                        {updateProfile.isPending ? "Saving..." : <><Save className="w-4 h-4 mr-2" /> Save Changes</>}
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>

              {/* Saved Addresses placeholder UI (since useGetUserAddresses wasn't standard in spec) */}
              <Card className="border-border/50 shadow-sm">
                <CardHeader>
                  <CardTitle className="font-display">Saved Addresses</CardTitle>
                  <CardDescription>Manage your frequently used delivery addresses.</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="bg-muted/30 p-8 rounded-xl text-center border border-dashed border-border/50">
                    <p className="text-sm text-muted-foreground">Address book functionality is coming soon.</p>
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
