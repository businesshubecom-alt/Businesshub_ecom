"use client";

import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { adminService } from "@/services/admin.service";
import { commissionService } from "@/services/commission.service";
import { membershipService } from "@/services/membership.service";
import { walletService } from "@/services/wallet.service";
import { withdrawalService } from "@/services/withdrawal.service";
import { inr } from "@/utils/format";
import { LoadingSkeleton, PageHeader } from "@/components/common/States";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const MONTHLY_DATA = [
  { name: "Sales", value: 418000 },
  { name: "Memberships", value: 79000 },
  { name: "Commissions", value: 15800 },
  { name: "Withdrawals", value: 24500 },
];

export default function AdminReportsPage() {
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState({
    salesPaise: 0,
    vendors: 0,
    customers: 0,
    plans: 0,
    commissionsPaise: 0,
    walletsPaise: 0,
    withdrawalsPaise: 0,
  });

  useEffect(() => {
    void Promise.all([
      adminService.getOverviewStats(),
      membershipService.listPlans(),
      commissionService.listRecords(),
      walletService.listAllWalletsAdmin(),
      withdrawalService.listAllAdmin(),
    ]).then(([overview, plans, comms, wallets, wds]) => {
      setSummary({
        salesPaise: overview.totalSalesPaise,
        vendors: overview.totalVendors,
        customers: overview.totalCustomers,
        plans: plans.length,
        commissionsPaise: comms.reduce((s, c) => s + c.amountPaise, 0),
        walletsPaise: wallets.reduce((s, w) => s + w.customerFundedPaise + w.withdrawableCommissionPaise + w.vendorEarningsPaise, 0),
        withdrawalsPaise: wds.reduce((s, w) => s + w.amountPaise, 0),
      });
      setLoading(false);
    });
  }, []);

  if (loading) return <LoadingSkeleton rows={5} />;

  return (
    <div className="space-y-6">
      <PageHeader title="Platform Reports" description="Sales, vendor, customer, membership, commission, wallet & withdrawal reporting" />

      <Tabs defaultValue="sales">
        <TabsList className="flex flex-wrap h-auto">
          <TabsTrigger value="sales">Sales</TabsTrigger>
          <TabsTrigger value="vendors">Vendors</TabsTrigger>
          <TabsTrigger value="customers">Customers</TabsTrigger>
          <TabsTrigger value="memberships">Memberships</TabsTrigger>
          <TabsTrigger value="commissions">Commissions</TabsTrigger>
          <TabsTrigger value="wallets">Wallets</TabsTrigger>
          <TabsTrigger value="withdrawals">Withdrawals</TabsTrigger>
        </TabsList>

        <TabsContent value="sales" className="mt-4 rounded-xl border bg-card p-6 shadow-card">
          <p className="text-sm text-muted-foreground">Gross Marketplace Sales</p>
          <p className="mt-1 text-3xl font-extrabold text-secondary">{inr(summary.salesPaise)}</p>
          <div className="mt-6 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={MONTHLY_DATA}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip />
                <Bar dataKey="value" fill="#E84B3C" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </TabsContent>

        <TabsContent value="vendors" className="mt-4 rounded-xl border bg-card p-6 shadow-card">
          <p className="text-sm text-muted-foreground">Registered & Active Vendors</p>
          <p className="mt-1 text-3xl font-extrabold text-secondary">{summary.vendors}</p>
        </TabsContent>
        <TabsContent value="customers" className="mt-4 rounded-xl border bg-card p-6 shadow-card">
          <p className="text-sm text-muted-foreground">Registered Customers</p>
          <p className="mt-1 text-3xl font-extrabold text-secondary">{summary.customers}</p>
        </TabsContent>
        <TabsContent value="memberships" className="mt-4 rounded-xl border bg-card p-6 shadow-card">
          <p className="text-sm text-muted-foreground">Active Membership Tiers</p>
          <p className="mt-1 text-3xl font-extrabold text-secondary">{summary.plans}</p>
        </TabsContent>
        <TabsContent value="commissions" className="mt-4 rounded-xl border bg-card p-6 shadow-card">
          <p className="text-sm text-muted-foreground">Total 3-Level Commissions Recorded</p>
          <p className="mt-1 text-3xl font-extrabold text-secondary">{inr(summary.commissionsPaise)}</p>
        </TabsContent>
        <TabsContent value="wallets" className="mt-4 rounded-xl border bg-card p-6 shadow-card">
          <p className="text-sm text-muted-foreground">Combined Cash-Equivalent Wallet Balances</p>
          <p className="mt-1 text-3xl font-extrabold text-secondary">{inr(summary.walletsPaise)}</p>
        </TabsContent>
        <TabsContent value="withdrawals" className="mt-4 rounded-xl border bg-card p-6 shadow-card">
          <p className="text-sm text-muted-foreground">Total Withdrawal Volume</p>
          <p className="mt-1 text-3xl font-extrabold text-secondary">{inr(summary.withdrawalsPaise)}</p>
        </TabsContent>
      </Tabs>
    </div>
  );
}
