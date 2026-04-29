

export type Role = "donor" | "volunteer" | "organization";

export type User = {
  id: string;
  name: string;
  email: string;
  avatarUrl: string;
  role: Role;
};

export type DonationCategory = "Edible" | "Usable" | "Compost";

export type DonationStatus = "available" | "claimed" | "completed";
export type FlashDealStatus = "active" | "expired" | "sold_out";
export type FlashDealContactMethod = "phone" | "whatsapp" | "email";

export type Donation = {
  id: string;
  foodType: string;
  quantity: string;
  storageCondition: string;
  pickupTime: string;
  address: string;
  destinationAddress?: string;
  imageUrl: string;
  imageHint: string;
  donor: User;
  status: DonationStatus;
  category: DonationCategory;
  claimedBy?: User;
  pickedUpBy?: User;
  createdAt: Date;
  completedAt?: Date;
};

export type FlashDeal = {
  id: string;
  title: string;
  description: string;
  category: DonationCategory;
  originalPrice: number;
  flashPrice: number;
  discountPercent: number;
  suggestedPrice?: number;
  demandScore?: number;
  quantity: string;
  expiresAt: Date;
  status: FlashDealStatus;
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
  createdAt: Date;
};

export type CommunityPost = {
  id: string;
  author: User;
  content: string;
  imageUrl?: string;
  imageHint?: string;
  createdAt: Date;
  likes: number;
  comments: {
    id: string;
    author: User;
    content: string;
  }[];
};

export type Badge = {
    id: string;
    name: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
};
