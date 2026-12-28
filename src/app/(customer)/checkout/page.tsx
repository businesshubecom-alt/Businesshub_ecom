"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CreditCard, Gift, MapPin, Plus, ShieldCheck, ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import type { z } from "zod";
import { useAppDispatch, useAppSelector, useAuth } from "@/hooks";
import { launchPaymentCheckout } from "@/lib/payment-gateway";
import { orderService } from "@/services/order.service";
import { paymentService } from "@/services/payment.service";
import { userService } from "@/services/user.service";
import { clearCart } from "@/store/slices/cartSlice";
import { fetchMyWallet } from "@/store/slices/walletSlice";
import { addressSchema } from "@/validations/schemas";
import type { Address, CartItem, PaymentGateway } from "@/types";
import { errMsg, inr, salePrice } from "@/utils/format";
import { cn } from "@/lib/utils";
import { RoleGuard } from "@/components/common/RoleGuard";
import { EmptyState, PageHeader } from "@/components/common/States";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type AddressValues = z.infer<typeof addressSchema>;

export default function CheckoutPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user } = useAuth();
  const cartItems = useAppSelector((s) => s.cart.items);
  const wallet = useAppSelector((s) => s.wallet.balances);

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>("");
  const [paymentGateway, setPaymentGateway] = useState<PaymentGateway>("razorpay");
  const [applyReferralCredit, setApplyReferralCredit] = useState(false);
  const [addressDialogOpen, setAddressDialogOpen] = useState(false);
  const [placing, setPlacing] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AddressValues>({ resolver: zodResolver(addressSchema) });

  useEffect(() => {
    if (!user) return;
    void userService.getAddresses().then((list) => {
      setAddresses(list);
      setSelectedAddressId(list[0]?.id ?? "");
    });
    void dispatch(fetchMyWallet());
  }, [user, dispatch]);

  const vendorGroups = Array.from(
    cartItems.reduce((map, item) => {
      const list = map.get(item.vendorId) ?? { vendorName: item.vendorName, items: [] as CartItem[] };
      list.items.push(item);
      map.set(item.vendorId, list);
      return map;
    }, new Map<string, { vendorName: string; items: CartItem[] }>()).values(),
  );

  const subtotalPaise = cartItems.reduce(
    (sum, i) => sum + salePrice(i.unitPricePaise, i.discountPercent) * i.quantity,
    0,
  );
  const deliveryTotalPaise = vendorGroups.reduce(
    (sum, g) => sum + Math.max(...g.items.map((i) => i.deliveryChargePaise)),
    0,
  );
  const canUseReferralCredit = (wallet?.referralRewardCreditPaise ?? 0) >= 5000;
  const referralDeduction = applyReferralCredit && canUseReferralCredit ? 5000 : 0;
  const payablePaise = Math.max(0, subtotalPaise + deliveryTotalPaise - referralDeduction);

  const onSaveAddress = async (values: AddressValues) => {
    try {
      const saved = await userService.addAddress({
        fullName: values.fullName,
        phone: values.phone,
        line1: values.line1,
        line2: values.line2 ?? "",
        city: values.city,
        state: values.state,
        pincode: values.pincode,
      });
      setAddresses((prev) => [saved, ...prev]);
      setSelectedAddressId(saved.id);
      setAddressDialogOpen(false);
      reset();
      toast.success("Delivery address saved");
    } catch (error) {
      toast.error(errMsg(error));
    }
  };

  const handlePlaceOrder = async () => {
    const address = addresses.find((a) => a.id === selectedAddressId);
    if (!address) {
      toast.error("Please select or add a delivery address");
      return;
    }
    setPlacing(true);
    try {
      const order = await orderService.createOrder({
        address,
        items: cartItems,
        applyReferralCredit: referralDeduction > 0,
        applyWalletPaise: 0,
        paymentGateway,
      });

      if (paymentGateway === "razorpay" || paymentGateway === "cashfree") {
        const session = await paymentService.createCheckoutSession({
          orderId: order.id,
          gateway: paymentGateway,
          amountPaise: order.payablePaise,
        });
        const gwRes = await launchPaymentCheckout(session, {
          name: user?.fullName ?? address.fullName,
          email: user?.email ?? "customer@bznesshub.com",
          phone: address.phone,
        });
        if (gwRes.status === "cancelled") {
          toast.info(gwRes.message);
        } else {
          toast.info(gwRes.message);
        }
      } else {
        toast.success(`Order ${order.orderNumber} placed!`);
      }

      await dispatch(clearCart());
      router.push(`/account/orders/${order.id}`);
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setPlacing(false);
    }
  };

  return (
    <RoleGuard>
      <div className="mx-auto max-w-7xl px-4 py-8">
        <PageHeader title="Multi-Vendor Checkout" description="One unified payment split across vendor sub-orders" />

        {cartItems.length === 0 ? (
          <EmptyState
            icon={ShoppingCart}
            title="No items in checkout"
            description="Add items to your cart before proceeding to checkout."
            action={<Button asChild><Link href="/products">Shop Products</Link></Button>}
          />
        ) : (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
            <div className="space-y-6">
              {/* Address Selection */}
              <section className="rounded-xl border bg-card p-5 shadow-card">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="flex items-center gap-2 font-bold text-secondary">
                    <MapPin className="size-4 text-primary" /> Delivery Address
                  </h2>
                  <Dialog open={addressDialogOpen} onOpenChange={setAddressDialogOpen}>
                    <DialogTrigger asChild>
                      <Button size="sm" variant="outline">
                        <Plus className="size-3.5" /> Add Address
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>New Delivery Address</DialogTitle>
                      </DialogHeader>
                      <form onSubmit={(e) => void handleSubmit(onSaveAddress)(e)} className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1">
                          <Label>Full Name</Label>
                          <Input {...register("fullName")} />
                          {errors.fullName ? <p className="text-xs text-destructive">{errors.fullName.message}</p> : null}
                        </div>
                        <div className="space-y-1">
                          <Label>Phone</Label>
                          <Input {...register("phone")} />
                          {errors.phone ? <p className="text-xs text-destructive">{errors.phone.message}</p> : null}
                        </div>
                        <div className="space-y-1 sm:col-span-2">
                          <Label>Address Line 1</Label>
                          <Input {...register("line1")} />
                          {errors.line1 ? <p className="text-xs text-destructive">{errors.line1.message}</p> : null}
                        </div>
                        <div className="space-y-1 sm:col-span-2">
                          <Label>Landmark (Optional)</Label>
                          <Input {...register("line2")} />
                        </div>
                        <div className="space-y-1">
                          <Label>City</Label>
                          <Input {...register("city")} />
                          {errors.city ? <p className="text-xs text-destructive">{errors.city.message}</p> : null}
                        </div>
                        <div className="space-y-1">
                          <Label>State</Label>
                          <Input {...register("state")} />
                          {errors.state ? <p className="text-xs text-destructive">{errors.state.message}</p> : null}
                        </div>
                        <div className="space-y-1">
                          <Label>PIN Code</Label>
                          <Input {...register("pincode")} />
                          {errors.pincode ? <p className="text-xs text-destructive">{errors.pincode.message}</p> : null}
                        </div>
                        <div className="flex items-end">
                          <Button type="submit" className="w-full">Save Address</Button>
                        </div>
                      </form>
                    </DialogContent>
                  </Dialog>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {addresses.map((addr) => (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => setSelectedAddressId(addr.id)}
                      className={cn(
                        "rounded-xl border p-3.5 text-left text-sm transition",
                        selectedAddressId === addr.id
                          ? "border-primary bg-primary/[0.03] ring-2 ring-primary/20"
                          : "hover:bg-muted/40",
                      )}
                    >
                      <p className="font-bold text-secondary">{addr.fullName}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{addr.line1}{addr.line2 ? `, ${addr.line2}` : ""}</p>
                      <p className="text-xs text-muted-foreground">{addr.city}, {addr.state} - {addr.pincode}</p>
                      <p className="mt-1 text-xs font-medium">{addr.phone}</p>
                    </button>
                  ))}
                </div>
              </section>

              {/* Restricted ₹50 Referral Credit */}
              <section className="rounded-xl border bg-card p-5 shadow-card">
                <div className="flex items-start gap-3">
                  <Checkbox
                    id="ref-credit"
                    disabled={!canUseReferralCredit}
                    checked={applyReferralCredit}
                    onCheckedChange={(v) => setApplyReferralCredit(Boolean(v))}
                  />
                  <div>
                    <Label htmlFor="ref-credit" className="flex items-center gap-1.5 font-semibold text-secondary">
                      <Gift className="size-4 text-primary" /> Apply ₹50 Restricted Referral Purchase Credit
                    </Label>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Available referral credit balance: <strong>{inr(wallet?.referralRewardCreditPaise ?? 0)}</strong>. Restricted purchase credits are separate from withdrawable cash commissions.
                    </p>
                  </div>
                </div>
              </section>

              {/* Payment Method */}
              <section className="rounded-xl border bg-card p-5 shadow-card">
                <h2 className="mb-3 flex items-center gap-2 font-bold text-secondary">
                  <CreditCard className="size-4 text-primary" /> Payment Gateway
                </h2>
                <div className="grid gap-3 sm:grid-cols-3">
                  {[
                    { id: "razorpay" as const, title: "Razorpay", desc: "UPI, Cards, Netbanking" },
                    { id: "cashfree" as const, title: "Cashfree", desc: "Instant UPI & Wallets" },
                    { id: "cod" as const, title: "Cash on Delivery", desc: "Pay at doorstep" },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPaymentGateway(opt.id)}
                      className={cn(
                        "rounded-xl border p-3.5 text-left transition",
                        paymentGateway === opt.id
                          ? "border-primary bg-primary/[0.04] ring-2 ring-primary/20"
                          : "hover:bg-muted/40",
                      )}
                    >
                      <p className="text-sm font-bold text-secondary">{opt.title}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{opt.desc}</p>
                    </button>
                  ))}
                </div>
              </section>
            </div>

            {/* Order Summary */}
            <aside className="h-fit rounded-xl border bg-card p-5 shadow-card">
              <h2 className="font-bold text-secondary">Vendor-Wise Breakdown</h2>
              <div className="mt-3 space-y-3 border-b pb-3 text-xs">
                {vendorGroups.map((g, idx) => {
                  const ship = Math.max(...g.items.map((i) => i.deliveryChargePaise));
                  const sub = g.items.reduce((s, i) => s + salePrice(i.unitPricePaise, i.discountPercent) * i.quantity, 0);
                  return (
                    <div key={idx} className="rounded-lg bg-muted/40 p-2.5">
                      <p className="font-semibold text-secondary">{g.vendorName}</p>
                      <div className="mt-1 flex justify-between text-muted-foreground">
                        <span>{g.items.length} item(s)</span>
                        <span>{inr(sub)}</span>
                      </div>
                      <div className="flex justify-between text-muted-foreground">
                        <span>Shipping</span>
                        <span>{ship === 0 ? "Free" : inr(ship)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-3 space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>{inr(subtotalPaise)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Delivery total</span>
                  <span>{deliveryTotalPaise === 0 ? "Free" : inr(deliveryTotalPaise)}</span>
                </div>
                {referralDeduction > 0 ? (
                  <div className="flex justify-between text-success">
                    <span>₹50 Referral Credit</span>
                    <span>-{inr(referralDeduction)}</span>
                  </div>
                ) : null}
                <div className="flex justify-between border-t pt-3 text-base font-extrabold text-secondary">
                  <span>Payable</span>
                  <span>{inr(payablePaise)}</span>
                </div>
              </div>

              <Button className="mt-5 w-full" disabled={placing} onClick={() => void handlePlaceOrder()}>
                <ShieldCheck className="size-4" />
                {placing ? "Processing..." : `Place Order (${inr(payablePaise)})`}
              </Button>
            </aside>
          </div>
        )}
      </div>
    </RoleGuard>
  );
}
