import { Router, type IRouter } from "express";
import { db, shipmentsTable, shipmentEventsTable, userProfilesTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import { getOrCreateUserProfile, createNotification } from "../lib/helpers.js";

const router: IRouter = Router();

async function getShipmentWithEvents(id: number) {
  const shipment = await db.select().from(shipmentsTable).where(eq(shipmentsTable.id, id)).limit(1);
  if (!shipment.length) return null;
  const events = await db.select().from(shipmentEventsTable)
    .where(eq(shipmentEventsTable.shipmentId, id))
    .orderBy(desc(shipmentEventsTable.timestamp));
  return { ...shipment[0], events };
}

router.get("/agents/deliveries", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const profile = await getOrCreateUserProfile(req.user.id, {});
  if (profile.role !== "agent" && profile.role !== "admin") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const { status } = req.query;
  const shipments = await db.select().from(shipmentsTable)
    .where(and(
      eq(shipmentsTable.agentId, profile.id),
      status ? eq(shipmentsTable.status, status as string) : undefined
    ))
    .orderBy(desc(shipmentsTable.createdAt));
  
  const shipmentsWithEvents = await Promise.all(shipments.map(s => getShipmentWithEvents(s.id)));
  res.json({ shipments: shipmentsWithEvents.filter(Boolean), total: shipmentsWithEvents.length });
});

router.put("/agents/deliveries/:id/status", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const profile = await getOrCreateUserProfile(req.user.id, {});
  if (profile.role !== "agent" && profile.role !== "admin") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  
  const id = parseInt(req.params.id);
  const { status, location, notes } = req.body;
  
  const shipments = await db.select().from(shipmentsTable).where(eq(shipmentsTable.id, id)).limit(1);
  if (!shipments.length) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  
  if (profile.role === "agent" && shipments[0].agentId !== profile.id) {
    res.status(403).json({ error: "Forbidden - not your delivery" });
    return;
  }

  const [updated] = await db.update(shipmentsTable)
    .set({ status, notes, updatedAt: new Date() })
    .where(eq(shipmentsTable.id, id))
    .returning();

  const descriptions: Record<string, string> = {
    picked_up: location ? `Package picked up from sender at ${location}` : "Package picked up from sender",
    in_transit: location ? `Package in transit, currently at ${location}` : "Package in transit",
    at_facility: location ? `Package arrived at ${location} facility` : "Package arrived at facility",
    out_for_delivery: "Package out for delivery",
    delivered: "Package delivered successfully",
    failed: "Delivery attempt failed",
  };

  await db.insert(shipmentEventsTable).values({
    shipmentId: id,
    status,
    description: descriptions[status] || `Status updated to ${status}`,
    location,
    timestamp: new Date(),
  });

  if (updated.customerId) {
    await createNotification(updated.customerId, "status_update", "Delivery Update",
      `Your shipment ${updated.trackingNumber} has been ${status.replace(/_/g, " ")}`, id, updated.trackingNumber);
  }

  const result = await getShipmentWithEvents(id);
  res.json(result);
});

router.post("/agents/deliveries/:id/proof", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const profile = await getOrCreateUserProfile(req.user.id, {});
  if (profile.role !== "agent" && profile.role !== "admin") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const id = parseInt(req.params.id);
  const { proofImageUrl, signatureData, notes } = req.body;
  
  const [updated] = await db.update(shipmentsTable)
    .set({ proofImageUrl, status: "delivered", notes, updatedAt: new Date() })
    .where(eq(shipmentsTable.id, id))
    .returning();

  await db.insert(shipmentEventsTable).values({
    shipmentId: id,
    status: "delivered",
    description: "Package delivered. Proof of delivery uploaded.",
    timestamp: new Date(),
  });

  if (updated.customerId) {
    await createNotification(updated.customerId, "delivered", "Package Delivered!",
      `Your shipment ${updated.trackingNumber} has been delivered successfully.`, id, updated.trackingNumber);
  }

  const result = await getShipmentWithEvents(id);
  res.json(result);
});

export default router;
