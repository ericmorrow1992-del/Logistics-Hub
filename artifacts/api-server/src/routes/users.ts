import { Router, type IRouter } from "express";
import { db, userProfilesTable, savedAddressesTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { getOrCreateUserProfile } from "../lib/helpers.js";

const router: IRouter = Router();

router.get("/users/profile", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const user = req.user;
  const profile = await getOrCreateUserProfile(user.id, {
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    profileImageUrl: user.profileImageUrl,
  });
  res.json(profile);
});

router.put("/users/profile", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const profile = await getOrCreateUserProfile(req.user.id, {});
  const { firstName, lastName, email, phone } = req.body;
  const [updated] = await db.update(userProfilesTable)
    .set({ firstName, lastName, email, phone, updatedAt: new Date() })
    .where(eq(userProfilesTable.id, profile.id))
    .returning();
  res.json(updated);
});

router.get("/users/addresses", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const profile = await getOrCreateUserProfile(req.user.id, {});
  const addresses = await db.select().from(savedAddressesTable)
    .where(eq(savedAddressesTable.userId, profile.id));
  res.json(addresses);
});

router.post("/users/addresses", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const profile = await getOrCreateUserProfile(req.user.id, {});
  const { label, name, phone, address, city, state, country, postalCode, isDefault } = req.body;
  
  if (isDefault) {
    await db.update(savedAddressesTable)
      .set({ isDefault: false })
      .where(eq(savedAddressesTable.userId, profile.id));
  }

  const [addr] = await db.insert(savedAddressesTable).values({
    userId: profile.id,
    label, name, phone, address, city, state, country: country || "US", postalCode, isDefault: isDefault || false,
  }).returning();
  res.status(201).json(addr);
});

router.delete("/users/addresses/:id", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const profile = await getOrCreateUserProfile(req.user.id, {});
  const id = parseInt(req.params.id);
  await db.delete(savedAddressesTable)
    .where(and(eq(savedAddressesTable.id, id), eq(savedAddressesTable.userId, profile.id)));
  res.json({ success: true });
});

export default router;
