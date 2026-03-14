import { AdminLayout } from "@/components/AdminLayout"
import { useAdminGetUsers, useAdminUpdateUserRole } from "@workspace/api-client-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { format } from "date-fns"
import { useToast } from "@/hooks/use-toast"
import { Shield, User, Search } from "lucide-react"
import { Input } from "@/components/ui/input"
import { useState } from "react"

export default function AdminUsers() {
  const [search, setSearch] = useState("")
  const { data, isLoading, refetch } = useAdminGetUsers({ limit: 50 }, { query: { queryKey: ['users'] } })
  const updateRole = useAdminUpdateUserRole()
  const { toast } = useToast()

  const handleRoleChange = (userId: number, newRole: string) => {
    updateRole.mutate({ id: userId, data: { role: newRole as any } }, {
      onSuccess: () => {
        toast({ title: "Role Updated", description: "User role has been successfully changed." })
        refetch()
      },
      onError: () => {
        toast({ title: "Error", description: "Failed to update user role.", variant: "destructive" })
      }
    })
  }

  if (isLoading) return <AdminLayout><div className="p-8">Loading users...</div></AdminLayout>

  const users = data?.users || []
  const filteredUsers = users.filter(u => 
    u.username.toLowerCase().includes(search.toLowerCase()) || 
    u.email.toLowerCase().includes(search.toLowerCase())
  )

  const getRoleBadge = (role: string) => {
    switch(role) {
      case 'admin': return <Badge className="bg-purple-500/10 text-purple-600 hover:bg-purple-500/20 border-purple-200">Admin</Badge>
      case 'agent': return <Badge className="bg-blue-500/10 text-blue-600 hover:bg-blue-500/20 border-blue-200">Agent</Badge>
      case 'staff': return <Badge className="bg-amber-500/10 text-amber-600 hover:bg-amber-500/20 border-amber-200">Staff</Badge>
      default: return <Badge variant="outline" className="text-muted-foreground">Customer</Badge>
    }
  }

  return (
    <AdminLayout>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-display font-bold">User Management</h1>
          <p className="text-muted-foreground mt-1">Manage system access and roles.</p>
        </div>
      </div>

      <Card className="border-border/50 shadow-sm">
        <div className="p-4 border-b border-border flex items-center justify-between bg-card">
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input 
              placeholder="Search by username or email..." 
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9 bg-muted/50 border-transparent"
            />
          </div>
          <div className="text-sm text-muted-foreground">
            {filteredUsers.length} users found
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-muted/30 text-muted-foreground font-medium border-b border-border">
              <tr>
                <th className="px-6 py-4">User</th>
                <th className="px-6 py-4">Contact</th>
                <th className="px-6 py-4">Joined</th>
                <th className="px-6 py-4">Current Role</th>
                <th className="px-6 py-4 text-right">Change Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-card">
              {filteredUsers.map((user) => (
                <tr key={user.id} className="hover:bg-muted/30 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                        {user.firstName?.[0] || user.username[0]}
                      </div>
                      <div>
                        <p className="font-medium text-foreground">{user.firstName} {user.lastName}</p>
                        <p className="text-xs text-muted-foreground">@{user.username}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-foreground">{user.email}</p>
                    <p className="text-xs text-muted-foreground">{user.phone || 'No phone'}</p>
                  </td>
                  <td className="px-6 py-4 text-muted-foreground">
                    {format(new Date(user.createdAt), 'MMM dd, yyyy')}
                  </td>
                  <td className="px-6 py-4">
                    {getRoleBadge(user.role)}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <Select value={user.role} onValueChange={(val) => handleRoleChange(user.id, val)} disabled={updateRole.isPending}>
                      <SelectTrigger className="w-[120px] ml-auto h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="customer">Customer</SelectItem>
                        <SelectItem value="agent">Agent</SelectItem>
                        <SelectItem value="staff">Staff</SelectItem>
                        <SelectItem value="admin">Admin</SelectItem>
                      </SelectContent>
                    </Select>
                  </td>
                </tr>
              ))}
              {filteredUsers.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-muted-foreground">
                    <User className="w-8 h-8 mx-auto mb-3 opacity-20" />
                    No users found matching your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </AdminLayout>
  )
}
