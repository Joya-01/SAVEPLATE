
"use server";

import { z } from "zod";
import { categorizeDonation, CategorizeDonationInput, CategorizeDonationOutput } from "@/ai/flows/categorize-donations";
import { format } from "date-fns";

const FormSchema = z.object({
  donationTitle: z.string().min(1, 'Donation title is required'),
  foodType: z.string().min(1, 'Food type is required'),
  dateCooked: z.string().optional(),
  quantity: z.string().min(1, 'Quantity is required'),
  storageCondition: z.string().min(1, 'Storage condition is required'),
  pickupTimeStart: z.string().min(1, 'Pickup start date is required'),
  pickupTimeEnd: z.string().min(1, 'Pickup deadline is required'),
  additionalDetails: z.string().optional(),
  photoDataUri: z.string().min(1, 'A photo is required.'),
});

export type FormState = {
  message: string;
  result?: (CategorizeDonationOutput & {
    title: string;
    donation: CategorizeDonationInput & { pickupTime: string };
    donationId?: string;
  });
  errors?: {
    [key: string]: string[];
  };
};

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTransientAiError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { code?: number; status?: string; originalMessage?: string; message?: string };
  const msg = `${err.originalMessage ?? ""} ${err.message ?? ""}`.toLowerCase();
  return err.code === 503 || err.status === "UNAVAILABLE" || msg.includes("503") || msg.includes("unavailable");
}

async function categorizeWithRetry(input: CategorizeDonationInput): Promise<CategorizeDonationOutput> {
  const backoffsMs = [500, 1200];
  let lastError: unknown;

  for (let attempt = 0; attempt <= backoffsMs.length; attempt++) {
    try {
      return await categorizeDonation(input);
    } catch (error) {
      lastError = error;
      if (!isTransientAiError(error) || attempt === backoffsMs.length) break;
      await sleep(backoffsMs[attempt]);
    }
  }
  throw lastError;
}

function fallbackCategorization(input: CategorizeDonationInput): CategorizeDonationOutput {
  const text = `${input.foodType} ${input.storageCondition} ${input.additionalDetails ?? ""}`.toLowerCase();
  if (text.includes("waste") || text.includes("spoiled") || text.includes("rotten") || text.includes("compost")) {
    return { category: "Compost", reason: "Fallback categorization: donation details indicate non-edible/compostable food." };
  }
  if (text.includes("dry") || text.includes("packaged") || text.includes("uncooked")) {
    return { category: "Usable", reason: "Fallback categorization: donation appears usable but edibility could not be verified while AI service was unavailable." };
  }
  return { category: "Edible", reason: "Fallback categorization: marked as edible by default while AI service was temporarily unavailable." };
}

export async function createDonation(
  prevState: FormState,
  formData: FormData
): Promise<FormState> {
  
  const rawFormData = Object.fromEntries(formData.entries());
  
  // The 'photo' field from the file input is not needed, only the data URI.
  delete rawFormData.photo;

  const validatedFields = FormSchema.safeParse(rawFormData);
  
  if (!validatedFields.success) {
    return {
      message: "Validation failed.",
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }
  
  const { pickupTimeStart, pickupTimeEnd, ...restOfData } = validatedFields.data;
  
  const formattedStart = format(new Date(pickupTimeStart), "PPP");
  const formattedEnd = format(new Date(pickupTimeEnd), "PPP");
  const pickupTime = `${formattedStart} to ${formattedEnd}`;

  const donationInput: CategorizeDonationInput = {
    ...restOfData,
    pickupTime,
  };

  try {
    let result: CategorizeDonationOutput;
    try {
      result = await categorizeWithRetry(donationInput);
    } catch (error) {
      if (!isTransientAiError(error)) throw error;
      console.warn("AI categorization unavailable, using fallback categorization.");
      result = fallbackCategorization(donationInput);
    }
    
    return {
      message: "Donation categorized successfully!",
      result: {
        ...result,
        title: donationInput.donationTitle,
        donation: donationInput,
      }
    };
  } catch (error) {
    console.error("AI categorization failed:", error);
    return {
      message: "An error occurred during AI categorization. Please try again.",
    };
  }
}

// Backwards-compatible name used by the client form.
export const createAndCategorizeDonation = createDonation;
