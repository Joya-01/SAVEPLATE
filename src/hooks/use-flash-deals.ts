"use client";

import { useEffect, useState } from "react";
import type { FlashDeal } from "@/lib/types";
import { subscribeFlashDeals, subscribeMyFlashDeals } from "@/lib/flash-deals";

export function useFlashDeals() {
  const [deals, setDeals] = useState<FlashDeal[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = subscribeFlashDeals((list) => {
      setDeals(list);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  return { deals, loading };
}

export function useMyFlashDeals(uid: string | null | undefined) {
  const [deals, setDeals] = useState<FlashDeal[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!uid) {
      setDeals([]);
      setLoading(false);
      return;
    }
    const unsub = subscribeMyFlashDeals(uid, (list) => {
      setDeals(list);
      setLoading(false);
    });
    return () => unsub();
  }, [uid]);

  return { deals, loading };
}

