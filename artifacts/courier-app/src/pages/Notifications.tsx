import { Layout } from "@/components/Layout"
import { useGetNotifications, useMarkNotificationRead } from "@workspace/api-client-react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Bell, Package, AlertCircle, Info, CheckCircle, CheckCircle2 } from "lucide-react"
import { format } from "date-fns"

export default function Notifications() {
  const { data: notifications = [], isLoading, refetch } = useGetNotifications({ query: { queryKey: ['notifications'] } })
  const markRead = useMarkNotificationRead()

  const handleMarkAsRead = (id: number) => {
    markRead.mutate({ id }, {
      onSuccess: () => refetch()
    })
  }

  if (isLoading) return <Layout><div className="p-12 text-center">Loading notifications...</div></Layout>

  const getIcon = (type: string) => {
    switch(type) {
      case 'status_update': return <Package className="w-5 h-5 text-blue-500" />
      case 'delivery_issue': return <AlertCircle className="w-5 h-5 text-red-500" />
      case 'system': return <Info className="w-5 h-5 text-gray-500" />
      default: return <Bell className="w-5 h-5 text-primary" />
    }
  }

  return (
    <Layout>
      <div className="bg-muted/20 min-h-screen py-8">
        <div className="container mx-auto px-4 max-w-3xl">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-display font-bold">Notifications</h1>
              <p className="text-muted-foreground mt-1">Stay updated on your shipments and account.</p>
            </div>
          </div>

          <div className="space-y-4">
            {notifications.length === 0 ? (
              <Card className="border-border/50 shadow-sm bg-card">
                <CardContent className="p-12 text-center">
                  <Bell className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
                  <h3 className="text-lg font-medium">All caught up!</h3>
                  <p className="text-muted-foreground mt-1">You have no new notifications.</p>
                </CardContent>
              </Card>
            ) : (
              notifications.map((notif: any) => (
                <Card 
                  key={notif.id} 
                  className={`border-border/50 shadow-sm transition-colors ${!notif.isRead ? 'bg-primary/5 border-primary/20' : 'bg-card'}`}
                >
                  <CardContent className="p-4 sm:p-6 flex gap-4">
                    <div className={`mt-1 flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${!notif.isRead ? 'bg-background shadow-sm' : 'bg-muted'}`}>
                      {getIcon(notif.type)}
                    </div>
                    <div className="flex-1">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-1">
                        <h4 className={`font-semibold ${!notif.isRead ? 'text-foreground' : 'text-foreground/80'}`}>
                          {notif.title}
                        </h4>
                        <span className="text-xs text-muted-foreground whitespace-nowrap">
                          {format(new Date(notif.createdAt), 'PP p')}
                        </span>
                      </div>
                      <p className={`text-sm ${!notif.isRead ? 'text-foreground/90' : 'text-muted-foreground'}`}>
                        {notif.message}
                      </p>
                    </div>
                    {!notif.isRead && (
                      <div className="flex-shrink-0 flex items-center justify-center pl-2">
                        <Button variant="ghost" size="icon" onClick={() => handleMarkAsRead(notif.id)} title="Mark as read" className="h-8 w-8 text-muted-foreground hover:text-primary">
                          <CheckCircle2 className="w-5 h-5" />
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      </div>
    </Layout>
  )
}
