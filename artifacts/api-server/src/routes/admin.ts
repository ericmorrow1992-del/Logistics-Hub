import { Router, type IRouter } from "express";
import { db, shipmentsTable, shipmentEventsTable, userProfilesTable, pricingConfigTable, deliveryZonesTable, notificationsTable } from "@workspace/db";
import { eq, desc, sql, and, ilike, or } from "drizzle-orm";
import { getOrCreateUserProfile, generateTrackingNumber, calculateShippingCost, createNotification } from "../lib/helpers.js";

const router: IRouter = Router();

async function requireAdmin(req: any, res: any): Promise<boolean> {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return false;
  }
  const profile = await getOrCreateUserProfile(req.user.id, {});
  if (profile.role !== "admin" && profile.role !== "staff") {
    res.status(403).json({ error: "Forbidden" });
    return false;
  }
  return true;
}

async function getShipmentWithEvents(id: number) {
  const shipment = await db.select().from(shipmentsTable).where(eq(shipmentsTable.id, id)).limit(1);
  if (!shipment.length) return null;
  const events = await db.select().from(shipmentEventsTable)
    .where(eq(shipmentEventsTable.shipmentId, id))
    .orderBy(desc(shipmentEventsTable.timestamp));
  
  let agentName: string | undefined;
  if (shipment[0].agentId) {
    const agent = await db.select().from(userProfilesTable).where(eq(userProfilesTable.id, shipment[0].agentId)).limit(1);
    if (agent.length) {
      agentName = [agent[0].firstName, agent[0].lastName].filter(Boolean).join(" ") || agent[0].username || "Agent";
    }
  }
  
  return { ...shipment[0], events, agentName };
}

// Dashboard
router.get("/admin/dashboard", async (req, res) => {
  if (!await requireAdmin(req, res)) return;
  
  const [totalResult] = await db.select({ count: sql<number>`count(*)` }).from(shipmentsTable);
  const [activeResult] = await db.select({ count: sql<number>`count(*)` }).from(shipmentsTable)
    .where(sql`status NOT IN ('delivered', 'cancelled', 'failed')`);
  const [deliveredResult] = await db.select({ count: sql<number>`count(*)` }).from(shipmentsTable)
    .where(eq(shipmentsTable.status, "delivered"));
  const [failedResult] = await db.select({ count: sql<number>`count(*)` }).from(shipmentsTable)
    .where(eq(shipmentsTable.status, "failed"));
  const [pendingResult] = await db.select({ count: sql<number>`count(*)` }).from(shipmentsTable)
    .where(eq(shipmentsTable.status, "pending"));
  const [revenueResult] = await db.select({ total: sql<number>`COALESCE(SUM(shipping_cost::numeric), 0)` }).from(shipmentsTable)
    .where(eq(shipmentsTable.paymentStatus, "paid"));
  const [monthRevenueResult] = await db.select({ total: sql<number>`COALESCE(SUM(shipping_cost::numeric), 0)` }).from(shipmentsTable)
    .where(and(
      eq(shipmentsTable.paymentStatus, "paid"),
      sql`created_at >= date_trunc('month', current_date)`
    ));
  
  const revenueByMonth = await db.select({
    month: sql<string>`to_char(date_trunc('month', created_at), 'Mon YYYY')`,
    revenue: sql<number>`COALESCE(SUM(shipping_cost::numeric), 0)`,
  }).from(shipmentsTable)
    .where(sql`created_at >= current_date - interval '6 months'`)
    .groupBy(sql`date_trunc('month', created_at)`)
    .orderBy(sql`date_trunc('month', created_at)`);

  const shipmentsByStatus = await db.select({
    status: shipmentsTable.status,
    count: sql<number>`count(*)`,
  }).from(shipmentsTable).groupBy(shipmentsTable.status);

  const shipmentsByDeliveryType = await db.select({
    deliveryType: shipmentsTable.deliveryType,
    count: sql<number>`count(*)`,
  }).from(shipmentsTable).groupBy(shipmentsTable.deliveryType);

  const recentShipments = await db.select().from(shipmentsTable)
    .orderBy(desc(shipmentsTable.createdAt)).limit(10);

  res.json({
    totalShipments: Number(totalResult.count),
    activeShipments: Number(activeResult.count),
    deliveredShipments: Number(deliveredResult.count),
    failedShipments: Number(failedResult.count),
    pendingShipments: Number(pendingResult.count),
    totalRevenue: Number(revenueResult.total),
    monthlyRevenue: Number(monthRevenueResult.total),
    revenueByMonth,
    shipmentsByStatus,
    shipmentsByDeliveryType,
    recentShipments,
  });
});

