import { db, userProfilesTable, notificationsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

export function generateTrackingNumber(): string {
  const prefix = "CPR";
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `${prefix}${timestamp}${random}`;
}

export async function getOrCreateUserProfile(replitId: string, userData: {
  firstName?: string;
  lastName?: string;
  email?: string;
  profileImageUrl?: string;
}) {
  const existing = await db.select().from(userProfilesTable).where(eq(userProfilesTable.replitId, replitId)).limit(1);
  if (existing.length > 0) {
    return existing[0];
  }
  const [profile] = await db.insert(userProfilesTable).values({
    replitId,
    firstName: userData.firstName,
    lastName: userData.lastName,
    email: userData.email,
    profileImageUrl: userData.profileImageUrl,
    role: "customer",
  }).returning();
  return profile;
}

export async function createNotification(userId: number, type: string, title: string, message: string, shipmentId?: number, trackingNumber?: string) {
  await db.insert(notificationsTable).values({
    userId,
    type,
    title,
    message,
    shipmentId,
    trackingNumber,
    isRead: false,
  });
}

export function calculateShippingCost(params: {
  weightKg: number;
  deliveryType: string;
  zoneMultiplier?: number;
  zoneBasePrice?: number;
  isFragile?: boolean;
  hasInsurance?: boolean;
  basePricePerKg?: number;
  standardMultiplier?: number;
  expressMultiplier?: number;
  sameDayMultiplier?: number;
  fragileFee?: number;
  insuranceFee?: number;
}): {
  basePrice: number;
  weightPrice: number;
  zonePrice: number;
  speedMultiplier: number;
  fragilePrice: number;
  insurancePrice: number;
  totalPrice: number;
  estimatedDays: number;
} {
  const basePricePerKg = params.basePricePerKg ?? 5;
  const standardMultiplier = params.standardMultiplier ?? 1.0;
  const expressMultiplier = params.expressMultiplier ?? 2.0;
  const sameDayMultiplier = params.sameDayMultiplier ?? 3.5;
  const fragileFee = params.fragileFee ?? 5;
  const insuranceFee = params.insuranceFee ?? 10;
  const zoneBasePrice = params.zoneBasePrice ?? 0;
  const zoneMultiplier = params.zoneMultiplier ?? 1.0;

  const weightPrice = params.weightKg * basePricePerKg;

  let speedMultiplier = standardMultiplier;
  let estimatedDays = 5;
  if (params.deliveryType === "express") {
    speedMultiplier = expressMultiplier;
    estimatedDays = 2;
  } else if (params.deliveryType === "same_day") {
    speedMultiplier = sameDayMultiplier;
    estimatedDays = 1;
  }

  const basePrice = (weightPrice + zoneBasePrice) * zoneMultiplier * speedMultiplier;
  const fragilePrice = params.isFragile ? fragileFee : 0;
  const insurancePrice = params.hasInsurance ? insuranceFee : 0;
  const totalPrice = basePrice + fragilePrice + insurancePrice;

  return {
    basePrice: Number(weightPrice.toFixed(2)),
    weightPrice: Number(weightPrice.toFixed(2)),
    zonePrice: Number((zoneBasePrice * zoneMultiplier).toFixed(2)),
    speedMultiplier,
    fragilePrice,
    insurancePrice,
    totalPrice: Number(totalPrice.toFixed(2)),
    estimatedDays,
  };
}
