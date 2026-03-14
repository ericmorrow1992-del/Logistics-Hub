import { Router, type IRouter } from "express";
import { db, shipmentsTable, shipmentEventsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";

const router: IRouter = Router();

router.get("/tracking/:trackingNumber", async (req, res) => {
  const { trackingNumber } = req.params;
  
  const shipments = await db.select().from(shipmentsTable)
    .where(eq(shipmentsTable.trackingNumber, trackingNumber))
    .limit(1);
  
  if (!shipments.length) {
    res.status(404).json({ error: "Shipment not found" });
    return;
  }
  
  const shipment = shipments[0];
  const events = await db.select().from(shipmentEventsTable)
    .where(eq(shipmentEventsTable.shipmentId, shipment.id))
    .orderBy(desc(shipmentEventsTable.timestamp));
  
  res.json({
    trackingNumber: shipment.trackingNumber,
    status: shipment.status,
    deliveryType: shipment.deliveryType,
    senderCity: shipment.senderCity,
    senderCountry: shipment.senderCountry,
    receiverCity: shipment.receiverCity,
    receiverCountry: shipment.receiverCountry,
    estimatedDelivery: shipment.estimatedDelivery,
    events,
    createdAt: shipment.createdAt,
  });
});

export default router;