// All Shipments
router.get("/admin/shipments", async (req, res) => {
  if (!await requireAdmin(req, res)) return;
  
  const { status, agentId, page = 1, limit = 20, search } = req.query;
  
  const conditions = [];
  if (status) conditions.push(eq(shipmentsTable.status, status as string));
  if (agentId) conditions.push(eq(shipmentsTable.agentId, Number(agentId)));
  if (search) {
    conditions.push(or(
      ilike(shipmentsTable.trackingNumber, `%${search}%`),
      ilike(shipmentsTable.senderName, `%${search}%`),
      ilike(shipmentsTable.receiverName, `%${search}%`)
    ));
  }

  const shipments = await db.select().from(shipmentsTable)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(shipmentsTable.createdAt))
    .limit(Number(limit))
    .offset((Number(page) - 1) * Number(limit));
  
  const [countResult] = await db.select({ count: sql<number>`count(*)` }).from(shipmentsTable)
    .where(conditions.length ? and(...conditions) : undefined);

  const shipmentsWithEvents = await Promise.all(shipments.map(s => getShipmentWithEvents(s.id)));
  
  res.json({ shipments: shipmentsWithEvents.filter(Boolean), total: Number(countResult.count), page: Number(page), limit: Number(limit) });
});

// Create Shipment
router.post("/admin/shipments", async (req, res) => {
  if (!await requireAdmin(req, res)) return;
  
  const {
    senderName, senderPhone, senderAddress, senderCity, senderState, senderCountry,
    receiverName, receiverPhone, receiverAddress, receiverCity, receiverState, receiverCountry,
    packageDescription, weightKg, dimensionLength, dimensionWidth, dimensionHeight,
    deliveryType, deliveryZoneId, isFragile, hasInsurance, paymentMethod, customerId, agentId, notes,
  } = req.body;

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
    isFragile, hasInsurance,
    basePricePerKg: config ? Number(config.basePricePerKg) : 5,
    standardMultiplier: config ? Number(config.standardMultiplier) : 1.0,
    expressMultiplier: config ? Number(config.expressMultiplier) : 2.0,
    sameDayMultiplier: config ? Number(config.sameDayMultiplier) : 3.5,
    fragileFee: config ? Number(config.fragileFee) : 5,
    insuranceFee: config ? Number(config.insuranceFee) : 10,
  });

  const estimatedDelivery = new Date();
  estimatedDelivery.setDate(estimatedDelivery.getDate() + pricing.estimatedDays);

  const [shipment] = await db.insert(shipmentsTable).values({
    trackingNumber: generateTrackingNumber(),
    status: "confirmed",
    deliveryType: deliveryType || "standard",
    senderName, senderPhone, senderAddress, senderCity, senderState, senderCountry: senderCountry || "US",
    receiverName, receiverPhone, receiverAddress, receiverCity, receiverState, receiverCountry: receiverCountry || "US",
    packageDescription,
    weightKg: String(weightKg),
    dimensionLength: dimensionLength ? String(dimensionLength) : null,
    dimensionWidth: dimensionWidth ? String(dimensionWidth) : null,
    dimensionHeight: dimensionHeight ? String(dimensionHeight) : null,
    isFragile: isFragile || false, hasInsurance: hasInsurance || false,
    shippingCost: String(pricing.totalPrice),
    paymentStatus: "pending",
    paymentMethod,
    estimatedDelivery,
    deliveryZoneId: deliveryZoneId || null,
    customerId: customerId || null,
    agentId: agentId || null,
    notes,
  }).returning();

  await db.insert(shipmentEventsTable).values({
    shipmentId: shipment.id,
    status: "confirmed",
    description: "Shipment created by admin and confirmed",
    timestamp: new Date(),
  });

  const result = await getShipmentWithEvents(shipment.id);
  res.status(201).json(result);
});

