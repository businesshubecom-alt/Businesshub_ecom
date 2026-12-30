"use client";

import { useEffect, useState } from "react";
import { Copy, Gift, Mail, MessageCircle, Send, Share2, Users, Wallet } from "lucide-react";
import { toast } from "sonner";
import { commissionService } from "@/services/commission.service";
import { referralService, type ReferralDashboardData } from "@/services/referral.service";
import type { CommissionRecord, ReferralNode } from "@/types";
import { fmtDate, inr } from "@/utils/format";
import { DataTable } from "@/components/common/DataTable";
import { LoadingSkeleton, PageHeader, StatCard } from "@/components/common/States";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function ReferralsPage() {
  const [data, setData] = useState<ReferralDashboardData | null>(null);
  const [commissions, setCommissions] = useState<CommissionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [canNativeShare, setCanNativeShare] = useState(false);

  useEffect(() => {
    setCanNativeShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
    void Promise.all([referralService.getMyReferrals(), commissionService.listRecords()]).then(([ref, comm]) => {
      setData(ref);
      setCommissions(comm);
      setLoading(false);
    });
  }, []);

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${label} copied`);
    } catch {
      toast.error(`Unable to copy ${label.toLowerCase()}`);
    }
  };

  if (loading || !data) return <LoadingSkeleton rows={5} />;

  const shareText = `Join me on Bzness Hub and earn ₹50 referral credit! Use code ${data.referralCode}: ${data.referralLink}`;
  const encodedUrl = encodeURIComponent(data.referralLink);
  const encodedText = encodeURIComponent(shareText);
  const encodedShortText = encodeURIComponent(
    `Join me on Bzness Hub and earn ₹50 referral credit! Use code ${data.referralCode}`,
  );

  const openShareUrl = (url: string) => {
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleNativeShare = async () => {
    try {
      await navigator.share({
        title: "Join Bzness Hub",
        text: `Join me on Bzness Hub and earn ₹50 referral credit! Use code ${data.referralCode}`,
        url: data.referralLink,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      toast.error("Unable to open device share menu");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Referral & Partner Network"
        description="Track your referral genealogy, ₹50 restricted purchase credits, and 3-level membership commissions"
      />

      {/* Code & Share Card */}
      <section className="rounded-xl border bg-secondary p-6 text-white shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-wider text-primary uppercase">Your Unique Referral Code</p>
            <p className="mt-1 font-mono text-2xl font-extrabold">{data.referralCode}</p>
            <p className="mt-1 text-xs text-white/75 break-all">{data.referralLink}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => void copyText(data.referralCode, "Referral code")}>
              <Copy className="size-3.5" /> Copy Code
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  size="sm"
                  variant="outline"
                  className="border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                >
                  <Share2 className="size-3.5" /> Share Link
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuItem
                  onSelect={() => openShareUrl(`https://wa.me/?text=${encodedText}`)}
                >
                  <MessageCircle className="size-4" /> WhatsApp
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() =>
                    openShareUrl(`https://t.me/share/url?url=${encodedUrl}&text=${encodedShortText}`)
                  }
                >
                  <Send className="size-4" /> Telegram
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() =>
                    openShareUrl(`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`)
                  }
                >
                  <Share2 className="size-4" /> Facebook
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() =>
                    openShareUrl(`https://twitter.com/intent/tweet?text=${encodedShortText}&url=${encodedUrl}`)
                  }
                >
                  <Share2 className="size-4" /> X (Twitter)
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => {
                    window.location.href = `mailto:?subject=${encodeURIComponent("Join Bzness Hub")}&body=${encodedText}`;
                  }}
                >
                  <Mail className="size-4" /> Email
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                {canNativeShare ? (
                  <DropdownMenuItem onSelect={() => void handleNativeShare()}>
                    <Share2 className="size-4" /> More Share Options…
                  </DropdownMenuItem>
                ) : null}
                <DropdownMenuItem onSelect={() => void copyText(data.referralLink, "Referral link")}>
                  <Copy className="size-4" /> Copy Link
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </section>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={Users} label="Total Referrals" value={data.totalReferrals} accent="secondary" />
        <StatCard icon={Gift} label="Eligible Referrals" value={data.eligibleReferrals} accent="success" />
        <StatCard
          icon={Wallet}
          label="₹50 Restricted Referral Credit"
          value={inr(data.restrictedCreditBalancePaise)}
          hint="Purchase credit only — separate from cash-equivalent commissions"
          accent="primary"
        />
      </div>

      {/* Genealogy Tree */}
      <section>
        <h2 className="mb-3 text-lg font-bold text-secondary">Referral Genealogy (Levels 1 – 3)</h2>
        <DataTable<ReferralNode>
          rows={data.genealogy}
          rowKey={(r) => r.id}
          columns={[
            {
              header: "Member",
              cell: (r) => (
                <div>
                  <p className="font-semibold text-secondary">{r.name}</p>
                  <p className="text-xs text-muted-foreground">{r.email}</p>
                </div>
              ),
            },
            { header: "Level", cell: (r) => <span className="font-bold text-primary">Level {r.level}</span> },
            { header: "Code", cell: (r) => <span className="font-mono text-xs">{r.referralCode}</span> },
            {
              header: "Membership",
              cell: (r) => <StatusBadge status={r.membershipActive ? "active" : "inactive"} text={r.membershipActive ? "Active" : "Inactive"} />,
            },
            {
              header: "₹50 Credit",
              cell: (r) => (r.eligibleForReward && r.rewardPaise > 0 ? inr(r.rewardPaise) : "—"),
            },
            { header: "Joined", cell: (r) => fmtDate(r.joinedAt) },
          ]}
        />
      </section>

      {/* Membership Commission History */}
      <section>
        <h2 className="mb-3 text-lg font-bold text-secondary">Membership Commission History (Cash-Equivalent)</h2>
        <DataTable<CommissionRecord>
          rows={commissions}
          rowKey={(c) => c.id}
          columns={[
            { header: "Ref", cell: (c) => <span className="font-mono text-xs">{c.transactionRef}</span> },
            { header: "From Member", cell: (c) => c.sourceUserName },
            { header: "Level / Rate", cell: (c) => `Level ${c.level} (${c.ratePercent}%)` },
            { header: "Amount", cell: (c) => <span className="font-bold text-secondary">{inr(c.amountPaise)}</span> },
            { header: "Status", cell: (c) => <StatusBadge status={c.status} /> },
            { header: "Eligible Date", cell: (c) => fmtDate(c.eligibleAt) },
          ]}
        />
      </section>
    </div>
  );
}
