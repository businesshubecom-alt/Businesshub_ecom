"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { adminService } from "@/services/admin.service";
import type { AccountStatus, User, UserRole } from "@/types";
import { fmtDate } from "@/utils/format";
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
    setUsers(await adminService.listUsers());
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, []);

  const updateStatus = async (id: string, status: AccountStatus) => {
    await adminService.updateUser(id, { status });
    toast.success(`User marked ${status}`);
    await load();
  };

  const updateRole = async (id: string, role: UserRole) => {
    await adminService.updateUser(id, { role });
    toast.success(`User role updated to ${role}`);
    await load();
  };

  return (
    <div className="space-y-6">
      <PageHeader title="User Management" description="Manage customer accounts, activation status, and role assignments" />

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
          { header: "Referral Code", cell: (u) => <span className="font-mono text-xs">{u.referralCode}</span> },
          {
            header: "Role",
            cell: (u) => (
              <Select value={u.role} onValueChange={(v) => void updateRole(u.id, v as UserRole)}>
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
            cell: (u) =>
              u.status === "active" ? (
                <Button size="sm" variant="outline" onClick={() => void updateStatus(u.id, "inactive")}>
                  Deactivate
                </Button>
              ) : (
                <Button size="sm" onClick={() => void updateStatus(u.id, "active")}>
                  Activate
                </Button>
              ),
          },
        ]}
      />
    </div>
  );
}