// Update Shipment
router.put("/admin/shipments/:id", async (req, res) => {
  if (!await requireAdmin(req, res)) return;
  
  const id = parseInt(req.params.id);
  const { status, agentId, deliveryZoneId, estimatedDelivery, notes, paymentStatus } = req.body;
  
  const updateData: any = { updatedAt: new Date() };
  if (status !== undefined) updateData.status = status;
  if (agentId !== undefined) updateData.agentId = agentId;
  if (deliveryZoneId !== undefined) updateData.deliveryZoneId = deliveryZoneId;
  if (estimatedDelivery !== undefined) updateData.estimatedDelivery = new Date(estimatedDelivery);
  if (notes !== undefined) updateData.notes = notes;
  if (paymentStatus !== undefined) updateData.paymentStatus = paymentStatus;
  
  const [updated] = await db.update(shipmentsTable).set(updateData).where(eq(shipmentsTable.id, id)).returning();
  
  if (status) {
    const descriptions: Record<string, string> = {
      confirmed: "Shipment confirmed",
      picked_up: "Package picked up from sender",
      in_transit: "Package in transit",
      at_facility: "Package arrived at facility",
      out_for_delivery: "Package out for delivery",
      delivered: "Package delivered successfully",
      failed: "Delivery failed",
      cancelled: "Shipment cancelled",
    };
    await db.insert(shipmentEventsTable).values({
      shipmentId: id,
      status,
      description: descriptions[status] || `Status updated to ${status}`,
      timestamp: new Date(),
    });

    if (updated.customerId) {
      await createNotification(updated.customerId, "status_update", "Shipment Update", 
        `Your shipment ${updated.trackingNumber} status: ${status.replace(/_/g, " ")}`, id, updated.trackingNumber);
    }
  }

  const result = await getShipmentWithEvents(id);
  res.json(result);
});

// Delete Shipment
router.delete("/admin/shipments/:id", async (req, res) => {
  if (!await requireAdmin(req, res)) return;
  
  const id = parseInt(req.params.id);
  await db.delete(shipmentEventsTable).where(eq(shipmentEventsTable.shipmentId, id));
  await db.delete(shipmentsTable).where(eq(shipmentsTable.id, id));
  res.json({ success: true, message: "Shipment deleted" });
});

// Assign Agent
router.post("/admin/shipments/:id/assign", async (req, res) => {
  if (!await requireAdmin(req, res)) return;
  
  const id = parseInt(req.params.id);
  const { agentId } = req.body;
  
  const [updated] = await db.update(shipmentsTable)
    .set({ agentId, updatedAt: new Date() })
    .where(eq(shipmentsTable.id, id))
    .returning();

  await db.insert(shipmentEventsTable).values({
    shipmentId: id,
    status: updated.status,
    description: "Delivery agent assigned",
    timestamp: new Date(),
  });

  const result = await getShipmentWithEvents(id);
  res.json(result);
});

// Users
router.get("/admin/users", async (req, res) => {
  if (!await requireAdmin(req, res)) return;
  
  const { role, page = 1, limit = 20 } = req.query;
  
  const users = await db.select().from(userProfilesTable)
    .where(role ? eq(userProfilesTable.role, role as string) : undefined)
    .orderBy(desc(userProfilesTable.createdAt))
    .limit(Number(limit))
    .offset((Number(page) - 1) * Number(limit));
  
  const [countResult] = await db.select({ count: sql<number>`count(*)` }).from(userProfilesTable)
    .where(role ? eq(userProfilesTable.role, role as string) : undefined);
  
  res.json({ users, total: Number(countResult.count) });
});

router.put("/admin/users/:id/role", async (req, res) => {
  if (!await requireAdmin(req, res)) return;
  
  const id = parseInt(req.params.id);
  const { role } = req.body;
  
  const [updated] = await db.update(userProfilesTable)
    .set({ role, updatedAt: new Date() })
    .where(eq(userProfilesTable.id, id))
    .returning();
  
  res.json(updated);
});

// Pricing
router.get("/admin/pricing", async (req, res) => {
  if (!await requireAdmin(req, res)) return;
  const configs = await db.select().from(pricingConfigTable).limit(1);
  if (!configs.length) {
    const [created] = await db.insert(pricingConfigTable).values({}).returning();
    res.json(created);
  } else {
    res.json(configs[0]);
  }
});

router.put("/admin/pricing", async (req, res) => {
  if (!await requireAdmin(req, res)) return;
  
  const { basePricePerKg, standardMultiplier, expressMultiplier, sameDayMultiplier, fragilePrice, insuranceFee } = req.body;
  
  const configs = await db.select().from(pricingConfigTable).limit(1);
  const updateData: any = { updatedAt: new Date() };
  if (basePricePerKg !== undefined) updateData.basePricePerKg = String(basePricePerKg);
  if (standardMultiplier !== undefined) updateData.standardMultiplier = String(standardMultiplier);
  if (expressMultiplier !== undefined) updateData.expressMultiplier = String(expressMultiplier);
  if (sameDayMultiplier !== undefined) updateData.sameDayMultiplier = String(sameDayMultiplier);
  if (fragilePrice !== undefined) updateData.fragileFee = String(fragilePrice);
  if (insuranceFee !== undefined) updateData.insuranceFee = String(insuranceFee);

  if (configs.length) {
    const [updated] = await db.update(pricingConfigTable).set(updateData).where(eq(pricingConfigTable.id, configs[0].id)).returning();
    res.json(updated);
  } else {
    const [created] = await db.insert(pricingConfigTable).values(updateData).returning();
    res.json(created);
  }
});

