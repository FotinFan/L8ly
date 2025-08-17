import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { apiRequest } from "@/lib/queryClient";
import type { User } from "@shared/schema";

interface AdminPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function AdminPanel({ isOpen, onClose }: AdminPanelProps) {
  const { data: users = [], isLoading } = useQuery({
    queryKey: ["/api/admin/users"],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/admin/users");
      return res.json() as Promise<User[]>;
    },
    enabled: isOpen,
  });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-4xl max-h-[80vh] bg-l8ly-dark border-l8ly-grey overflow-hidden">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-2xl font-semibold text-l8ly-green">
            Admin Panel
          </CardTitle>
          <Button
            onClick={onClose}
            className="bg-l8ly-grey hover:bg-l8ly-light-grey text-white"
            data-testid="button-close-admin"
          >
            Close
          </Button>
        </CardHeader>
        <CardContent className="admin-table">
          {isLoading ? (
            <div className="text-center text-l8ly-light-grey">Loading users...</div>
          ) : (
            <Table data-testid="table-users">
              <TableHeader className="bg-l8ly-grey sticky top-0">
                <TableRow>
                  <TableHead className="text-white font-medium">Username</TableHead>
                  <TableHead className="text-white font-medium">Email</TableHead>
                  <TableHead className="text-white font-medium">Password</TableHead>
                  <TableHead className="text-white font-medium">Role</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-l8ly-light-grey">
                {users.map((user) => (
                  <TableRow
                    key={user.id}
                    className="hover:bg-l8ly-darker"
                    data-testid={`row-user-${user.id}`}
                  >
                    <TableCell
                      className={`font-medium ${
                        user.role === "admin" ? "text-l8ly-green" : "text-white"
                      }`}
                      data-testid={`text-username-${user.id}`}
                    >
                      {user.username}
                    </TableCell>
                    <TableCell className="text-gray-300" data-testid={`text-email-${user.id}`}>
                      {user.email}
                    </TableCell>
                    <TableCell
                      className="text-gray-300 font-mono"
                      data-testid={`text-password-${user.id}`}
                    >
                      {user.password}
                    </TableCell>
                    <TableCell data-testid={`text-role-${user.id}`}>
                      <span
                        className={`px-2 py-1 rounded text-xs ${
                          user.role === "admin"
                            ? "bg-l8ly-green text-black"
                            : "bg-l8ly-light-grey text-white"
                        }`}
                      >
                        {user.role}
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
