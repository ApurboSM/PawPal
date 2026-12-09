import {
  pgTable, text, serial, integer, bigint, boolean, timestamp, pgEnum, jsonb,
  index, uniqueIndex,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const goodWithSchema = z
  .object({
    kids: z.boolean().optional(),
    dogs: z.boolean().optional(),
    cats: z.boolean().optional(),
  })
  .default({});

// Users related schema
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  profileImage: text("profile_image"),
  phone: text("phone"),
  location: text("location"),
  role: text("role").notNull().default("user"), // user, admin
  favorites: jsonb("favorites").$type<number[]>().notNull().default([]), // Array of pet IDs
  adoptionHistory: jsonb("adoption_history").$type<number[]>().notNull().default([]), // Array of pet IDs
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
  email: true,
  name: true,
  profileImage: true,
  phone: true,
  location: true,
  role: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// Pet species enum
export const petSpeciesEnum = pgEnum("pet_species", [
  "dog",
  "cat",
  "rabbit",
  "bird",
  "guinea_pig",
  "fish",
  "parrot", 
  "hamster",
  "other",
]);

// Pet status enum
export const petStatusEnum = pgEnum("pet_status", [
  "available",
  "adopted",
  "pending",
  "fostered",
]);

export const petListingTypeEnum = pgEnum("pet_listing_type", ["adopt", "sell"]);

// Pets related schema
export const pets = pgTable("pets", {
  id: serial("id").primaryKey(),
  // Owner of the pet listing (seller/owner). Null for admin/seed listings.
  ownerId: integer("owner_id"),
  name: text("name").notNull(),
  species: text("species").notNull(), // dog, cat, rabbit, bird, guinea_pig, fish, parrot, hamster, other
  breed: text("breed").notNull(),
  age: integer("age").notNull(), // age in months
  gender: text("gender").notNull(), // male, female
  size: text("size").notNull(), // small, medium, large
  listingType: text("listing_type").notNull().default("adopt"), // adopt, sell
  description: text("description").notNull(),
  imageUrl: text("image_url").notNull(),
  status: text("status").notNull().default("available"), // available, adopted, pending, fostered
  location: text("location").notNull(),
  healthDetails: text("health_details").notNull(),
  goodWith: jsonb("good_with")
    .$type<{ kids?: boolean; dogs?: boolean; cats?: boolean }>()
    .notNull()
    .default({}), // { kids: true, dogs: true, cats: false }
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertPetSchema = createInsertSchema(pets, {
  goodWith: goodWithSchema,
  // Pets are only listed for adoption now. "sell" stays a valid stored value so
  // old rows still read, but no create or update can set it any more.
  listingType: z.literal("adopt").optional(),
}).pick({
  ownerId: true,
  name: true,
  species: true,
  breed: true,
  age: true,
  gender: true,
  size: true,
  listingType: true,
  description: true,
  imageUrl: true,
  status: true,
  location: true,
  healthDetails: true,
  goodWith: true,
});

export type InsertPet = z.infer<typeof insertPetSchema>;
export type Pet = typeof pets.$inferSelect;

// Adoption applications
export const adoptionApplications = pgTable("adoption_applications", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  petId: integer("pet_id").notNull(),
  status: text("status").notNull().default("pending"), // pending, approved, rejected
  applicationDate: timestamp("application_date").defaultNow(),
  notes: text("notes"),
});

export const insertAdoptionApplicationSchema = createInsertSchema(adoptionApplications).pick({
  userId: true,
  petId: true,
  notes: true,
});

export type InsertAdoptionApplication = z.infer<typeof insertAdoptionApplicationSchema>;
export type AdoptionApplication = typeof adoptionApplications.$inferSelect;

// Resources/articles
export const resources = pgTable("resources", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  summary: text("summary").notNull(),
  category: text("category").notNull(), // getting started, nutrition, training, etc.
  imageUrl: text("image_url").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertResourceSchema = createInsertSchema(resources).pick({
  title: true,
  content: true,
  summary: true,
  category: true,
  imageUrl: true,
});

export type InsertResource = z.infer<typeof insertResourceSchema>;
export type Resource = typeof resources.$inferSelect;

// Appointments
export const appointmentTypes = pgEnum("appointment_types", [
  "meet_and_greet",
  "veterinary_care",
  "grooming",
]);

export const appointments = pgTable("appointments", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  participantUserId: integer("participant_user_id"),
  petId: integer("pet_id"),
  type: text("type").notNull(), // meet_and_greet, veterinary_care, grooming
  date: timestamp("date").notNull(),
  status: text("status").notNull().default("scheduled"), // scheduled, completed, cancelled
  notes: text("notes"),
  // Where the appointment happens. Names are stored alongside the ISO codes so a
  // saved appointment still renders correctly if the geo dataset ever changes.
  locationCountry: text("location_country"),
  locationCountryCode: text("location_country_code"),
  locationState: text("location_state"),
  locationStateCode: text("location_state_code"),
  locationCity: text("location_city"),
  locationAddress: text("location_address"),
  // Stored as text: the exact decimal the user pinned round-trips unchanged, and
  // nothing here does arithmetic on the coordinates.
  locationLat: text("location_lat"),
  locationLng: text("location_lng"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const appointmentLocationSchema = z.object({
  locationCountry: z.string().min(1, "Select a country"),
  locationCountryCode: z.string().min(1),
  locationState: z.string().min(1, "Select a state or division"),
  locationStateCode: z.string().min(1),
  locationCity: z.string().min(1, "Select a city"),
  locationAddress: z.string().min(5, "Write your address"),
  locationLat: z.string().min(1, "Pin the exact spot on the map"),
  locationLng: z.string().min(1, "Pin the exact spot on the map"),
});

export const insertAppointmentSchema = createInsertSchema(appointments).pick({
  userId: true,
  participantUserId: true,
  petId: true,
  type: true,
  date: true,
  notes: true,
  locationCountry: true,
  locationCountryCode: true,
  locationState: true,
  locationStateCode: true,
  locationCity: true,
  locationAddress: true,
  locationLat: true,
  locationLng: true,
});

export type InsertAppointment = z.infer<typeof insertAppointmentSchema>;
export type Appointment = typeof appointments.$inferSelect;

// Payments
//
// PawPal does not process card or wallet charges itself. The customer pays into
// one of the listed accounts from their own bKash/Rocket/Nagad/Upay/bank app and
// then reports the transaction here, so every row is a *claim* that an admin
// verifies against the receiving account statement.
export const paymentMethodValues = ["bkash", "rocket", "nagad", "upay", "bank"] as const;
export const paymentPurposeValues = [
  "pet_purchase",
  "adoption_fee",
  "appointment_fee",
  "donation",
  "other",
] as const;
export const paymentStatusValues = ["pending", "verified", "rejected"] as const;

/** Currencies the API accepts. `currency` used to be unconstrained free text. */
export const paymentCurrencyValues = ["BDT"] as const;

/**
 * How the amount on a payment row was established.
 *
 * "reported" is the current manual flow: the customer states what they sent and
 * an admin reconciles it against the bank statement. A gateway payment must
 * never be "reported" - its amount has to come from a server-side figure, or a
 * client can pay 1 BDT for anything.
 */
export const paymentAmountSourceValues = ["reported", "server"] as const;

export type PaymentMethod = (typeof paymentMethodValues)[number];
export type PaymentPurpose = (typeof paymentPurposeValues)[number];
export type PaymentStatus = (typeof paymentStatusValues)[number];

export const payments = pgTable(
  "payments",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    method: text("method").notNull(), // bkash, rocket, nagad, upay, bank
    purpose: text("purpose").notNull(), // pet_purchase, adoption_fee, ...
    petId: integer("pet_id").references(() => pets.id, { onDelete: "set null" }),
    appointmentId: integer("appointment_id").references(() => appointments.id, {
      onDelete: "set null",
    }),
    // Money is an integer count of the smallest unit (poisha), never text or a
    // float. As text, "1500.00" and "1500" were different values, sorting was
    // lexicographic so "9" sorted above "1000", and any total needed a runtime
    // CAST that a single malformed row would break. A gateway settles exact
    // integers, so this has to be right before SSLCommerz lands.
    amountMinor: bigint("amount_minor", { mode: "number" }).notNull(),
    currency: text("currency").notNull().default("BDT"),
    // Whether the figure is the customer's claim or one the server computed.
    amountSource: text("amount_source").notNull().default("reported"),
    // Which of our accounts the money was sent to, captured at submit time so a
    // later config change cannot rewrite history. Derived server-side from
    // `method`; it used to be accepted from the request body.
    receiverAccount: text("receiver_account"),
    senderName: text("sender_name").notNull(),
    senderAccount: text("sender_account").notNull(), // wallet number or bank account
    transactionId: text("transaction_id").notNull(), // TrxID / bank reference
    bankName: text("bank_name"),
    branchName: text("branch_name"),
    paidAt: timestamp("paid_at").notNull(),
    note: text("note"),
    proofUrl: text("proof_url"), // uploaded receipt, stored privately in Cloudinary
    status: text("status").notNull().default("pending"),
    adminNote: text("admin_note"),
    reviewedBy: integer("reviewed_by").references(() => users.id, { onDelete: "set null" }),
    reviewedAt: timestamp("reviewed_at"),
    // Soft delete. A verified payment used to be hard-deletable by an admin with
    // no trace, which also silently freed its transaction id for resubmission.
    deletedAt: timestamp("deleted_at"),
    createdAt: timestamp("created_at").defaultNow(),
  },
  (table) => [
    // The real duplicate-claim protection. This existed only inside the
    // imperative migrate.ts, so `drizzle-kit push` saw it as extraneous and
    // could drop the one guard against double-submitted transaction ids.
    // Declaring it here keeps the schema and the database in step.
    uniqueIndex("payments_method_transaction_id_key").on(
      table.method,
      sql`lower(${table.transactionId})`,
    ),
    index("payments_user_id_idx").on(table.userId),
    index("payments_status_idx").on(table.status),
    index("payments_created_at_idx").on(table.createdAt),
  ],
);

/**
 * Append-only history for every payment.
 *
 * Review state used to be overwritten in place, so a row flipped
 * pending -> verified -> rejected -> verified kept only the last reviewer and
 * note. For money an auditor may later ask about, and for gateway callbacks
 * that must be replay-checked, the sequence is the record.
 */
export const paymentEvents = pgTable(
  "payment_events",
  {
    id: serial("id").primaryKey(),
    paymentId: integer("payment_id")
      .notNull()
      .references(() => payments.id, { onDelete: "cascade" }),
    // created, status_changed, withdrawn, gateway_callback, ...
    eventType: text("event_type").notNull(),
    fromStatus: text("from_status"),
    toStatus: text("to_status"),
    // Null for events the system raised rather than a person.
    actorUserId: integer("actor_user_id").references(() => users.id, { onDelete: "set null" }),
    actorIp: text("actor_ip"),
    note: text("note"),
    // Raw gateway payload and the result of verifying its signature. Keeping the
    // unparsed body is what makes a disputed settlement investigable later.
    payload: jsonb("payload").$type<Record<string, unknown>>(),
    signatureVerified: boolean("signature_verified"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [index("payment_events_payment_id_idx").on(table.paymentId)],
);

export type PaymentEvent = typeof paymentEvents.$inferSelect;
export type InsertPaymentEvent = typeof paymentEvents.$inferInsert;

/** Valid status transitions. Anything else is rejected before it reaches the DB. */
export const paymentStatusTransitions: Record<PaymentStatus, readonly PaymentStatus[]> = {
  pending: ["verified", "rejected"],
  // Reversible by an admin who made a mistake, but every flip is appended to
  // payment_events rather than overwriting the previous reviewer.
  verified: ["rejected"],
  rejected: ["verified"],
};

export const insertPaymentSchema = createInsertSchema(payments).pick({
  userId: true,
  method: true,
  purpose: true,
  petId: true,
  appointmentId: true,
  amountMinor: true,
  currency: true,
  amountSource: true,
  receiverAccount: true,
  senderName: true,
  senderAccount: true,
  transactionId: true,
  bankName: true,
  branchName: true,
  paidAt: true,
  note: true,
  proofUrl: true,
});

/** What the client posts to /api/payments. */
export const submitPaymentSchema = z
  .object({
    method: z.enum(paymentMethodValues),
    purpose: z.enum(paymentPurposeValues),
    petId: z.number().int().positive().nullable().optional(),
    appointmentId: z.number().int().positive().nullable().optional(),
    amount: z
      .string()
      .trim()
      .regex(/^\d+(\.\d{1,2})?$/, "Enter the amount you sent, e.g. 1500 or 1500.50")
      .refine((value) => Number(value) > 0, "Amount must be more than 0"),
    currency: z.enum(paymentCurrencyValues).default("BDT"),
    // receiverAccount is deliberately absent: it is derived from `method` on the
    // server. Accepting it let a crafted request record a receiving account the
    // trust does not own, on the one field meant to be the historical anchor.
    senderName: z.string().trim().min(2, "Enter the name on the sending account"),
    senderAccount: z
      .string()
      .trim()
      .min(6, "Enter the number or account you paid from"),
    transactionId: z
      .string()
      .trim()
      .min(4, "Enter the transaction ID from your payment confirmation"),
    bankName: z.string().trim().optional(),
    branchName: z.string().trim().optional(),
    paidAt: z.coerce.date(),
    note: z.string().trim().max(500).optional(),
    // Rendered into an <img src> and an admin-clicked <a href>, so it must be a
    // URL we issued. Free text here allowed javascript: and attacker-hosted
    // links on a page an admin trusts.
    proofUrl: z
      .string()
      .trim()
      .url("Receipt URL is not valid")
      .refine(
        (value) => value.startsWith("https://res.cloudinary.com/"),
        "Receipt must be an uploaded file",
      )
      .optional(),
  })
  .refine((value) => value.method !== "bank" || Boolean(value.bankName), {
    message: "Bank name is required for bank transfers",
    path: ["bankName"],
  });

/**
 * "1500" / "1500.5" / "1500.50" -> 150050 poisha.
 *
 * Done on the string rather than via Number(x) * 100, which is not exact for
 * every two-decimal value (0.1 * 100 is 10.000000000000002). Money must not
 * depend on rounding luck.
 */
export function toMinorUnits(amount: string): number {
  const [whole, fraction = ""] = amount.trim().split(".");
  const padded = (fraction + "00").slice(0, 2);
  return Number(whole) * 100 + Number(padded);
}

/** 150050 -> "1500.50", for display. */
export function fromMinorUnits(amountMinor: number): string {
  const sign = amountMinor < 0 ? "-" : "";
  const abs = Math.abs(amountMinor);
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, "0")}`;
}

export type InsertPayment = z.infer<typeof insertPaymentSchema>;
export type SubmitPayment = z.infer<typeof submitPaymentSchema>;
export type Payment = typeof payments.$inferSelect;

// Testimonials
export const testimonials = pgTable("testimonials", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  petName: text("pet_name").notNull(),
  petType: text("pet_type").notNull(),
  content: text("content").notNull(),
  rating: integer("rating").notNull(),
  imageUrl: text("image_url"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertTestimonialSchema = createInsertSchema(testimonials).pick({
  name: true,
  petName: true,
  petType: true,
  content: true,
  rating: true,
  imageUrl: true,
});

export type InsertTestimonial = z.infer<typeof insertTestimonialSchema>;
export type Testimonial = typeof testimonials.$inferSelect;

// Emergency Contacts
export const emergencyContacts = pgTable("emergency_contacts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  contactName: text("contact_name").notNull(),
  phone: text("phone").notNull(),
  address: text("address").notNull(),
  isVet: boolean("is_vet").notNull().default(false),
  email: text("email"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertEmergencyContactSchema = createInsertSchema(emergencyContacts).pick({
  userId: true,
  contactName: true,
  phone: true,
  address: true,
  isVet: true,
  email: true,
  notes: true,
});

export type InsertEmergencyContact = z.infer<typeof insertEmergencyContactSchema>;
export type EmergencyContact = typeof emergencyContacts.$inferSelect;

// Pet Medical History
export const petMedicalRecords = pgTable("pet_medical_records", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  petId: integer("pet_id").notNull(),
  recordType: text("record_type").notNull(), // vaccination, surgery, check-up, medication, allergy, etc.
  recordDate: timestamp("record_date").notNull(),
  description: text("description").notNull(),
  vetName: text("vet_name"),
  attachmentUrl: text("attachment_url"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertPetMedicalRecordSchema = createInsertSchema(petMedicalRecords).pick({
  userId: true,
  petId: true,
  recordType: true,
  recordDate: true,
  description: true,
  vetName: true,
  attachmentUrl: true,
  notes: true,
});

export type InsertPetMedicalRecord = z.infer<typeof insertPetMedicalRecordSchema>;
export type PetMedicalRecord = typeof petMedicalRecords.$inferSelect;

// Contact form messages submitted from the public contact page
export const contactMessages = pgTable("contact_messages", {
  id: serial("id").primaryKey(),
  // Null when the sender is not logged in.
  userId: integer("user_id"),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  subject: text("subject").notNull(),
  message: text("message").notNull(),
  status: text("status").notNull().default("new"), // new, read, archived
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertContactMessageSchema = createInsertSchema(contactMessages, {
  name: z.string().min(2).max(100),
  email: z.string().email(),
  phone: z.string().max(40).optional().nullable(),
  subject: z.string().min(3).max(150),
  message: z.string().min(10).max(5000),
}).pick({
  userId: true,
  name: true,
  email: true,
  phone: true,
  subject: true,
  message: true,
});

export type InsertContactMessage = z.infer<typeof insertContactMessageSchema>;
export type ContactMessage = typeof contactMessages.$inferSelect;
