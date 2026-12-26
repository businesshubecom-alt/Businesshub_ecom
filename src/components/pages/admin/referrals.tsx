import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Gift, Users } from "lucide-react";
import { toast } from "sonner";
import {
  DEMO_REFERRAL_ELIGIBILITY_EVENT,
  DEMO_REFERRAL_REWARD_PAISE,
  addDemoOrderEvent,
  addDemoReferral,
  getDemoReferralNetwork,
  getDemoReferralStatus,
  loadDemoReferralState,
  saveDemoReferralState,
  setDemoReferralActivation,
  setDemoSpecialProduct,
  updateDemoOrderEvent,
  type DemoOrderStatus,
  type DemoPaymentMethod,
  type DemoReferralState,
} from "@/lib/demo-referrals";
import { demoProducts } from "@/lib/demo-data";
import { getDemoRole } from "@/lib/demo-session";
import { errMsg, fmtDateTime, inr } from "@/lib/format";
import { PageTitle, StatCard, StatusBadge } from "@/components/site/bits";
import { Panel, SimpleTable, type Column } from "@/components/site/Dashboard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const ORDER_STATUSES: DemoOrderStatus[] = [
  "pending",
  "paid",
  "delivered",
  "failed",
  "cancelled",
  "refunded",
];
const PAYMENT_METHODS: DemoPaymentMethod[] = ["online", "cod"];

