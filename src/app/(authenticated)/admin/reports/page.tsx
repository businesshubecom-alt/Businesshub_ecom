"use client";

import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Boxes, IndianRupee, Store, Users } from "lucide-react";
import { inr } from "@/lib/format";
import { getDemoProducts } from "@/lib/demo-products";
import { getDemoOrders } from "@/lib/demo-orders";
import { broadcastLocalNotification, getLocalSellers } from "@/lib/local-store";
import { PageTitle, StatCard } from "@/components/site/bits";
import { Panel, SimpleTable } from "@/components/site/Dashboard";
import { Field } from "@/components/site/Field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";

export default function AdminReportsPage() {
  const qc = useQueryClient();
  const [saving, setSaving] = useState(false);

  const { data } = useQuery({
    queryKey: ["admin-report-full"],
    queryFn: async () => {
      const products = getDemoProducts();
      const orders = getDemoOrders();
      const sellers = getLocalSellers();
      const orderRevenue = orders.reduce((sum, o) => sum + o.total_paise, 0);

      const sellerMap = new Map<string, { store_name: string; seller_code: string; units: number; revenue: number }>();
      for (const order of orders) {
        for (const item of order.items) {
          const seller = sellers.find((s) => s.id === item.seller_id);
          const code = seller?.seller_code ?? item.seller_id;
          const prev = sellerMap.get(code) ?? {
            store_name: seller?.store_name ?? item.seller_id,
            seller_code: code,
            units: 0,
            revenue: 0,
          };
          prev.units += item.quantity;
          prev.revenue += item.line_total_paise;
          sellerMap.set(code, prev);
        }
      }

      return {
        stats: {
          customers: new Set(orders.map((o) => o.user_id)).size,
          sellers: sellers.length,
          pending_applications: 0,
          pending_products: products.filter((p) => p.status === "pending").length,
          approved_sellers: sellers.filter((s) => s.status === "active").length,
          products: products.length,
          orders: orders.length,
          order_revenue: orderRevenue,
          membership_revenue: 0,
        },
        monthly: [
          {
            month: "Dec 26",
            orders: orders.length,
            order_revenue: orderRevenue,
            membership_revenue: 0,
            new_users: 1,
          },
        ],
        by_seller: Array.from(sellerMap.values()),
      };
    },
  });

  const broadcast = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    setSaving(true);
    const count = broadcastLocalNotification(
      String(form.get("title")),
      String(form.get("body")),
      String(form.get("audience")),
    );
    setSaving(false);
    formElement.reset();
    toast.success(`Notification sent to ${count} users`);
    await qc.invalidateQueries({ queryKey: ["notifications"] });
  };

  const stats = data?.stats;
  return (
    <>
      <PageTitle title="Platform reports" text="Marketplace, membership and seller reporting." />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Users} name="Customers" value={stats?.customers ?? 0} />
        <StatCard icon={Store} name="Sellers" value={stats?.sellers ?? 0} />
        <StatCard icon={Boxes} name="Products" value={stats?.products ?? 0} />
        <StatCard icon={IndianRupee} name="Order revenue" value={inr(stats?.order_revenue ?? 0)} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Monthly performance">
          <SimpleTable
            rows={data?.monthly}
            rowKey={(row) => row.month}
            empty={<p className="text-sm text-muted-foreground">No monthly data.</p>}
            columns={[
              { head: "Month", cell: (row) => row.month },
              { head: "Orders", cell: (row) => row.orders },
              { head: "Revenue", cell: (row) => inr(row.order_revenue) },
              { head: "Membership", cell: (row) => inr(row.membership_revenue) },
              { head: "Users", cell: (row) => row.new_users },
            ]}
          />
        </Panel>
        <Panel title="Seller sales">
          <SimpleTable
            rows={data?.by_seller}
            rowKey={(row) => row.seller_code}
            empty={<p className="text-sm text-muted-foreground">No seller sales.</p>}
            columns={[
              { head: "Seller", cell: (row) => <div><p>{row.store_name}</p><p className="text-xs text-muted-foreground">{row.seller_code}</p></div> },
              { head: "Units", cell: (row) => row.units },
              { head: "Revenue", cell: (row) => inr(row.revenue) },
            ]}
          />
        </Panel>
      </div>
      <div className="mt-6">
        <Panel title="Broadcast notification">
          <form onSubmit={(event) => void broadcast(event)} className="grid gap-3 sm:grid-cols-2">
            <Field name="title" label="Title"><Input name="title" required /></Field>
            <Field name="audience" label="Audience">
              <Select name="audience" defaultValue="all">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All users</SelectItem>
                  <SelectItem value="sellers">Sellers</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field name="body" label="Message" className="sm:col-span-2"><Textarea name="body" required /></Field>
            <div className="sm:col-span-2"><Button type="submit" disabled={saving}>{saving ? "Sending…" : "Send notification"}</Button></div>
          </form>
        </Panel>
      </div>
    </>
  );
}
