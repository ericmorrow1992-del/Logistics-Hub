import { Router, type IRouter } from "express";
import { db, shipmentsTable, shipmentEventsTable, userProfilesTable, pricingConfigTable, deliveryZonesTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import { getOrCreateUserProfile, generateTrackingNumber, calculateShippingCost, createNotification } from "../lib/helpers.js";

const router: IRouter = Router();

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

router.get("/shipments", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const profile = await getOrCreateUserProfile(req.user.id, {});
  const { status, page = 1, limit = 20 } = req.query;
  
  let query = db.select().from(shipmentsTable)
    .where(eq(shipmentsTable.customerId, profile.id))
    .$dynamic();
  
  const shipments = await db.select().from(shipmentsTable)
    .where(and(
      eq(shipmentsTable.customerId, profile.id),
      status ? eq(shipmentsTable.status, status as string) : undefined
    ))
    .orderBy(desc(shipmentsTable.createdAt))
    .limit(Number(limit))
    .offset((Number(page) - 1) * Number(limit));
  
  const shipmentsWithEvents = await Promise.all(
    shipments.map(s => getShipmentWithEvents(s.id))
  );
  
  res.json({ shipments: shipmentsWithEvents.filter(Boolean), total: shipmentsWithEvents.length, page: Number(page), limit: Number(limit) });
});

router.post("/shipments", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const profile = await getOrCreateUserProfile(req.user.id, {
    firstName: req.user.firstName,
    lastName: req.user.lastName,
    email: req.user.email,
    profileImageUrl: req.user.profileImageUrl,
  });

  const {
    senderName, senderPhone, senderAddress, senderCity, senderState, senderCountry,
    receiverName, receiverPhone, receiverAddress, receiverCity, receiverState, receiverCountry,
    packageDescription, weightKg, dimensionLength, dimensionWidth, dimensionHeight,
    deliveryType, deliveryZoneId, isFragile, hasInsurance, paymentMethod, notes,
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
    isFragile,
    hasInsurance,
    basePricePerKg: config ? Number(config.basePricePerKg) : 5,
    standardMultiplier: config ? Number(config.standardMultiplier) : 1.0,
    expressMultiplier: config ? Number(config.expressMultiplier) : 2.0,
    sameDayMultiplier: config ? Number(config.sameDayMultiplier) : 3.5,
    fragileFee: config ? Number(config.fragileFee) : 5,
    insuranceFee: config ? Number(config.insuranceFee) : 10,
  });

  const estimatedDelivery = new Date();
  estimatedDelivery.setDate(estimatedDelivery.getDate() + pricing.estimatedDays);

  const trackingNumber = generateTrackingNumber();

  const [shipment] = await db.insert(shipmentsTable).values({
    trackingNumber,
    status: "pending",
    deliveryType: deliveryType || "standard",
    senderName, senderPhone, senderAddress, senderCity, senderState, senderCountry: senderCountry || "US",
    receiverName, receiverPhone, receiverAddress, receiverCity, receiverState, receiverCountry: receiverCountry || "US",
    packageDescription,
    weightKg: String(weightKg),
    dimensionLength: dimensionLength ? String(dimensionLength) : null,
    dimensionWidth: dimensionWidth ? String(dimensionWidth) : null,
    dimensionHeight: dimensionHeight ? String(dimensionHeight) : null,
    isFragile: isFragile || false,
    hasInsurance: hasInsurance || false,
    shippingCost: String(pricing.totalPrice),
    paymentStatus: paymentMethod === "pay_on_delivery" ? "pending" : "pending",
    paymentMethod,
    estimatedDelivery,
    deliveryZoneId: deliveryZoneId || null,
    customerId: profile.id,
    notes,
  }).returning();

  await db.insert(shipmentEventsTable).values({
    shipmentId: shipment.id,
    status: "pending",
    description: "Shipment created and awaiting confirmation",
    timestamp: new Date(),
  });

  await createNotification(profile.id, "shipment_created", "Shipment Created", 
    `Your shipment ${trackingNumber} has been created successfully.`, shipment.id, trackingNumber);

  const result = await getShipmentWithEvents(shipment.id);
  res.status(201).json(result);
});

router.get("/shipments/:id", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const profile = await getOrCreateUserProfile(req.user.id, {});
  const id = parseInt(req.params.id);
  const shipment = await getShipmentWithEvents(id);
  
  if (!shipment) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  
  if (profile.role !== "admin" && profile.role !== "staff" && shipment.customerId !== profile.id && shipment.agentId !== profile.id) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  
  res.json(shipment);
});

router.put("/shipments/:id", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const profile = await getOrCreateUserProfile(req.user.id, {});
  const id = parseInt(req.params.id);
  const { status, notes } = req.body;
  
  if (profile.role !== "admin" && profile.role !== "staff" && profile.role !== "agent") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  
  const [updated] = await db.update(shipmentsTable)
    .set({ status, notes, updatedAt: new Date() })
    .where(eq(shipmentsTable.id, id))
    .returning();
  
  if (status) {
    await db.insert(shipmentEventsTable).values({
      shipmentId: id,
      status,
      description: `Shipment status updated to ${status.replace(/_/g, " ")}`,
      timestamp: new Date(),
    });
  }

  const result = await getShipmentWithEvents(id);
  res.json(result);
});

router.post("/shipments/:id/cancel", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const profile = await getOrCreateUserProfile(req.user.id, {});
  const id = parseInt(req.params.id);
  
  const shipments = await db.select().from(shipmentsTable).where(eq(shipmentsTable.id, id)).limit(1);
  if (!shipments.length) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  
  const shipment = shipments[0];
  if (profile.role !== "admin" && shipment.customerId !== profile.id) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  
  if (!["pending", "confirmed"].includes(shipment.status)) {
    res.status(400).json({ error: "Cannot cancel shipment in current status" });
    return;
  }
  
  await db.update(shipmentsTable)
    .set({ status: "cancelled", updatedAt: new Date() })
    .where(eq(shipmentsTable.id, id));
  
  await db.insert(shipmentEventsTable).values({
    shipmentId: id,
    status: "cancelled",
    description: "Shipment cancelled by customer",
    timestamp: new Date(),
  });

  if (shipment.customerId) {
    await createNotification(shipment.customerId, "shipment_cancelled", "Shipment Cancelled", 
      `Your shipment ${shipment.trackingNumber} has been cancelled.`, id, shipment.trackingNumber);
  }

  const result = await getShipmentWithEvents(id);
  res.json(result);
});

router.post("/shipments/:id/images", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const profile = await getOrCreateUserProfile(req.user.id, {});
  const id = parseInt(req.params.id);
  const { imageUrls } = req.body;
  
  const shipments = await db.select().from(shipmentsTable).where(eq(shipmentsTable.id, id)).limit(1);
  if (!shipments.length) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  
  if (profile.role !== "admin" && shipments[0].customerId !== profile.id) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  
  await db.update(shipmentsTable)
    .set({ imageUrls, updatedAt: new Date() })
    .where(eq(shipmentsTable.id, id));
  
  const result = await getShipmentWithEvents(id);
  res.json(result);
});

export default router;
