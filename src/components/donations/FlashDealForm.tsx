"use client";

import { useEffect, useMemo, useState } from "react";
import { addHours } from "date-fns";
import { AnimatePresence, motion } from "framer-motion";
import { Brain, Sparkles } from "lucide-react";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useMyFlashDeals } from "@/hooks/use-flash-deals";
import { createFlashDeal } from "@/lib/flash-deals";
import { getMockDemandScore, getSmartDiscountSuggestion } from "@/lib/ml-engine";
import type { DonationCategory, FlashDealContactMethod } from "@/lib/types";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";

type FlashDealFormProps = {
  onCreated?: () => void;
};

type FormValues = {
  title: string;
  description: string;
  category: DonationCategory;
  originalPrice: string;
  flashPrice: string;
  quantity: string;
  expiresInHours: string;
  contactMethod: FlashDealContactMethod;
  contactValue: string;
  imageUrl: string;
};

const DEFAULT_SHELF_LIFE_HOURS = 48;

const initialValues: FormValues = {
  title: "",
  description: "",
  category: "Edible",
  originalPrice: "",
  flashPrice: "",
  quantity: "",
  expiresInHours: "4",
  contactMethod: "phone",
  contactValue: "",
  imageUrl: "",
};

export function FlashDealForm({ onCreated }: FlashDealFormProps) {
  const { user } = useCurrentUser();
  const { deals: historicalDeals } = useMyFlashDeals(user?.id);
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [values, setValues] = useState<FormValues>(initialValues);
  const [isCalculating, setIsCalculating] = useState(false);
  const [isFlashPriceDirty, setIsFlashPriceDirty] = useState(false);

  const demandScore = useMemo(() => getMockDemandScore(historicalDeals), [historicalDeals]);

  const featureInputs = useMemo(() => {
    const currentTime = Date.now();
    const expiresInHours = Number(values.expiresInHours) || 0;
    const expiryTime = addHours(new Date(currentTime), expiresInHours).getTime();
    const timeToExpiryMs = Math.max(0, expiryTime - currentTime);
    const totalShelfLifeMs = DEFAULT_SHELF_LIFE_HOURS * 60 * 60 * 1000;
    return { currentTime, timeToExpiryMs, totalShelfLifeMs };
  }, [values.expiresInHours]);

  const suggestedPrice = useMemo(() => {
    const original = Number(values.originalPrice) || 0;
    if (!original || featureInputs.timeToExpiryMs <= 0) return 0;
    return getSmartDiscountSuggestion({
      originalPrice: original,
      timeToExpiryMs: featureInputs.timeToExpiryMs,
      totalShelfLifeMs: featureInputs.totalShelfLifeMs,
      demandScore,
    });
  }, [values.originalPrice, featureInputs.timeToExpiryMs, featureInputs.totalShelfLifeMs, demandScore]);

  useEffect(() => {
    setIsCalculating(true);
    const timeout = window.setTimeout(() => {
      setIsCalculating(false);
      if (!isFlashPriceDirty && suggestedPrice > 0) {
        setValues((prev) => ({ ...prev, flashPrice: suggestedPrice.toString() }));
      }
    }, 450);
    return () => window.clearTimeout(timeout);
  }, [suggestedPrice, isFlashPriceDirty]);

  const discountPreview = useMemo(() => {
    const original = Number(values.originalPrice) || 0;
    const flash = Number(values.flashPrice) || 0;
    if (original <= 0 || flash <= 0 || flash >= original) return 0;
    return Math.round(((original - flash) / original) * 100);
  }, [values.originalPrice, values.flashPrice]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      setValues((prev) => ({ ...prev, imageUrl: result }));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast({ title: "Please log in", description: "You need to be logged in to create deals.", variant: "destructive" });
      return;
    }
    if (user.role !== "donor") {
      toast({ title: "Only donors can list deals", description: "Switch to a donor account to post Flash Deals.", variant: "destructive" });
      return;
    }

    const originalPrice = Number(values.originalPrice);
    const flashPrice = Number(values.flashPrice);
    const expiresHours = Number(values.expiresInHours);
    if (!originalPrice || !flashPrice || flashPrice >= originalPrice) {
      toast({ title: "Invalid pricing", description: "Flash price must be lower than original price.", variant: "destructive" });
      return;
    }
    if (!expiresHours || expiresHours < 1 || expiresHours > DEFAULT_SHELF_LIFE_HOURS) {
      toast({ title: "Invalid expiry", description: `Expiry must be between 1 and ${DEFAULT_SHELF_LIFE_HOURS} hours.`, variant: "destructive" });
      return;
    }

    const expiryDate = addHours(new Date(), expiresHours);
    const currentTimeIso = new Date(featureInputs.currentTime).toISOString();

    setLoading(true);
    try {
      await createFlashDeal({
        title: values.title.trim(),
        description: values.description.trim(),
        category: values.category,
        originalPrice,
        flashPrice,
        suggestedPrice,
        demandScore,
        quantity: values.quantity.trim(),
        expiresAt: expiryDate,
        vendor: user,
        contactMethod: values.contactMethod,
        contactValue: values.contactValue.trim(),
        imageUrl: values.imageUrl,
        modelFeatures: {
          originalPrice,
          category: values.category,
          currentTime: currentTimeIso,
          timeToExpiryMs: featureInputs.timeToExpiryMs,
          totalShelfLifeMs: featureInputs.totalShelfLifeMs,
        },
      });
      setValues(initialValues);
      setIsFlashPriceDirty(false);
      toast({ title: "Flash deal published", description: "Your discounted meal is now live." });
      onCreated?.();
    } catch (error) {
      toast({ title: "Failed to publish deal", description: "Please try again.", variant: "destructive" });
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="deal-title">Deal title</Label>
        <Input
          id="deal-title"
          value={values.title}
          onChange={(e) => setValues((prev) => ({ ...prev, title: e.target.value }))}
          placeholder="e.g., Pasta Meal Combo"
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="deal-description">Description</Label>
        <Textarea
          id="deal-description"
          value={values.description}
          onChange={(e) => setValues((prev) => ({ ...prev, description: e.target.value }))}
          placeholder="Short details about meal contents and freshness."
          required
        />
      </div>
      <div className="space-y-2">
        <Label>Category</Label>
        <Select
          value={values.category}
          onValueChange={(value) => setValues((prev) => ({ ...prev, category: value as DonationCategory }))}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="Edible">Edible</SelectItem>
            <SelectItem value="Usable">Usable</SelectItem>
            <SelectItem value="Compost">Compost</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="original-price">Original price</Label>
          <Input
            id="original-price"
            type="number"
            min="1"
            step="0.01"
            value={values.originalPrice}
            onChange={(e) => {
              setValues((prev) => ({ ...prev, originalPrice: e.target.value }));
              setIsFlashPriceDirty(false);
            }}
            required
          />
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="flash-price">Flash price</Label>
            <Badge variant="outline" className="flex items-center gap-1">
              <Sparkles className="h-3.5 w-3.5" />
              AI Suggestion
            </Badge>
          </div>
          <Input
            id="flash-price"
            type="number"
            min="1"
            step="0.01"
            value={values.flashPrice}
            onChange={(e) => {
              setIsFlashPriceDirty(true);
              setValues((prev) => ({ ...prev, flashPrice: e.target.value }));
            }}
            required
          />
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={isCalculating ? "calculating" : "ready"}
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              transition={{ duration: 0.2 }}
              className="text-xs text-muted-foreground"
            >
              {isCalculating ? (
                <span className="inline-flex items-center gap-1">
                  <Brain className="h-3.5 w-3.5 animate-pulse" />
                  Calculating smart price...
                </span>
              ) : (
                <span className="inline-flex items-center gap-1">
                  <Brain className="h-3.5 w-3.5" />
                  Suggested: Rs {suggestedPrice.toFixed(2)} (Demand score: {demandScore.toFixed(2)})
                </span>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">Current discount preview: {discountPreview}%</p>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="deal-quantity">Quantity</Label>
          <Input
            id="deal-quantity"
            value={values.quantity}
            onChange={(e) => setValues((prev) => ({ ...prev, quantity: e.target.value }))}
            placeholder="e.g., 20 meal boxes"
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="deal-expiry">Expires in</Label>
          <Select
            value={values.expiresInHours}
            onValueChange={(value) => {
              setValues((prev) => ({ ...prev, expiresInHours: value }));
              setIsFlashPriceDirty(false);
            }}
          >
            <SelectTrigger id="deal-expiry">
              <SelectValue placeholder="Select expiry" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1">1 hour</SelectItem>
              <SelectItem value="2">2 hours</SelectItem>
              <SelectItem value="4">4 hours</SelectItem>
              <SelectItem value="8">8 hours</SelectItem>
              <SelectItem value="12">12 hours</SelectItem>
              <SelectItem value="24">24 hours</SelectItem>
              <SelectItem value="48">48 hours</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Contact method</Label>
          <Select
            value={values.contactMethod}
            onValueChange={(value) =>
              setValues((prev) => ({ ...prev, contactMethod: value as FlashDealContactMethod }))
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="Choose contact method" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="phone">Phone</SelectItem>
              <SelectItem value="whatsapp">WhatsApp</SelectItem>
              <SelectItem value="email">Email</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="contact-value">Contact value</Label>
          <Input
            id="contact-value"
            value={values.contactValue}
            onChange={(e) => setValues((prev) => ({ ...prev, contactValue: e.target.value }))}
            placeholder={
              values.contactMethod === "email"
                ? "vendor@example.com"
                : values.contactMethod === "phone"
                ? "+91XXXXXXXXXX"
                : "WhatsApp number with country code"
            }
            required
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="deal-photo">Deal image (optional)</Label>
        <Input id="deal-photo" type="file" accept="image/*" onChange={handleImageChange} />
      </div>

      <Button type="submit" disabled={loading} className="w-full">
        {loading ? "Publishing..." : "Publish Flash Deal"}
      </Button>
    </form>
  );
}

