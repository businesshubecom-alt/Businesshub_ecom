"use client";

import { useEffect, useState } from "react";
import { Gift, Users } from "lucide-react";
import { referralService } from "@/services/referral.service";
import type { ReferralNode } from "@/types";
import { fmtDate, inr } from "@/utils/format";
import { DataTable } from "@/components/common/DataTable";
import { PageHeader, StatCard } from "@/components/common/States";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Input } from "@/components/ui/input";

export default function AdminReferralsPage() {
  const [nodes, setNodes] = useState<ReferralNode[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void referralService.listAllAdmin().then((list) => {
      setNodes(list);
      setLoading(false);
    });
  }, []);

  const filtered = nodes.filter((n) =>
    `${n.name} ${n.email} ${n.referralCode} ${n.sponsorCode}`.toLowerCase().includes(query.toLowerCase()),
  );
  const eligibleCount = nodes.filter((n) => n.eligibleForReward).length;
  const totalRewardsPaise = nodes.reduce((s, n) => s + (n.eligibleForReward ? n.rewardPaise : 0), 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Referral & Genealogy Management"
        description="Inspect referral codes, sponsor genealogy, and ₹50 restricted purchase credit eligibility"
        actions={
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by code, sponsor, or member..."
            className="w-64"
          />
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={Users} label="Total Referrals Tracked" value={nodes.length} accent="secondary" />
        <StatCard icon={Gift} label="Eligible Referrals" value={eligibleCount} accent="success" />
        <StatCard icon={Gift} label="Restricted Referral Credits" value={inr(totalRewardsPaise)} accent="primary" />
      </div>

      <DataTable<ReferralNode>
        rows={filtered}
        rowKey={(n) => n.id}
        loading={loading}
        columns={[
          {
            header: "Member",
            cell: (n) => (
              <div>
                <p className="font-semibold text-secondary">{n.name}</p>
                <p className="text-xs text-muted-foreground">{n.email}</p>
              </div>
            ),
          },
          { header: "Referral Code", cell: (n) => <span className="font-mono text-xs">{n.referralCode}</span> },
          { header: "Sponsor Code", cell: (n) => <span className="font-mono text-xs text-primary">{n.sponsorCode}</span> },
          { header: "Level", cell: (n) => `Level ${n.level}` },
          { header: "Membership", cell: (n) => <StatusBadge status={n.membershipActive ? "active" : "inactive"} /> },
          {
            header: "₹50 Credit",
            cell: (n) => (n.eligibleForReward && n.rewardPaise > 0 ? inr(n.rewardPaise) : "Not eligible"),
          },
          { header: "Joined", cell: (n) => fmtDate(n.joinedAt) },
        ]}
      />
    </div>
  );
}
