"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { Clock3, ExternalLink, Tag } from "lucide-react";
import type { FlashDeal } from "@/lib/types";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type FlashDealCardProps = {
  deal: FlashDeal;
};

function getContactHref(deal: FlashDeal) {
  const value = deal.contactValue.trim();
  if (deal.contactMethod === "phone") return `tel:${value}`;
  if (deal.contactMethod === "email") return `mailto:${value}`;
  const phone = value.replace(/\s+/g, "");
  return `https://wa.me/${encodeURIComponent(phone)}`;
}

function formatRemaining(ms: number) {
  if (ms <= 0) return "Expired";
  const totalMinutes = Math.floor(ms / (1000 * 60));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}h ${minutes}m left`;
}

export function FlashDealCard({ deal }: FlashDealCardProps) {
  const [now, setNow] = useState(Date.now());
  const remaining = deal.expiresAt.getTime() - now;
  const isExpired = deal.status === "expired" || remaining <= 0;
  const totalShelfLifeMs =
    deal.modelFeatures?.totalShelfLifeMs ??
    Math.max(1, deal.expiresAt.getTime() - deal.createdAt.getTime());
  const remainingRatio = Math.max(0, Math.min(1, remaining / totalShelfLifeMs));
  const urgencyBoost = Math.round((1 - remainingRatio) * 20);
  const timeAwareDiscountPercent = Math.min(95, Math.max(deal.discountPercent, deal.discountPercent + urgencyBoost));

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 60000);
    return () => window.clearInterval(id);
  }, []);

  const savings = useMemo(() => {
    const delta = Math.max(0, deal.originalPrice - deal.flashPrice);
    return delta.toFixed(2);
  }, [deal.originalPrice, deal.flashPrice]);

  return (
    <Card className="flex h-full flex-col overflow-hidden">
      <CardHeader className="p-0">
        <div className="relative h-40 w-full bg-muted">
          {deal.imageUrl?.trim() ? (
            deal.imageUrl.startsWith("data:image/") ? (
              <img src={deal.imageUrl} alt={deal.title} className="h-full w-full object-cover" />
            ) : (
              <Image src={deal.imageUrl} alt={deal.title} fill className="object-cover" />
            )
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
              No image available
            </div>
          )}
          <Badge className="absolute right-2 top-2 bg-emerald-600 text-white hover:bg-emerald-600">
            {timeAwareDiscountPercent}% OFF
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="flex-1 space-y-3 p-4">
        <CardTitle className="text-lg">{deal.title}</CardTitle>
        <p className="text-sm text-muted-foreground">{deal.description}</p>
        <div className="flex items-center gap-2 text-sm">
          <Tag className="h-4 w-4" />
          <span>{deal.quantity} • {deal.category}</span>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <Clock3 className={cn("h-4 w-4", isExpired ? "text-destructive" : "text-amber-600")} />
          <span className={cn(isExpired ? "text-destructive font-medium" : "text-amber-700 dark:text-amber-400")}>
            {formatRemaining(remaining)}
          </span>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-xl font-semibold">Rs {deal.flashPrice.toFixed(2)}</span>
          <span className="text-sm text-muted-foreground line-through">Rs {deal.originalPrice.toFixed(2)}</span>
          <span className="text-xs text-emerald-600 dark:text-emerald-400">Save Rs {savings}</span>
        </div>
      </CardContent>
      <CardFooter className="flex items-center justify-between border-t p-4">
        <p className="text-xs text-muted-foreground">{deal.vendor?.name || "Vendor"}</p>
        <Button asChild size="sm" disabled={isExpired || deal.status === "sold_out"}>
          <a href={getContactHref(deal)} target="_blank" rel="noopener noreferrer">
            Contact Vendor
            <ExternalLink className="ml-2 h-4 w-4" />
          </a>
        </Button>
      </CardFooter>
    </Card>
  );
}