export function AdminReferrals() {
  const isDemoAdmin = getDemoRole() === "admin";
  const [state, setState] = useState<DemoReferralState | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [activationReason, setActivationReason] = useState("");
  const [activationReviewed, setActivationReviewed] = useState(false);
  const [specialProductReason, setSpecialProductReason] = useState("");

  useEffect(() => {
    if (!isDemoAdmin) return;
    try {
      setState(loadDemoReferralState());
    } catch (error) {
      setLoadError(errMsg(error));
    }
  }, [isDemoAdmin]);

  const commit = (update: (current: DemoReferralState) => DemoReferralState, message: string) => {
    if (!state) return;
    try {
      const next = update(state);
      saveDemoReferralState(next);
      setState(next);
      toast.success(message);
    } catch (error) {
      toast.error(errMsg(error));
    }
  };

  const referralRows = useMemo(() => {
    if (!state) return [];
    const rootCustomers = state.customers.filter((customer) => !customer.sponsorId);
    const rows = rootCustomers.flatMap((root) =>
      getDemoReferralNetwork(state, root.id).map(({ customer, level }) => ({
        customer,
        level,
        sponsor:
          state.customers.find((item) => item.id === customer.sponsorId)?.displayName ?? "Unknown",
        status: getDemoReferralStatus(state, customer.id),
      })),
    );
    const query = search.trim().toLowerCase();
    return query
      ? rows.filter((row) =>
          `${row.customer.displayName} ${row.customer.referralCode} ${row.sponsor} ${row.status} ${row.level}`
            .toLowerCase()
            .includes(query),
        )
      : rows;
  }, [search, state]);

  const referralColumns: Column<(typeof referralRows)[number]>[] = [
    { head: "DEMO customer", cell: (row) => row.customer.displayName },
    {
      head: "Referral code",
      cell: (row) => <span className="font-mono">{row.customer.referralCode}</span>,
    },
    { head: "Original sponsor", cell: (row) => row.sponsor },
    { head: "Level", cell: (row) => `Level ${row.level}` },
    { head: "Joined", cell: (row) => fmtDateTime(row.customer.joinedAt) },
    { head: "Reward status", cell: (row) => <StatusBadge status={row.status} /> },
  ];

  const creditRows = state
    ? [...state.ledger].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    : [];
  const creditColumns: Column<(typeof creditRows)[number]>[] = [
    { head: "Type", cell: (row) => <StatusBadge status={row.type} /> },
    {
      head: "Original sponsor",
      cell: (row) =>
        state?.customers.find((customer) => customer.id === row.sponsorId)?.displayName ??
        "Unknown",
    },
    {
      head: "Referred customer",
      cell: (row) =>
        state?.customers.find((customer) => customer.id === row.referredCustomerId)?.displayName ??
        "Unknown",
    },
    { head: "Order event", cell: (row) => row.orderEventId },
    { head: "Date", cell: (row) => fmtDateTime(row.createdAt) },
    { head: "Amount", cell: (row) => inr(row.amountPaise) },
  ];
  const totalReferrals = state?.customers.filter((customer) => customer.sponsorId).length ?? 0;
  const eligibleReferrals =
    state?.customers.filter(
      (customer) => customer.sponsorId && getDemoReferralStatus(state, customer.id) === "eligible",
    ).length ?? 0;
  const pendingReferrals =
    state?.customers.filter(
      (customer) => customer.sponsorId && getDemoReferralStatus(state, customer.id) === "pending",
    ).length ?? 0;
  const totalIssuedPaise =
    state?.ledger
      .filter((entry) => entry.type === "credit")
      .reduce((sum, entry) => sum + entry.amountPaise, 0) ?? 0;

  const addReferral = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!state) return;
    const form = new FormData(event.currentTarget);
    commit(
      (current) =>
        addDemoReferral(
          current,
          {
            displayName: String(form.get("display_name")),
            sponsorCode: String(form.get("sponsor_code")),
            reason: String(form.get("reason")),
          },
          "admin",
        ),
      "DEMO referral added",
    );
    event.currentTarget.reset();
  };

  const addOrderEvent = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!state) return;
    const form = new FormData(event.currentTarget);
    commit(
      (current) =>
        addDemoOrderEvent(
          current,
          {
            referredCustomerId: String(form.get("customer_id")),
            paymentMethod: String(form.get("payment_method")) as DemoPaymentMethod,
            status: String(form.get("status")) as DemoOrderStatus,
            paymentConfirmed: form.get("payment_confirmed") === "on",
            reason: String(form.get("reason")),
          },
          "admin",
        ),
      "DEMO order event recorded",
    );
    event.currentTarget.reset();
  };

  const activateRewards = () => {
    if (!activationReviewed) {
      toast.error("Review the reward rule before activating it.");
      return;
    }
    commit(
      (current) =>
        setDemoReferralActivation(current, !current.config.active, activationReason, "admin"),
      state?.config.active
        ? "DEMO referral rewards deactivated"
        : "DEMO referral rewards activated",
    );
    setActivationReviewed(false);
    setActivationReason("");
  };

  if (!isDemoAdmin) {
    return (
      <>
        <PageTitle
          title="Referral Management"
          text="Production referral controls are not connected."
        />
        <Panel title="DEMO-only controls">
          <p className="text-sm text-muted-foreground">
            These referral controls are available only in the DEMO Super Admin session. Production
            referral management requires secure database tables, RLS policies, and transactional
            RPCs.
          </p>
        </Panel>
      </>
    );
  }

  if (loadError) {
    return (
      <>
        <PageTitle title="Referral Management" text="DEMO-only local preview controls." />
        <Panel title="DEMO preview unavailable">
          <p className="text-sm text-destructive">{loadError}</p>
        </Panel>
      </>
    );
  }
  if (!state)
    return <p className="text-sm text-muted-foreground">Loading DEMO referral controls…</p>;

  return (
    <>
      <PageTitle
        title="Referral Management"
        text="Review and configure the local DEMO referral preview."
      />
      <div className="mb-6 rounded-xl border border-warning/40 bg-warning/10 p-4 text-sm">
        <p className="font-semibold">DEMO controls only — not production data</p>
        <p className="mt-1 text-muted-foreground">
          Changes are stored in this browser and never affect real customer balances, real orders,
          or checkout. Local storage is editable and is not a secure ledger.
        </p>
      </div>

      <div className="space-y-6">
        <section
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
          aria-label="DEMO referral statistics"
        >
          <StatCard icon={Users} name="DEMO referrals" value={totalReferrals} />
          <StatCard icon={Users} name="Eligible referrals" value={eligibleReferrals} />
          <StatCard icon={Users} name="Pending referrals" value={pendingReferrals} />
          <StatCard
            icon={Gift}
            name="Credit issued"
            value={inr(totalIssuedPaise)}
            hint="DEMO ledger only"
          />
        </section>

        <Panel title="Reward eligibility configuration">
          <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_320px]">
            <div className="space-y-3 text-sm">
              <p>
                <span className="font-semibold">Reward:</span> ₹50 restricted referral purchase
                credit per eligible referred customer.
              </p>
              <p>
                <span className="font-semibold">Eligibility event:</span> First successfully paid
                order by the referred customer.
              </p>
              <p>
                <span className="font-semibold">One-time limit:</span> One ₹50 reward to that
                customer’s original sponsor.
              </p>
              <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
                <li>
                  Online orders qualify only when payment is confirmed and the order is paid or
                  delivered.
                </li>
                <li>COD orders qualify only after delivery and confirmed payment.</li>
                <li>
                  Pending, failed, cancelled, and refunded orders do not qualify. A later
                  invalidation adds an immutable DEMO reversal.
                </li>
                <li>
                  Automatic DEMO credits are {state.config.active ? "active" : "disabled"} until
                  explicitly activated here.
                </li>
              </ul>
              <p className="rounded-lg bg-muted p-3 text-xs text-muted-foreground">
                Activation evaluates eligible DEMO events already recorded and future DEMO events.
                It does not activate production rewards or create checkout discounts.
              </p>
            </div>
            <div className="space-y-3 rounded-lg border p-4">
              <StatusBadge
                status={state.config.active ? "active" : "pending"}
                text={state.config.active ? "DEMO rewards active" : "DEMO rewards disabled"}
              />
              <p className="text-xs text-muted-foreground">
                Configured event: {DEMO_REFERRAL_ELIGIBILITY_EVENT.replaceAll("_", " ")}. Reward
                amount is fixed at {inr(DEMO_REFERRAL_REWARD_PAISE)}.
              </p>
              {state.config.activatedAt ? (
                <p className="text-xs text-muted-foreground">
                  Last activation: {fmtDateTime(state.config.activatedAt)}
                </p>
              ) : null}
              <Input
                aria-label="Reason for activating or deactivating DEMO rewards"
                placeholder="Reason required"
                value={activationReason}
                onChange={(event) => setActivationReason(event.target.value)}
              />
              <label className="flex items-start gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={activationReviewed}
                  onChange={(event) => setActivationReviewed(event.target.checked)}
                />
                <span>
                  I reviewed the ₹50 event rule and understand this only affects DEMO preview data.
                </span>
              </label>
              <Button
                type="button"
                variant={state.config.active ? "destructive" : "default"}
                disabled={!activationReviewed || activationReason.trim().length < 3}
                onClick={activateRewards}
              >
                {state.config.active ? "Deactivate DEMO rewards" : "Activate DEMO rewards"}
              </Button>
            </div>
          </div>
        </Panel>

        <div className="grid gap-6 lg:grid-cols-2">
          <Panel title="Add a DEMO referral">
            <form onSubmit={addReferral} className="space-y-3">
              <Field label="Permitted display name">
                <Input name="display_name" required minLength={2} maxLength={60} />
              </Field>
              <Field label="Original sponsor’s DEMO referral code">
                <select
                  name="sponsor_code"
                  required
                  defaultValue={state.customers[0]?.referralCode ?? ""}
                  className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                >
                  {state.customers.map((customer) => (
                    <option key={customer.id} value={customer.referralCode}>
                      {customer.displayName} — {customer.referralCode}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Reason (required)">
                <Input name="reason" required minLength={3} />
              </Field>
              <Button type="submit">Add DEMO referral</Button>
            </form>
          </Panel>

          <Panel title="Record a DEMO order eligibility event">
            <form onSubmit={addOrderEvent} className="space-y-3">
              <Field label="Referred DEMO customer">
                <select
                  name="customer_id"
                  required
                  defaultValue=""
                  className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                >
                  <option value="" disabled>
                    Select customer
                  </option>
                  {state.customers
                    .filter((customer) => customer.sponsorId)
                    .map((customer) => (
                      <option key={customer.id} value={customer.id}>
                        {customer.displayName}
                      </option>
                    ))}
                </select>
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Payment method">
                  <select
                    name="payment_method"
                    className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                    defaultValue="online"
                  >
                    {PAYMENT_METHODS.map((method) => (
                      <option key={method} value={method}>
                        {method === "cod" ? "Cash on delivery" : "Online"}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Order status">
                  <select
                    name="status"
                    className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                    defaultValue="pending"
                  >
                    {ORDER_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input name="payment_confirmed" type="checkbox" />
                Payment confirmed
              </label>
              <Field label="Reason (required)">
                <Input name="reason" required minLength={3} />
              </Field>
              <Button
                type="submit"
                disabled={!state.customers.some((customer) => customer.sponsorId)}
              >
                Record DEMO event
              </Button>
            </form>
          </Panel>
        </div>

        <Panel title="Referral genealogy">
          <div className="mb-4 max-w-md">
            <Input
              aria-label="Search DEMO referrals"
              placeholder="Search by display name, code, level or status"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <SimpleTable
            rows={referralRows}
            rowKey={(row) => row.customer.id}
            empty={<p className="text-sm text-muted-foreground">No matching DEMO referrals.</p>}
            columns={referralColumns}
          />
        </Panel>

        <Panel title="DEMO order eligibility events">
          {state.orderEvents.length ? (
            <div className="space-y-3">
              {state.orderEvents.map((event) => {
                const customer = state.customers.find(
                  (item) => item.id === event.referredCustomerId,
                );
                return (
                  <form
                    key={event.id}
                    className="grid gap-3 rounded-lg border p-3 md:grid-cols-[minmax(0,1fr)_150px_150px_auto_minmax(180px,1fr)_auto] md:items-end"
                    onSubmit={(formEvent) => {
                      formEvent.preventDefault();
                      const form = new FormData(formEvent.currentTarget);
                      commit(
                        (current) =>
                          updateDemoOrderEvent(
                            current,
                            event.id,
                            {
                              status: String(form.get("status")) as DemoOrderStatus,
                              paymentConfirmed: form.get("payment_confirmed") === "on",
                              reason: String(form.get("reason")),
                            },
                            "admin",
                          ),
                        "DEMO eligibility event updated",
                      );
                    }}
                  >
                    <div className="text-sm">
                      <p className="font-medium">
                        {customer?.displayName ?? "Unknown DEMO customer"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {event.paymentMethod.toUpperCase()} · {fmtDateTime(event.createdAt)}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Reward: {getDemoReferralStatus(state, event.referredCustomerId)}
                      </p>
                    </div>
                    <Field label="Status">
                      <select
                        name="status"
                        className="h-10 w-full rounded-md border bg-background px-2 text-sm"
                        defaultValue={event.status}
                      >
                        {ORDER_STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Payment confirmed">
                      <input
                        name="payment_confirmed"
                        type="checkbox"
                        defaultChecked={event.paymentConfirmed}
                        className="size-4"
                      />
                    </Field>
                    <Field label="Reason">
                      <Input name="reason" required minLength={3} placeholder="Required" />
                    </Field>
                    <Button type="submit" variant="outline">
                      Save status
                    </Button>
                  </form>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No DEMO order events recorded.</p>
          )}
        </Panel>

        <Panel title="DEMO Special Product List">
          <p className="mb-3 text-sm text-muted-foreground">
            This list is a preview only. Demo credit is never applied to the live cart or checkout.
          </p>
          <div className="mb-4 max-w-md">
            <Input
              aria-label="Reason for changing the DEMO Special Product List"
              placeholder="Reason required for list changes"
              value={specialProductReason}
              onChange={(event) => setSpecialProductReason(event.target.value)}
            />
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {demoProducts.map((product) => {
              const eligible = state.specialProductIds.includes(product.id);
              return (
                <label
                  key={product.id}
                  className="flex items-center gap-3 rounded-lg border p-3 text-sm"
                >
                  <input
                    type="checkbox"
                    checked={eligible}
                    disabled={specialProductReason.trim().length < 3}
                    onChange={(event) =>
                      commit(
                        (current) =>
                          setDemoSpecialProduct(
                            current,
                            product.id,
                            event.target.checked,
                            specialProductReason,
                            "admin",
                          ),
                        event.target.checked
                          ? "DEMO product added to Special Product List"
                          : "DEMO product removed from Special Product List",
                      )
                    }
                  />
                  <span>{product.name}</span>
                  {eligible ? <StatusBadge status="active" text="DEMO eligible" /> : null}
                </label>
              );
            })}
          </div>
        </Panel>

        <Panel title="DEMO referral audit history">
          <SimpleTable
            rows={[...state.audit].sort((a, b) => b.createdAt.localeCompare(a.createdAt))}
            rowKey={(entry) => entry.id}
            empty={<p className="text-sm text-muted-foreground">No DEMO audit events.</p>}
            columns={[
              { head: "Action", cell: (entry) => entry.action.replaceAll("_", " ") },
              { head: "Reason", cell: (entry) => entry.reason },
              { head: "Details", cell: (entry) => entry.details },
              { head: "Date", cell: (entry) => fmtDateTime(entry.createdAt) },
            ]}
          />
        </Panel>
      </div>
    </>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="space-y-1.5">
      <span className="block text-sm font-medium">{label}</span>
      {children}
    </label>
  );
}
