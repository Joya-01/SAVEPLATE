"use client";

import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
  type Timestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { DonationCategory, FlashDeal, FlashDealContactMethod, User } from "@/lib/types";

type FlashDealDoc = Omit<FlashDeal, "createdAt" | "expiresAt"> & {
  createdAt: Timestamp | Date | null;
  expiresAt: Timestamp | Date | null;
};

function tsToDate(v: Timestamp | Date | null | undefined): Date {
  if (!v) return new Date();
  // Firestore Timestamp duck-typing
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const anyV = v as any;
  if (typeof anyV?.toDate === "function") return anyV.toDate();
  return v as Date;
}

export async function createFlashDeal(params: {
  title: string;
  description: string;
  category: DonationCategory;
  originalPrice: number;
  flashPrice: number;
  suggestedPrice?: number;
  demandScore?: number;
  quantity: string;
  expiresAt: Date;
  vendor: User;
  contactMethod: FlashDealContactMethod;
  contactValue: string;
  imageUrl?: string;
  modelFeatures?: {
    originalPrice: number;
    category: DonationCategory;
    currentTime: string;
    timeToExpiryMs: number;
    totalShelfLifeMs: number;
  };
}) {
  const original = Math.max(0, Number(params.originalPrice) || 0);
  const flash = Math.max(0, Number(params.flashPrice) || 0);
  const discountPercent = original > 0 ? Math.max(0, Math.round(((original - flash) / original) * 100)) : 0;

  return await addDoc(collection(db, "flash_deals"), {
    title: params.title,
    description: params.description,
    category: params.category,
    originalPrice: original,
    flashPrice: flash,
    discountPercent,
    suggestedPrice: params.suggestedPrice ?? null,
    demandScore: params.demandScore ?? null,
    quantity: params.quantity,
    expiresAt: params.expiresAt,
    status: "active",
    vendor: params.vendor,
    contactMethod: params.contactMethod,
    contactValue: params.contactValue,
    imageUrl: params.imageUrl ?? "",
    modelFeatures: params.modelFeatures ?? null,
    createdAt: serverTimestamp(),
  });
}

export async function markFlashDealExpired(flashDealId: string) {
  await updateDoc(doc(db, "flash_deals", flashDealId), {
    status: "expired",
  });
}

export async function markFlashDealSoldOut(flashDealId: string) {
  await updateDoc(doc(db, "flash_deals", flashDealId), {
    status: "sold_out",
  });
}

export function subscribeFlashDeals(cb: (deals: FlashDeal[]) => void) {
  const q = query(collection(db, "flash_deals"), orderBy("createdAt", "desc"));
  return onSnapshot(q, (snap) => {
    const list = snap.docs.map((d) => {
      const data = d.data() as FlashDealDoc;
      const expiresAt = tsToDate(data.expiresAt);
      const computedStatus =
        data.status === "active" && expiresAt.getTime() <= Date.now() ? "expired" : data.status;

      return {
        ...(data as unknown as FlashDeal),
        id: d.id,
        createdAt: tsToDate(data.createdAt),
        expiresAt,
        status: computedStatus,
      };
    });
    cb(list);
  });
}

export function subscribeMyFlashDeals(uid: string, cb: (deals: FlashDeal[]) => void) {
  const q = query(collection(db, "flash_deals"), where("vendor.id", "==", uid));
  return onSnapshot(q, (snap) => {
    const list = snap.docs
      .map((d) => {
        const data = d.data() as FlashDealDoc;
        const expiresAt = tsToDate(data.expiresAt);
        const computedStatus =
          data.status === "active" && expiresAt.getTime() <= Date.now() ? "expired" : data.status;

        return {
          ...(data as unknown as FlashDeal),
          id: d.id,
          createdAt: tsToDate(data.createdAt),
          expiresAt,
          status: computedStatus,
        };
      })
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    cb(list);
  });
}