// Zones
router.get("/admin/zones", async (_req, res) => {
  const zones = await db.select().from(deliveryZonesTable).orderBy(deliveryZonesTable.name);
  res.json(zones);
});

router.post("/admin/zones", async (req, res) => {
  if (!await requireAdmin(req, res)) return;
  const { name, description, priceMultiplier, basePrice, isActive, coverageAreas } = req.body;
  const [zone] = await db.insert(deliveryZonesTable).values({
    name, description,
    priceMultiplier: String(priceMultiplier || 1.0),
    basePrice: String(basePrice || 0),
    isActive: isActive !== false,
    coverageAreas: coverageAreas || [],
  }).returning();
  res.status(201).json(zone);
});

router.put("/admin/zones/:id", async (req, res) => {
  if (!await requireAdmin(req, res)) return;
  const id = parseInt(req.params.id);
  const { name, description, priceMultiplier, basePrice, isActive, coverageAreas } = req.body;
  const updateData: any = { updatedAt: new Date() };
  if (name !== undefined) updateData.name = name;
  if (description !== undefined) updateData.description = description;
  if (priceMultiplier !== undefined) updateData.priceMultiplier = String(priceMultiplier);
  if (basePrice !== undefined) updateData.basePrice = String(basePrice);
  if (isActive !== undefined) updateData.isActive = isActive;
  if (coverageAreas !== undefined) updateData.coverageAreas = coverageAreas;
  const [zone] = await db.update(deliveryZonesTable).set(updateData).where(eq(deliveryZonesTable.id, id)).returning();
  res.json(zone);
});

router.delete("/admin/zones/:id", async (req, res) => {
  if (!await requireAdmin(req, res)) return;
  const id = parseInt(req.params.id);
  await db.delete(deliveryZonesTable).where(eq(deliveryZonesTable.id, id));
  res.json({ success: true });
});

// Analytics
router.get("/admin/analytics/reports", async (req, res) => {
  if (!await requireAdmin(req, res)) return;
  
  const { period = "month" } = req.query;
  
  let interval = "1 month";
  if (period === "week") interval = "7 days";
  if (period === "today") interval = "1 day";
  if (period === "year") interval = "1 year";

  const [total] = await db.select({ count: sql<number>`count(*)` }).from(shipmentsTable)
    .where(sql`created_at >= current_date - interval '${sql.raw(interval)}'`);
  const [delivered] = await db.select({ count: sql<number>`count(*)` }).from(shipmentsTable)
    .where(and(eq(shipmentsTable.status, "delivered"), sql`created_at >= current_date - interval '${sql.raw(interval)}'`));
  const [failed] = await db.select({ count: sql<number>`count(*)` }).from(shipmentsTable)
    .where(and(eq(shipmentsTable.status, "failed"), sql`created_at >= current_date - interval '${sql.raw(interval)}'`));
  const [revenue] = await db.select({ total: sql<number>`COALESCE(SUM(shipping_cost::numeric), 0)` }).from(shipmentsTable)
    .where(and(eq(shipmentsTable.paymentStatus, "paid"), sql`created_at >= current_date - interval '${sql.raw(interval)}'`));

  const popularRoutes = await db.select({
    from: shipmentsTable.senderCity,
    to: shipmentsTable.receiverCity,
    count: sql<number>`count(*)`,
  }).from(shipmentsTable)
    .where(sql`created_at >= current_date - interval '${sql.raw(interval)}'`)
    .groupBy(shipmentsTable.senderCity, shipmentsTable.receiverCity)
    .orderBy(desc(sql`count(*)`))
    .limit(5);

  const dailyData = await db.select({
    date: sql<string>`to_char(date_trunc('day', created_at), 'YYYY-MM-DD')`,
    shipments: sql<number>`count(*)`,
    revenue: sql<number>`COALESCE(SUM(shipping_cost::numeric), 0)`,
  }).from(shipmentsTable)
    .where(sql`created_at >= current_date - interval '${sql.raw(interval)}'`)
    .groupBy(sql`date_trunc('day', created_at)`)
    .orderBy(sql`date_trunc('day', created_at)`);

  const deliveryRate = Number(total.count) > 0 ? (Number(delivered.count) / Number(total.count)) * 100 : 0;

  res.json({
    period,
    totalShipments: Number(total.count),
    deliveredCount: Number(delivered.count),
    failedCount: Number(failed.count),
    revenue: Number(revenue.total),
    deliveryRate: Math.round(deliveryRate * 10) / 10,
    popularRoutes,
    dailyData,
  });
});

export default router;
