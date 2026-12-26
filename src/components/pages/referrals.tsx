import { useEffect, useState } from "react";
import { Copy, Gift, Link2, Users } from "lucide-react";
import { toast } from "sonner";
import { useMe } from "@/lib/auth";
import { getDemoRole } from "@/lib/demo-session";
import {
  getDemoReferralNetwork,
  getDemoReferralStats,
  getDemoReferralStatus,
  loadDemoReferralState,
  type DemoReferralState,
} from "@/lib/demo-referrals";
import { demoProducts } from "@/lib/demo-data";
import { errMsg, fmtDateTime, inr } from "@/lib/format";
import { Container, SiteLayout } from "@/components/site/SiteLayout";
import { PageTitle, StatusBadge } from "@/components/site/bits";
import { Panel, SimpleTable, type Column } from "@/components/site/Dashboard";
import { StatCard } from "@/components/site/bits";
import { Button } from "@/components/ui/button";

export function CustomerReferrals() {
  const { data: me } = useMe();
  const isDemoCustomer = getDemoRole() === "customer";
  const [state, setState] = useState<DemoReferralState | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!isDemoCustomer) return;
    try {
      setState(loadDemoReferralState());
    } catch (error) {
      setLoadError(errMsg(error));
    }
  }, [isDemoCustomer]);

  const customer = state?.customers.find((item) => item.id === "demo-customer");
  const network = state && customer ? getDemoReferralNetwork(state, customer.id) : [];
  const stats = state && customer ? getDemoReferralStats(state, customer.id) : null;
  const rewardHistory =
    state && customer
      ? state.ledger
          .filter((entry) => entry.sponsorId === customer.id)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      : [];
  const specialProducts = state
    ? demoProducts.filter((product) => state.specialProductIds.includes(product.id))
    : [];

  const referralLink = () => {
    if (!customer) throw new Error("Your DEMO referral code is not available yet.");
    const url = new URL("/auth", window.location.origin);
    url.searchParams.set("tab", "register");
    url.searchParams.set("ref", customer.referralCode);
    return url.toString();
  };

  const copy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${label} copied`);
    } catch (error) {
      toast.error(errMsg(error));
    }
  };

  const share = async () => {
    try {
      const url = referralLink();
      if (navigator.share) {
        await navigator.share({
          title: "Join Bznesshub",
          text: "Join the Bznesshub demo marketplace using my referral link.",
          url,
        });
        return;
      }
      await copy(url, "Referral link");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      toast.error(errMsg(error));
    }
  };

  const networkColumns: Column<(typeof network)[number]>[] = [
    { head: "Customer", cell: (row) => row.customer.displayName },
    { head: "Level", cell: (row) => `Level ${row.level}` },
    { head: "Referred on", cell: (row) => fmtDateTime(row.customer.joinedAt) },
    {
      head: "Status",
      cell: (row) => <StatusBadge status={getDemoReferralStatus(state!, row.customer.id)} />,
    },
  ];
  const rewardColumns: Column<(typeof rewardHistory)[number]>[] = [
    {
      head: "Reward",
      cell: (entry) =>
        entry.type === "credit"
          ? "Referral credit"
          : entry.type === "reversal"
            ? "Reversal"
            : "Redemption",
    },
    {
      head: "Referral",
      cell: (entry) =>
        state?.customers.find((item) => item.id === entry.referredCustomerId)?.displayName ??
        "DEMO referral",
    },
    { head: "Eligibility event", cell: () => "First successfully paid order" },
    { head: "Date", cell: (entry) => fmtDateTime(entry.createdAt) },
    { head: "Amount", cell: (entry) => inr(entry.amountPaise) },
    {
      head: "Current status",
      cell: (entry) => (
        <StatusBadge
          status={
            entry.type === "reversal"
              ? "reversed"
              : entry.type === "redemption"
                ? "redeemed"
                : state
                  ? getDemoReferralStatus(state, entry.referredCustomerId)
                  : "pending"
          }
        />
      ),
    },
    {
      head: "Redemption details",
      cell: (entry) => (entry.type === "redemption" ? "DEMO preview" : "Not redeemed"),
    },
  ];

  return (
    <SiteLayout>
      <Container className="max-w-6xl">
        <PageTitle
          title="Referral & Rewards"
          text="Share your code and follow your DEMO referral network."
        />
        {isDemoCustomer ? (
          <>
            <div className="mb-6 rounded-xl border border-warning/40 bg-warning/10 p-4 text-sm">
              <p className="font-semibold">DEMO preview only</p>
              <p className="mt-1 text-muted-foreground">
                This browser-local preview is not a real customer balance. Demo referral credits
                cannot be withdrawn, transferred, or used at checkout.
              </p>
            </div>
            {loadError ? (
              <Panel title="DEMO referral preview unavailable">
                <p className="text-sm text-destructive">{loadError}</p>
              </Panel>
            ) : !state || !customer || !stats ? (
              <p className="text-sm text-muted-foreground">Loading your DEMO referral preview…</p>
            ) : (
              <div className="space-y-6">
                <Panel
                  title="My DEMO referral code"
                  action={<StatusBadge status="pending" text="DEMO" />}
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-mono text-2xl font-bold tracking-wider">
                        {customer.referralCode}
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Codes and links are stored only in this browser preview.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => void copy(customer.referralCode, "Referral code")}
                      >
                        <Copy /> Copy code
                      </Button>
                      <Button type="button" onClick={() => void share()}>
                        <Link2 /> Share referral link
                      </Button>
                    </div>
                  </div>
                  <p className="mt-4 rounded-lg bg-muted p-3 text-xs text-muted-foreground">
                    The link opens registration with this DEMO code. It does not create a permanent
                    production sponsor relationship.
                  </p>
                </Panel>

                <section
                  aria-label="DEMO referral statistics"
                  className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
                >
                  <StatCard icon={Users} name="People referred" value={stats.peopleReferred} />
                  <StatCard
                    icon={Users}
                    name="Successful referrals"
                    value={stats.successfulReferrals}
                    hint="Eligible direct referrals"
                  />
                  <StatCard
                    icon={Users}
                    name="Pending referrals"
                    value={stats.pendingReferrals}
                    hint="Direct referrals awaiting an eligible event"
                  />
                  <StatCard icon={Gift} name="Rewards earned" value={inr(stats.earnedPaise)} />
                  <StatCard
                    icon={Gift}
                    name="Available DEMO credit"
                    value={inr(stats.availablePaise)}
                    hint="Not available at checkout"
                  />
                  <StatCard
                    icon={Gift}
                    name="Referral credit redeemed"
                    value={inr(stats.redeemedPaise)}
                  />
                </section>

                <Panel title="My DEMO referral network">
                  <SimpleTable
                    rows={network}
                    rowKey={(row) => row.customer.id}
                    empty={
                      <p className="text-sm text-muted-foreground">
                        No DEMO referrals yet. A Super Admin can add preview referrals in Referral
                        Management.
                      </p>
                    }
                    columns={networkColumns}
                  />
                </Panel>

                <Panel title="DEMO referral reward history">
                  <p className="mb-4 text-sm text-muted-foreground">
                    The ₹50 purchase credit is restricted to products on the Super Admin’s DEMO
                    Special Product List. It is not cash, cannot be transferred, and never discounts
                    real orders.
                  </p>
                  <SimpleTable
                    rows={rewardHistory}
                    rowKey={(entry) => entry.id}
                    empty={
                      <p className="text-sm text-muted-foreground">
                        No DEMO reward transactions yet.
                      </p>
                    }
                    columns={rewardColumns}
                  />
                </Panel>

                <Panel title="DEMO Special Product List">
                  <p className="mb-4 text-sm text-muted-foreground">
                    These preview products are configured for DEMO eligibility only; no checkout
                    redemption is enabled.
                  </p>
                  {specialProducts.length ? (
                    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {specialProducts.map((product) => (
                        <li key={product.id} className="rounded-lg border p-3 text-sm">
                          <p className="font-medium">{product.name}</p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            DEMO eligible product
                          </p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      No DEMO products are currently eligible.
                    </p>
                  )}
                </Panel>
              </div>
            )}
          </>
        ) : (
          <Panel title="Referral rewards are not enabled for real accounts">
            <p className="text-sm text-muted-foreground">
              The current referral feature is a DEMO-only local preview. It is separate from your
              real customer profile, wallet, orders, and checkout. Production referral accounts will
              be available after secure database and transactional RPC setup.
            </p>
            <p className="mt-3 text-xs text-muted-foreground">
              Signed in as {me?.profile?.full_name || me?.email || "customer"}.
            </p>
          </Panel>
        )}
      </Container>
    </SiteLayout>
  );
}
