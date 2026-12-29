"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { authService } from "@/services/auth.service";
import type { User, UserRole } from "@/types";
import { errMsg, fmtDate } from "@/utils/format";
import { DataTable } from "@/components/common/DataTable";
import { PageHeader } from "@/components/common/States";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      setUsers(await authService.listUsersAdmin());
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const updateUser = async (
    id: string,
    patch: { isActive?: boolean; isBlocked?: boolean; role?: UserRole },
    successMsg: string,
  ) => {
    try {
      await authService.updateUserStatusAdmin(id, patch);
      toast.success(successMsg);
      await load();
    } catch (error) {
      toast.error(errMsg(error));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="User Management"
        description="Manage MongoDB user accounts, active/blocked status, and role assignments"
      />

      <DataTable<User>
        rows={users}
        rowKey={(u) => u.id}
        loading={loading}
        columns={[
          {
            header: "User",
            cell: (u) => (
              <div>
                <p className="font-semibold text-secondary">{u.fullName}</p>
                <p className="text-xs text-muted-foreground">{u.email} · {u.phone}</p>
              </div>
            ),
          },
          {
            header: "Role",
            cell: (u) => (
              <Select
                value={u.role}
                onValueChange={(v) => void updateUser(u.id, { role: v as UserRole }, `Role updated to ${v}`)}
              >
                <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="customer">Customer</SelectItem>
                  <SelectItem value="vendor">Vendor</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
            ),
          },
          { header: "Status", cell: (u) => <StatusBadge status={u.status} /> },
          { header: "Joined", cell: (u) => fmtDate(u.createdAt) },
          {
            header: "Actions",
            cell: (u) => (
              <div className="flex flex-wrap gap-1.5">
                {u.isActive !== false ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void updateUser(u.id, { isActive: false }, "User deactivated")}
                  >
                    Deactivate
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    onClick={() => void updateUser(u.id, { isActive: true }, "User activated")}
                  >
                    Activate
                  </Button>
                )}
                {u.isBlocked ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void updateUser(u.id, { isBlocked: false }, "User unblocked")}
                  >
                    Unblock
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => void updateUser(u.id, { isBlocked: true }, "User blocked")}
                  >
                    Block
                  </Button>
                )}
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}
