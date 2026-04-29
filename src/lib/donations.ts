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
import type { Donation, User } from "@/lib/types";

type DonationDoc = Omit<Donation, "createdAt" | "completedAt"> & {
  createdAt: Timestamp | Date | null;
  completedAt?: Timestamp | Date | null;
};

function tsToDate(v: DonationDoc["createdAt"]): Date {
  if (!v) return new Date();
  // Firestore Timestamp duck-typing
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const anyV = v as any;
  if (typeof anyV?.toDate === "function") return anyV.toDate();
  return v as Date;
}

export async function createDonation(params: {
  donor: User;
  foodType: string;
  quantity: string;
  storageCondition: string;
  pickupTime: string;
  address: string;
  imageUrl: string;
  imageHint?: string;
  category: Donation["category"];
}) {
  return await addDoc(collection(db, "donations"), {
    foodType: params.foodType,
    quantity: params.quantity,
    storageCondition: params.storageCondition,
    pickupTime: params.pickupTime,
    address: params.address,
    imageUrl: params.imageUrl,
    imageHint: params.imageHint ?? "donation photo",
    donor: params.donor,
    status: "available",
    category: params.category,
    createdAt: serverTimestamp(),
  });
}

export async function createDonationWithPhotoDataUri(params: {
  donor: User;
  foodType: string;
  quantity: string;
  storageCondition: string;
  pickupTime: string;
  address: string;
  photoDataUri: string;
  category: Donation["category"];
  imageHint?: string;
}) {
  return await addDoc(collection(db, "donations"), {
    foodType: params.foodType,
    quantity: params.quantity,
    storageCondition: params.storageCondition,
    pickupTime: params.pickupTime,
    address: params.address,
    imageUrl: params.photoDataUri,
    imageHint: params.imageHint ?? "donation photo",
    donor: params.donor,
    status: "available",
    category: params.category,
    createdAt: serverTimestamp(),
  });
}

export async function claimDonation(donationId: string, currentUser: User, destinationAddress: string) {
  await updateDoc(doc(db, "donations", donationId), {
    status: "claimed",
    claimedBy: currentUser,
    destinationAddress,
  });
}

export async function schedulePickup(donationId: string, currentUser: User) {
  await updateDoc(doc(db, "donations", donationId), {
    pickedUpBy: currentUser,
    status: "completed",
    completedAt: serverTimestamp(),
  });
}

export function subscribeDonations(cb: (donations: Donation[]) => void) {
  const q = query(collection(db, "donations"), orderBy("createdAt", "desc"));
  return onSnapshot(q, (snap) => {
    const list = snap.docs.map((d) => {
      const data = d.data() as DonationDoc;
      return {
        ...(data as unknown as Donation),
        id: d.id,
        createdAt: tsToDate(data.createdAt),
        completedAt: data.completedAt ? tsToDate(data.completedAt) : undefined,
      };
    });
    cb(list);
  });
}

export function subscribeMyDonations(uid: string, cb: (donations: Donation[]) => void) {
  // Avoid requiring a composite index on donor.id + createdAt by sorting client-side.
  const q = query(collection(db, "donations"), where("donor.id", "==", uid));
  return onSnapshot(q, (snap) => {
    const list = snap.docs
      .map((d) => {
        const data = d.data() as DonationDoc;
        return {
          ...(data as unknown as Donation),
          id: d.id,
          createdAt: tsToDate(data.createdAt),
          completedAt: data.completedAt ? tsToDate(data.completedAt) : undefined,
        };
      })
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    cb(list);
  });
}

