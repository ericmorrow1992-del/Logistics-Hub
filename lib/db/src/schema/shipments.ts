import { pgTable, serial, text, varchar, integer, boolean, numeric, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./auth";

export const deliveryZonesTable = pgTable("delivery_zones", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  priceMultiplier: numeric("price_multiplier", { precision: 10, scale: 2 }).notNull().default("1.0"),
  basePrice: numeric("base_price", { precision: 10, scale: 2 }).notNull().default("0"),
  isActive: boolean("is_active").notNull().default(true),
  coverageAreas: jsonb("coverage_areas").$type<string[]>().default([]),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const pricingConfigTable = pgTable("pricing_config", {
  id: serial("id").primaryKey(),
  basePricePerKg: numeric("base_price_per_kg", { precision: 10, scale: 2 }).notNull().default("5.00"),
  standardMultiplier: numeric("standard_multiplier", { precision: 10, scale: 2 }).notNull().default("1.0"),
  expressMultiplier: numeric("express_multiplier", { precision: 10, scale: 2 }).notNull().default("2.0"),
  sameDayMultiplier: numeric("same_day_multiplier", { precision: 10, scale: 2 }).notNull().default("3.5"),
  fragileFee: numeric("fragile_fee", { precision: 10, scale: 2 }).notNull().default("5.00"),
  insuranceFee: numeric("insurance_fee", { precision: 10, scale: 2 }).notNull().default("10.00"),
  currency: text("currency").notNull().default("USD"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const userProfilesTable = pgTable("user_profiles", {
  id: serial("id").primaryKey(),
  replitId: varchar("replit_id").notNull().unique().references(() => usersTable.id),
  username: text("username"),
  firstName: text("first_name"),
  lastName: text("last_name"),
  email: text("email"),
  phone: text("phone"),
  role: text("role").notNull().default("customer"),
  profileImageUrl: text("profile_image_url"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const shipmentsTable = pgTable("shipments", {
  id: serial("id").primaryKey(),
  trackingNumber: text("tracking_number").notNull().unique(),
  status: text("status").notNull().default("pending"),
  deliveryType: text("delivery_type").notNull().default("standard"),
  senderName: text("sender_name").notNull(),
  senderPhone: text("sender_phone"),
  senderAddress: text("sender_address").notNull(),
  senderCity: text("sender_city").notNull(),
  senderState: text("sender_state"),
  senderCountry: text("sender_country").notNull().default("US"),
  receiverName: text("receiver_name").notNull(),
  receiverPhone: text("receiver_phone"),
  receiverAddress: text("receiver_address").notNull(),
  receiverCity: text("receiver_city").notNull(),
  receiverState: text("receiver_state"),
  receiverCountry: text("receiver_country").notNull().default("US"),
  packageDescription: text("package_description").notNull(),
  weightKg: numeric("weight_kg", { precision: 10, scale: 2 }).notNull(),
  dimensionLength: numeric("dimension_length", { precision: 10, scale: 2 }),
  dimensionWidth: numeric("dimension_width", { precision: 10, scale: 2 }),
  dimensionHeight: numeric("dimension_height", { precision: 10, scale: 2 }),
  isFragile: boolean("is_fragile").default(false),
  hasInsurance: boolean("has_insurance").default(false),
  shippingCost: numeric("shipping_cost", { precision: 10, scale: 2 }).default("0"),
  paymentStatus: text("payment_status").notNull().default("pending"),
  paymentMethod: text("payment_method"),
  estimatedDelivery: timestamp("estimated_delivery"),
  imageUrls: jsonb("image_urls").$type<string[]>().default([]),
  proofImageUrl: text("proof_image_url"),
  deliveryZoneId: integer("delivery_zone_id").references(() => deliveryZonesTable.id),
  agentId: integer("agent_id").references(() => userProfilesTable.id),
  customerId: integer("customer_id").references(() => userProfilesTable.id),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const shipmentEventsTable = pgTable("shipment_events", {
  id: serial("id").primaryKey(),
  shipmentId: integer("shipment_id").notNull().references(() => shipmentsTable.id),
  status: text("status").notNull(),
  description: text("description").notNull(),
  location: text("location"),
  timestamp: timestamp("timestamp").notNull().defaultNow(),
});

export const savedAddressesTable = pgTable("saved_addresses", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => userProfilesTable.id),
  label: text("label"),
  name: text("name"),
  phone: text("phone"),
  address: text("address").notNull(),
  city: text("city").notNull(),
  state: text("state"),
  country: text("country").notNull().default("US"),
  postalCode: text("postal_code"),
  isDefault: boolean("is_default").default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const notificationsTable = pgTable("notifications", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => userProfilesTable.id),
  type: text("type").notNull(),
  title: text("title").notNull(),
  message: text("message").notNull(),
  isRead: boolean("is_read").default(false),
  shipmentId: integer("shipment_id").references(() => shipmentsTable.id),
  trackingNumber: text("tracking_number"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertDeliveryZoneSchema = createInsertSchema(deliveryZonesTable).omit({ id: true, createdAt: true, updatedAt: true });
export const insertShipmentSchema = createInsertSchema(shipmentsTable).omit({ id: true, createdAt: true, updatedAt: true });
export const insertShipmentEventSchema = createInsertSchema(shipmentEventsTable).omit({ id: true });
export const insertSavedAddressSchema = createInsertSchema(savedAddressesTable).omit({ id: true, createdAt: true });
export const insertNotificationSchema = createInsertSchema(notificationsTable).omit({ id: true, createdAt: true });
export const insertPricingConfigSchema = createInsertSchema(pricingConfigTable).omit({ id: true, updatedAt: true });
export const insertUserProfileSchema = createInsertSchema(userProfilesTable).omit({ id: true, createdAt: true, updatedAt: true });

export type DeliveryZone = typeof deliveryZonesTable.$inferSelect;
export type InsertDeliveryZone = z.infer<typeof insertDeliveryZoneSchema>;
export type Shipment = typeof shipmentsTable.$inferSelect;
export type InsertShipment = z.infer<typeof insertShipmentSchema>;
export type ShipmentEvent = typeof shipmentEventsTable.$inferSelect;
export type InsertShipmentEvent = z.infer<typeof insertShipmentEventSchema>;
export type SavedAddress = typeof savedAddressesTable.$inferSelect;
export type InsertSavedAddress = z.infer<typeof insertSavedAddressSchema>;
export type Notification = typeof notificationsTable.$inferSelect;
export type InsertNotification = z.infer<typeof insertNotificationSchema>;
export type PricingConfig = typeof pricingConfigTable.$inferSelect;
export type UserProfile = typeof userProfilesTable.$inferSelect;
export type InsertUserProfile = z.infer<typeof insertUserProfileSchema>;
