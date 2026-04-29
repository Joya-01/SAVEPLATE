"use client";

import { useEffect, useState } from "react";
import type { Donation } from "@/lib/types";
import { subscribeDonations, subscribeMyDonations } from "@/lib/donations";

export function useDonations() {
  const [donations, setDonations] = useState<Donation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = subscribeDonations((list) => {
      setDonations(list);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  return { donations, loading };
}

export function useMyDonations(uid: string | null | undefined) {
  const [donations, setDonations] = useState<Donation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!uid) {
      setDonations([]);
      setLoading(false);
      return;
    }
    const unsub = subscribeMyDonations(uid, (list) => {
      setDonations(list);
      setLoading(false);
    });
    return () => unsub();
  }, [uid]);

  return { donations, loading };
}

