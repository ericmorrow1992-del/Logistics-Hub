import { Router, type IRouter } from "express";
import { db, pricingConfigTable, deliveryZonesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { calculateShippingCost } from "../lib/helpers.js";

const router: IRouter = Router();

router.post("/pricing/calculate", async (req, res) => {
  const { weightKg, deliveryType, deliveryZoneId, isFragile, hasInsurance } = req.body;
  
  const configs = await db.select().from(pricingConfigTable).limit(1);
  const config = configs[0];
  
  let zone = null;
  if (deliveryZoneId) {
    const zones = await db.select().from(deliveryZonesTable).where(eq(deliveryZonesTable.id, deliveryZoneId)).limit(1);
    zone = zones[0];
  }

  const pricing = calculateShippingCost({
    weightKg: Number(weightKg),
    deliveryType: deliveryType || "standard",
    zoneMultiplier: zone ? Number(zone.priceMultiplier) : 1.0,
    zoneBasePrice: zone ? Number(zone.basePrice) : 0,
    isFragile,
    hasInsurance,
    basePricePerKg: config ? Number(config.basePricePerKg) : 5,
    standardMultiplier: config ? Number(config.standardMultiplier) : 1.0,
    expressMultiplier: config ? Number(config.expressMultiplier) : 2.0,
    sameDayMultiplier: config ? Number(config.sameDayMultiplier) : 3.5,
    fragileFee: config ? Number(config.fragileFee) : 5,
    insuranceFee: config ? Number(config.insuranceFee) : 10,
  });
  
  res.json({ ...pricing, currency: config?.currency || "USD" });
});

router.get("/pricing/zones", async (_req, res) => {
  const zones = await db.select().from(deliveryZonesTable)
    .where(eq(deliveryZonesTable.isActive, true));
  res.json(zones);
});

export default router;
