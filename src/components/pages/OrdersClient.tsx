"use client";

import Link from "next/link";
import { Package } from "lucide-react";
import { useMyOrders } from "@/lib/account";
import { Container, SiteLayout } from "@/components/site/SiteLayout";
import { EmptyState, PageTitle } from "@/components/site/bits";
import { OrderCard } from "@/components/site/OrderBits";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export function OrdersClient() {
  const { data, isLoading } = useMyOrders();
  return (
    <SiteLayout>
      <Container className="max-w-4xl">
        <PageTitle title="Your orders" text="Track deliveries and review past purchases." />
        {isLoading || !data ? (
          <Skeleton className="h-48 w-full" />
        ) : data.length ? (
          <div className="space-y-3">
            {data.map((o) => (
              <OrderCard key={o.id} order={o} />
            ))}
          </div>
        ) : (
          <EmptyState icon={Package} title="No orders yet" text="When you place an order it will appear here.">
            <Button asChild>
              <Link href="/products">Start shopping</Link>
            </Button>
          </EmptyState>
        )}
      </Container>
    </SiteLayout>
  );
}
