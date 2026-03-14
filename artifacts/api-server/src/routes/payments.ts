import { Router, type IRouter } from "express";
import { db, shipmentsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { getOrCreateUserProfile, createNotification } from "../lib/helpers.js";

const router: IRouter = Router();

router.post("/payments/initiate", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const profile = await getOrCreateUserProfile(req.user.id, {});
  const { shipmentId, method } = req.body;
  
  const shipments = await db.select().from(shipmentsTable).where(eq(shipmentsTable.id, shipmentId)).limit(1);
  if (!shipments.length) {
    res.status(404).json({ error: "Shipment not found" });
    return;
  }
  
  const shipment = shipments[0];
  
  // Simulate payment processing
  let status = "pending";
  if (method === "pay_on_delivery") {
    // POD is accepted immediately
    await db.update(shipmentsTable)
      .set({ paymentStatus: "pending", paymentMethod: method, updatedAt: new Date() })
      .where(eq(shipmentsTable.id, shipmentId));
    status = "pending";
  } else {
    // For other methods, simulate success
    await db.update(shipmentsTable)
      .set({ paymentStatus: "paid", paymentMethod: method, status: "confirmed", updatedAt: new Date() })
      .where(eq(shipmentsTable.id, shipmentId));
    status = "paid";
    
    if (shipment.customerId) {
      await createNotification(shipment.customerId, "payment_received", "Payment Received",
        `Payment for shipment ${shipment.trackingNumber} received successfully.`, shipmentId, shipment.trackingNumber);
    }
  }
  
  res.json({
    paymentId: `PAY-${Date.now()}`,
    status,
    amount: Number(shipment.shippingCost),
    currency: "USD",
    redirectUrl: method === "card" ? "/payment/success" : null,
  });
});

router.get("/payments/:shipmentId/status", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const shipmentId = parseInt(req.params.shipmentId);
  
  const shipments = await db.select().from(shipmentsTable).where(eq(shipmentsTable.id, shipmentId)).limit(1);
  if (!shipments.length) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  
  const shipment = shipments[0];
  res.json({
    shipmentId,
    paymentStatus: shipment.paymentStatus,
    amount: Number(shipment.shippingCost),
    method: shipment.paymentMethod,
    paidAt: shipment.paymentStatus === "paid" ? shipment.updatedAt : null,
  });
});

export default router;
