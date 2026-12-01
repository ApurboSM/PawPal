import type { Express, NextFunction, Request, Response } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { setupAuth, verifyChatTicket } from "./auth";
import { publicWriteLimiter, uploadLimiter, paymentLimiter } from "./security";
import { imageUpload, uploadImage, UploadError, destroyImage, publicIdFromUrl, signedProofUrl } from "./uploads";
import { toMinorUnits, paymentStatusTransitions, insertPetSchema, insertResourceSchema, insertAppointmentSchema, insertAdoptionApplicationSchema, insertTestimonialSchema, insertEmergencyContactSchema, insertPetMedicalRecordSchema, insertContactMessageSchema, submitPaymentSchema, paymentStatusValues } from "@pawpal/shared/schema";
import { z } from "zod";
import { receivingAccountFor } from "@pawpal/shared/payment-accounts";
import { z as zod } from "zod";
import { hasDatabaseUrl, pool } from "./db";
import { Country } from "country-state-city";
import { getPlacesInState, getTopLevelStates } from "./geo-hierarchy";

// Middleware to check if user is authenticated
const isAuthenticated = (req: Request, res: Response, next: NextFunction) => {
  if (req.isAuthenticated()) {
    return next();
  }
  res.status(401).json({ message: "Unauthorized" });
};

// Middleware to check if user is an admin
const isAdmin = (req: Request, res: Response, next: NextFunction) => {
  // 401 and 403 mean different things, and this used to answer 403 to an
  // anonymous caller while isAuthenticated answered 401 for the same state.
  // The client distinguishes them: 401 is what tells it the session is gone.
  if (!req.isAuthenticated()) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Forbidden" });
  }
  return next();
};

export function registerRoutes(app: Express): Server {
  // Set up authentication routes
  setupAuth(app);

  // ---------- Health ----------
  const healthHandler = async (_req: Request, res: Response) => {
    const isDbConfigured = hasDatabaseUrl && Boolean(pool);
    let dbOk = false;

    if (isDbConfigured) {
      try {
        await pool!.query("select 1 as ok");
        dbOk = true;
      } catch {
        dbOk = false;
      }
    }

    // Deliberately terse in production. The detailed form described the
    // deployment - storage backend and database reachability - to anyone who
    // asked, which is free reconnaissance.
    if (process.env.NODE_ENV === "production") {
      return res.status(dbOk ? 200 : 503).json({ ok: dbOk });
    }

    res.json({
      ok: true,
      storage: isDbConfigured ? "database" : "memory",
      db: {
        configured: isDbConfigured,
        ok: dbOk,
      },
    });
  };

  // Backwards/shortcut health route
  app.get("/health", healthHandler);
  app.get("/api/health", healthHandler);

  // Root route (helpful during dev when people open the API port in the browser)
  app.get("/", (_req: Request, res: Response) => {
    return res.status(200).json({
      ok: true,
      service: "pawpal-api",
      // NODE_ENV is omitted in production for the same reason as above.
      ...(process.env.NODE_ENV === "production"
        ? {}
        : {
            env: process.env.NODE_ENV ?? "development",
            endpoints: { health: "/health", apiHealth: "/api/health" },
          }),
    });
  });

  // ---------- Current user profile ----------
  app.patch("/api/user", isAuthenticated, async (req, res) => {
    try {
      const schema = z.object({
        name: z.string().min(1).optional(),
        phone: z.string().optional().nullable(),
        location: z.string().optional().nullable(),
        profileImage: z.string().url().optional().nullable(),
      });

      const parsed = schema.parse(req.body);
      const updated = await storage.updateUser(req.user!.id, {
        ...parsed,
      } as any);
      if (!updated) return res.status(404).json({ message: "User not found" });

      const { password, ...userWithoutPassword } = updated as any;
      res.json(userWithoutPassword);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid profile data", errors: error.issues });
      } else {
        res.status(500).json({ message: "Failed to update profile" });
      }
    }
  });

  // ---------- Pet Routes ----------

  // ---------- Uploads ----------
  // Images go to Cloudinary (see src/uploads.ts). They used to be written to
  // local disk with a client-chosen extension and served by express.static,
  // which was both a stored-XSS sink on the site's own origin and data loss on
  // every Render redeploy.

  app.post(
    "/api/uploads/pet-image",
    isAuthenticated,
    uploadLimiter,
    imageUpload.single("file"),
    async (req, res) => {
      const file = (req as any).file as Express.Multer.File | undefined;
      if (!file) return res.status(400).json({ message: "No file uploaded" });
      try {
        const { url } = await uploadImage(file.buffer, "pet");
        return res.json({ url });
      } catch (error) {
        if (error instanceof UploadError) {
          return res.status(error.status).json({ message: error.message });
        }
        console.error("Pet image upload failed", error);
        return res.status(502).json({ message: "Could not store the image. Please try again." });
      }
    },
  );
  
  // Get all pets with optional filters
  app.get("/api/pets", async (req, res) => {
    try {
      const { species, status, search, age, gender, size, goodWith, ownerId } = req.query;
      const filters: any = {};

      if (species) filters.species = String(species);
      if (status) filters.status = String(status);
      if (age) filters.age = Number(age);
      if (gender) filters.gender = String(gender);
      if (size) filters.size = String(size);
      if (ownerId !== undefined) filters.ownerId = Number(ownerId);

      let pets = await storage.getPets(Object.keys(filters).length ? filters : undefined);

      // Extra filtering (safe for both DB + in-memory)
      if (search) {
        const q = String(search).toLowerCase();
        pets = pets.filter((p) =>
          [p.name, p.breed, p.species, p.description].some((v) =>
            String(v ?? "").toLowerCase().includes(q),
          ),
        );
      }

      const goodWithList = Array.isArray(goodWith) ? goodWith : goodWith ? [goodWith] : [];
      if (goodWithList.length) {
        pets = pets.filter((p) =>
          goodWithList.every((k) => {
            const key = String(k);
            return Boolean((p.goodWith as any)?.[key]);
          }),
        );
      }

      res.json(pets);
    } catch (error) {
      console.error("Failed to fetch pets", error);
      // Detail stays in the log. Every other handler already follows this rule.
      res.status(500).json({ message: "Failed to fetch pets" });
    }
  });

  // Get current user's pet listings
  app.get("/api/me/pets", isAuthenticated, async (req, res) => {
    try {
      const userId = Number(req.user!.id);
      const pets = await storage.getPets({ ownerId: userId } as any);
      // Defensive filter in case storage filtering differs across backends or id types
      res.json((pets ?? []).filter((p: any) => Number(p.ownerId) === userId));
    } catch {
      res.status(500).json({ message: "Failed to fetch your pets" });
    }
  });

  // Featured pets (for homepage) — newest available adoptable pets.
  // Must stay above "/api/pets/:id" so "featured" is not parsed as an id.
  app.get("/api/pets/featured", async (_req, res) => {
    try {
      const pets = await storage.getPets();
      const featured = pets
        .filter((pet) => pet.status === "available")
        .sort((a, b) => {
          const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
          const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
          return bTime - aTime || b.id - a.id;
        })
        .slice(0, 4);
      res.json(featured);
    } catch {
      res.status(500).json({ message: "Failed to fetch featured pets" });
    }
  });

  // Favorites (authenticated users)
  app.get("/api/pets/favorites", isAuthenticated, async (req, res) => {
    try {
      const user = await storage.getUser(req.user!.id);
      const favorites = user?.favorites ?? [];
      const pets = await storage.getPets();
      res.json(pets.filter((p) => favorites.includes(p.id)));
    } catch {
      res.status(500).json({ message: "Failed to fetch favorites" });
    }
  });

  app.post("/api/pets/:id/favorite", isAuthenticated, async (req, res) => {
    try {
      const petId = Number(req.params.id);
      if (!Number.isInteger(petId) || petId <= 0) {
        return res.status(400).json({ message: "Invalid pet id" });
      }
      if (!(await storage.getPet(petId))) {
        return res.status(404).json({ message: "Pet not found" });
      }

      const user = await storage.getUser(req.user!.id);
      if (!user) return res.status(404).json({ message: "User not found" });

      const body = zod.object({ favorited: zod.boolean().optional() }).safeParse(req.body);
      const favorites = Array.isArray(user.favorites) ? [...user.favorites] : [];

      const shouldFavorite = body.success ? body.data.favorited : undefined;
      const isFav = favorites.includes(petId);

      let nextFavs = favorites;
      if (shouldFavorite === true && !isFav) nextFavs = [...favorites, petId];
      else if (shouldFavorite === false && isFav) nextFavs = favorites.filter((id) => id !== petId);
      else if (shouldFavorite === undefined) nextFavs = isFav ? favorites.filter((id) => id !== petId) : [...favorites, petId];

      const updated = await storage.updateUser(req.user!.id, { favorites: nextFavs });
      res.json({ favorites: updated?.favorites ?? nextFavs });
    } catch {
      res.status(500).json({ message: "Failed to update favorites" });
    }
  });
  
  // Get a specific pet by ID
  app.get("/api/pets/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const pet = await storage.getPet(id);
      
      if (!pet) {
        return res.status(404).json({ message: "Pet not found" });
      }
      
      res.json(pet);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch pet" });
    }
  });
  
  // Create a new pet (admin only)
  app.post("/api/pets", isAdmin, async (req, res) => {
    try {
      const petData = insertPetSchema.parse(req.body);
      const pet = await storage.createPet(petData);
      res.status(201).json(pet);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid pet data", errors: error.issues });
      } else {
        res.status(500).json({ message: "Failed to create pet" });
      }
    }
  });

  // Create a new pet listing (authenticated user)
  // Supports optional medical records array; records are stored in pet_medical_records.
  app.post("/api/pets/listings", isAuthenticated, async (req, res) => {
    try {
      const schema = insertPetSchema.omit({ ownerId: true }).extend({
        medicalRecords: z
          .array(
            insertPetMedicalRecordSchema
              .omit({ userId: true, petId: true })
              .extend({ recordDate: z.coerce.date() })
              .partial({ vetName: true, attachmentUrl: true, notes: true }),
          )
          .optional(),
      });

      const parsed = schema.parse(req.body);
      const { medicalRecords, ...petBody } = parsed as any;
      const normalizedPetBody = {
        ...petBody,
        name: String(petBody.name ?? "").trim(),
        breed: String(petBody.breed ?? "").trim(),
        description: String(petBody.description ?? "").trim(),
        location: String(petBody.location ?? "").trim(),
        healthDetails: String(petBody.healthDetails ?? "").trim(),
      };

      if (!normalizedPetBody.name) {
        return res.status(400).json({ message: "Pet name is required" });
      }

      const pet = await storage.createPet({
        ...normalizedPetBody,
        ownerId: req.user!.id,
      });

      if (medicalRecords?.length) {
        for (const record of medicalRecords) {
          await storage.createPetMedicalRecord({
            ...record,
            userId: req.user!.id,
            petId: pet.id,
          });
        }
      }

      res.status(201).json(pet);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid pet listing data", errors: error.issues });
      } else {
        res.status(500).json({ message: "Failed to create pet listing" });
      }
    }
  });
  
  // Update a pet (admin OR owner)
  app.put("/api/pets/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      // Whitelist the editable fields. Passing req.body straight through let an
      // owner rewrite any column — ownerId included, i.e. hand the pet to
      // someone else — and relist it for sale.
      const parsed = insertPetSchema.omit({ ownerId: true }).partial().safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid pet details", errors: parsed.error.issues });
      }
      const petData = parsed.data;

      const existing = await storage.getPet(id);
      if (!existing) {
        return res.status(404).json({ message: "Pet not found" });
      }

      const isOwner = (existing as any).ownerId && (existing as any).ownerId === req.user!.id;
      const isAdminUser = req.user!.role === "admin";
      if (!isAdminUser && !isOwner) {
        return res.status(403).json({ message: "Forbidden" });
      }

      const updatedPet = await storage.updatePet(id, petData);
      
      if (!updatedPet) {
        return res.status(404).json({ message: "Pet not found" });
      }
      
      res.json(updatedPet);
    } catch (error) {
      res.status(500).json({ message: "Failed to update pet" });
    }
  });
  
  // Delete a pet (admin OR owner)
  app.delete("/api/pets/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const existing = await storage.getPet(id);
      if (!existing) {
        return res.status(404).json({ message: "Pet not found" });
      }

      const isOwner = (existing as any).ownerId && (existing as any).ownerId === req.user!.id;
      const isAdminUser = req.user!.role === "admin";
      if (!isAdminUser && !isOwner) {
        return res.status(403).json({ message: "Forbidden" });
      }

      const result = await storage.deletePet(id);
      
      if (!result) {
        return res.status(404).json({ message: "Pet not found" });
      }
      
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete pet" });
    }
  });
  
  // ---------- Resource Routes ----------
  
  // Get all resources
  app.get("/api/resources", async (req, res) => {
    try {
      const resources = await storage.getResources();
      res.json(resources);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch resources" });
    }
  });

  // Featured resources (for homepage)
  app.get("/api/resources/featured", async (_req, res) => {
    try {
      const resources = await storage.getResources();
      res.json(resources.slice(0, 3));
    } catch {
      res.status(500).json({ message: "Failed to fetch featured resources" });
    }
  });
  
  // Get a specific resource by ID
  app.get("/api/resources/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const resource = await storage.getResource(id);
      
      if (!resource) {
        return res.status(404).json({ message: "Resource not found" });
      }
      
      res.json(resource);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch resource" });
    }
  });
  
  // Create a new resource (admin only)
  app.post("/api/resources", isAdmin, async (req, res) => {
    try {
      const resourceData = insertResourceSchema.parse(req.body);
      const resource = await storage.createResource(resourceData);
      res.status(201).json(resource);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid resource data", errors: error.issues });
      } else {
        res.status(500).json({ message: "Failed to create resource" });
      }
    }
  });
  
  // Update a resource (admin only)
  app.put("/api/resources/:id", isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const parsed = insertResourceSchema.partial().safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid resource data", errors: parsed.error.issues });
      }

      const updatedResource = await storage.updateResource(id, parsed.data);
      
      if (!updatedResource) {
        return res.status(404).json({ message: "Resource not found" });
      }
      
      res.json(updatedResource);
    } catch (error) {
      res.status(500).json({ message: "Failed to update resource" });
    }
  });
  
  // Delete a resource (admin only)
  app.delete("/api/resources/:id", isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const result = await storage.deleteResource(id);
      
      if (!result) {
        return res.status(404).json({ message: "Resource not found" });
      }
      
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete resource" });
    }
  });
  
  // ---------- Geo Routes (country / state / city pickers) ----------

  // The country-state-city dataset is ~8MB, so it stays on the server and the
  // client pulls only the slice it is showing. The dataset barely moves, but our
  // reading of it does (see geo-hierarchy.ts) — so let the browser keep its copy
  // and revalidate rather than trust it for a day. An unchanged slice costs a
  // 304 with no body; a corrected one reaches the user on the next load instead
  // of whenever their cache happens to expire.
  const geoCache = (res: Response) => {
    res.set("Cache-Control", "no-cache");
  };

  app.get("/api/geo/countries", (_req, res) => {
    try {
      geoCache(res);
      res.json(
        Country.getAllCountries().map((c) => ({
          name: c.name,
          isoCode: c.isoCode,
          flag: c.flag,
          phonecode: c.phonecode,
          latitude: c.latitude,
          longitude: c.longitude,
        })),
      );
    } catch (error) {
      res.status(500).json({ message: "Failed to load countries" });
    }
  });

  // Only the top administrative tier: for countries like Bangladesh the dataset
  // lists divisions and districts as siblings, and districts belong one level
  // down (see geo-hierarchy.ts).
  app.get("/api/geo/states/:countryCode", (req, res) => {
    try {
      geoCache(res);
      res.json(getTopLevelStates(req.params.countryCode));
    } catch (error) {
      res.status(500).json({ message: "Failed to load states" });
    }
  });

  // Cities *and* districts, so a division still offers a usable next step.
  app.get("/api/geo/cities/:countryCode/:stateCode", (req, res) => {
    try {
      geoCache(res);
      res.json(getPlacesInState(req.params.countryCode, req.params.stateCode));
    } catch (error) {
      res.status(500).json({ message: "Failed to load cities" });
    }
  });

  // ---------- Appointment Routes ----------

  // Get all appointments for a user
  app.get("/api/appointments", isAuthenticated, async (req, res) => {
    try {
      const userId = req.user!.id;
      const appointments = await storage.getAppointmentsForUser(userId);
      res.json(appointments);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch appointments" });
    }
  });
  
  // Get all appointments (admin only)
  app.get("/api/admin/appointments", isAdmin, async (req, res) => {
    try {
      const appointments = await storage.getAllAppointments();
      res.json(appointments);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch appointments" });
    }
  });
  
  // Get a specific appointment
  app.get("/api/appointments/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const appointment = await storage.getAppointment(id);
      
      if (!appointment) {
        return res.status(404).json({ message: "Appointment not found" });
      }
      
      // Users can only view their own appointments unless they're admins
      if (appointment.userId !== req.user!.id && req.user!.role !== "admin") {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      res.json(appointment);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch appointment" });
    }
  });
  
  // Create a new appointment
  app.post("/api/appointments", isAuthenticated, async (req, res) => {
    try {
      const body = z
        .object({
          petId: z.number().nullable().optional(),
          type: z.string(),
          date: z.coerce.date(),
          notes: z.string().optional(),
          // Optional on the wire: the quick-book widget on the home page posts
          // without a location, the appointments page always sends one.
          locationCountry: z.string().optional(),
          locationCountryCode: z.string().optional(),
          locationState: z.string().optional(),
          locationStateCode: z.string().optional(),
          locationCity: z.string().optional(),
          locationAddress: z.string().optional(),
          locationLat: z.string().optional(),
          locationLng: z.string().optional(),
        })
        .parse(req.body);

      const petId = body.petId ?? null;

      // The second participant is always derived from the pet's owner, never taken
      // from the request. Accepting it from the body let any user drop an
      // appointment — with a date and a street address — into a stranger's list.
      let participantUserId: number | null = null;
      if (petId) {
        const pet = await storage.getPet(petId);
        participantUserId = pet?.ownerId ?? null;
      }

      const appointmentData = insertAppointmentSchema.parse({
        userId: req.user!.id,
        participantUserId,
        petId,
        type: body.type,
        date: body.date,
        notes: body.notes,
        locationCountry: body.locationCountry ?? null,
        locationCountryCode: body.locationCountryCode ?? null,
        locationState: body.locationState ?? null,
        locationStateCode: body.locationStateCode ?? null,
        locationCity: body.locationCity ?? null,
        locationAddress: body.locationAddress ?? null,
        locationLat: body.locationLat ?? null,
        locationLng: body.locationLng ?? null,
      });

      const appointment = await storage.createAppointment(appointmentData);
      res.status(201).json(appointment);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid appointment data", errors: error.issues });
      } else {
        res.status(500).json({ message: "Failed to create appointment" });
      }
    }
  });
  
  // Update an appointment
  app.put("/api/appointments/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const appointment = await storage.getAppointment(id);
      
      if (!appointment) {
        return res.status(404).json({ message: "Appointment not found" });
      }
      
      // Users can only update their own appointments unless they're admins
      if (appointment.userId !== req.user!.id && req.user!.role !== "admin") {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      // Ownership is whatever the row already says. Accepting userId or
      // participantUserId here would let the owner hand their appointment to a
      // stranger, or inject rows into someone else's appointment list.
      const parsed = insertAppointmentSchema
        .omit({ userId: true, participantUserId: true })
        .partial()
        .extend({ status: z.enum(["scheduled", "completed", "cancelled"]).optional() })
        .safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid appointment data", errors: parsed.error.issues });
      }

      const updatedAppointment = await storage.updateAppointment(id, parsed.data);
      res.json(updatedAppointment);
    } catch (error) {
      res.status(500).json({ message: "Failed to update appointment" });
    }
  });
  
  // Delete an appointment
  app.delete("/api/appointments/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const appointment = await storage.getAppointment(id);
      
      if (!appointment) {
        return res.status(404).json({ message: "Appointment not found" });
      }
      
      // Users can only delete their own appointments unless they're admins
      if (appointment.userId !== req.user!.id && req.user!.role !== "admin") {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      const result = await storage.deleteAppointment(id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete appointment" });
    }
  });
  
  // ---------- Adoption Application Routes ----------
  
  // Get all adoption applications for a user
  app.get("/api/adoption-applications", isAuthenticated, async (req, res) => {
    try {
      const userId = req.user!.id;
      const applications = await storage.getAdoptionApplicationsByUser(userId);
      res.json(applications);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch adoption applications" });
    }
  });
  
  // Get all adoption applications for a pet (admin only)
  app.get("/api/pets/:id/adoption-applications", isAdmin, async (req, res) => {
    try {
      const petId = parseInt(req.params.id);
      const applications = await storage.getAdoptionApplicationsByPet(petId);
      res.json(applications);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch adoption applications" });
    }
  });
  
  // Create a new adoption application
  app.post("/api/adoption-applications", isAuthenticated, async (req, res) => {
    try {
      const applicationData = insertAdoptionApplicationSchema.parse({
        ...req.body,
        userId: req.user!.id,
      });
      
      const application = await storage.createAdoptionApplication(applicationData);
      res.status(201).json(application);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid application data", errors: error.issues });
      } else {
        res.status(500).json({ message: "Failed to create adoption application" });
      }
    }
  });
  
  // Update an adoption application status (admin only)
  app.put("/api/adoption-applications/:id", isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { status } = req.body;
      
      if (!["pending", "approved", "rejected"].includes(status)) {
        return res.status(400).json({ message: "Invalid status" });
      }
      
      const updatedApplication = await storage.updateAdoptionApplication(id, { status });
      
      if (!updatedApplication) {
        return res.status(404).json({ message: "Adoption application not found" });
      }
      
      res.json(updatedApplication);
    } catch (error) {
      res.status(500).json({ message: "Failed to update adoption application" });
    }
  });
  
  // ---------- Testimonial Routes ----------
  
  // Get all testimonials
  app.get("/api/testimonials", async (req, res) => {
    try {
      const testimonials = await storage.getTestimonials();
      res.json(testimonials);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch testimonials" });
    }
  });
  
  // Create a new testimonial (authenticated users only)
  app.post("/api/testimonials", isAuthenticated, async (req, res) => {
    try {
      const parsed = insertTestimonialSchema
        .omit({ name: true })
        .extend({ rating: z.number().int().min(1).max(5) })
        .safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid testimonial data", errors: parsed.error.issues });
      }

      // The display name comes from the session, not the body: it was free text,
      // so any account could publish a testimonial under someone else's name.
      const testimonial = await storage.createTestimonial({
        ...parsed.data,
        name: req.user!.name,
      });
      res.status(201).json(testimonial);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid testimonial data", errors: error.issues });
      } else {
        res.status(500).json({ message: "Failed to create testimonial" });
      }
    }
  });
  
  // Delete a testimonial (admin only)
  app.delete("/api/testimonials/:id", isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const result = await storage.deleteTestimonial(id);
      
      if (!result) {
        return res.status(404).json({ message: "Testimonial not found" });
      }
      
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete testimonial" });
    }
  });
  
  // ---------- Emergency Contact Routes ----------
  
  // Get all emergency contacts for a user
  app.get("/api/emergency-contacts", isAuthenticated, async (req, res) => {
    try {
      const userId = req.user!.id;
      const contacts = await storage.getEmergencyContactsByUser(userId);
      res.json(contacts);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch emergency contacts" });
    }
  });
  
  // Get a specific emergency contact
  app.get("/api/emergency-contacts/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const contact = await storage.getEmergencyContact(id);
      
      if (!contact) {
        return res.status(404).json({ message: "Emergency contact not found" });
      }
      
      // Users can only view their own emergency contacts unless they're admins
      if (contact.userId !== req.user!.id && req.user!.role !== "admin") {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      res.json(contact);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch emergency contact" });
    }
  });
  
  // Create a new emergency contact
  app.post("/api/emergency-contacts", isAuthenticated, async (req, res) => {
    try {
      const contactData = insertEmergencyContactSchema.parse({
        ...req.body,
        userId: req.user!.id,
      });
      
      const contact = await storage.createEmergencyContact(contactData);
      res.status(201).json(contact);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid emergency contact data", errors: error.issues });
      } else {
        res.status(500).json({ message: "Failed to create emergency contact" });
      }
    }
  });
  
  // Update an emergency contact
  app.put("/api/emergency-contacts/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const contact = await storage.getEmergencyContact(id);
      
      if (!contact) {
        return res.status(404).json({ message: "Emergency contact not found" });
      }
      
      // Users can only update their own emergency contacts unless they're admins
      if (contact.userId !== req.user!.id && req.user!.role !== "admin") {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      const parsed = insertEmergencyContactSchema.omit({ userId: true }).partial().safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid emergency contact data", errors: parsed.error.issues });
      }

      const updatedContact = await storage.updateEmergencyContact(id, parsed.data);
      res.json(updatedContact);
    } catch (error) {
      res.status(500).json({ message: "Failed to update emergency contact" });
    }
  });
  
  // Delete an emergency contact
  app.delete("/api/emergency-contacts/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const contact = await storage.getEmergencyContact(id);
      
      if (!contact) {
        return res.status(404).json({ message: "Emergency contact not found" });
      }
      
      // Users can only delete their own emergency contacts unless they're admins
      if (contact.userId !== req.user!.id && req.user!.role !== "admin") {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      const result = await storage.deleteEmergencyContact(id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete emergency contact" });
    }
  });
  
  // ---------- Pet Medical Record Routes ----------
  // ---------- Admin ----------
  // User directory for the admin dashboard. Passwords are never returned.
  app.get("/api/admin/users", isAdmin, async (_req, res) => {
    try {
      const users = await storage.getUsers();
      res.json(users.map(({ password, ...safeUser }) => safeUser));
    } catch {
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  // ---------- Payment Routes ----------
  //
  // Manual settlement: the customer transfers money from their own wallet or
  // bank to one of the shop's accounts and reports the transaction here. Nothing
  // in this app moves money, so every row lands as "pending" until an admin
  // matches it against the receiving account statement.

  app.post(
    "/api/uploads/payment-proof",
    isAuthenticated,
    uploadLimiter,
    imageUpload.single("file"),
    async (req, res) => {
      const file = (req as any).file as Express.Multer.File | undefined;
      if (!file) return res.status(400).json({ message: "No file uploaded" });
      try {
        // Stored as a private asset: a receipt carries a wallet number and a name,
        // and these previously sat at a guessable public URL with no auth.
        const { url } = await uploadImage(file.buffer, "payment-proof");
        return res.json({ url });
      } catch (error) {
        if (error instanceof UploadError) {
          return res.status(error.status).json({ message: error.message });
        }
        console.error("Payment proof upload failed", error);
        return res.status(502).json({ message: "Could not store the receipt. Please try again." });
      }
    },
  );

  // The caller's own payment history.
  app.get("/api/payments", isAuthenticated, async (req, res) => {
    try {
      res.json(await storage.getPaymentsForUser(req.user!.id));
    } catch {
      res.status(500).json({ message: "Failed to fetch payments" });
    }
  });

  app.get("/api/payments/:id", isAuthenticated, async (req, res) => {
    try {
      const payment = await storage.getPayment(parseInt(req.params.id));
      if (!payment) return res.status(404).json({ message: "Payment not found" });

      if (payment.userId !== req.user!.id && req.user!.role !== "admin") {
        return res.status(403).json({ message: "Forbidden" });
      }

      res.json(payment);
    } catch {
      res.status(500).json({ message: "Failed to fetch payment" });
    }
  });

  app.post("/api/payments", isAuthenticated, paymentLimiter, async (req, res) => {
    try {
      const parsed = submitPaymentSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          message: "Invalid payment details",
          errors: parsed.error.issues,
        });
      }

      const body = parsed.data;

      // A transaction ID identifies one real transfer. Re-submitting it is
      // either a double-post or someone else's receipt.
      const duplicate = await storage.findPaymentByTransaction(body.method, body.transactionId);
      if (duplicate) {
        return res.status(409).json({
          message: "That transaction ID has already been submitted",
        });
      }

      if (body.paidAt.getTime() > Date.now() + 5 * 60_000) {
        return res.status(400).json({ message: "Payment date cannot be in the future" });
      }

      const payment = await storage.createPayment({
        userId: req.user!.id,
        method: body.method,
        purpose: body.purpose,
        petId: body.petId ?? null,
        appointmentId: body.appointmentId ?? null,
        // The wire format stays a decimal string so the form is unchanged; the
        // stored figure is an exact integer count of poisha.
        amountMinor: toMinorUnits(body.amount),
        currency: body.currency,
        // Still a customer claim an admin reconciles, not an authoritative
        // figure. A gateway payment must set this to "server".
        amountSource: "reported",
        // Derived here, never taken from the request.
        receiverAccount: receivingAccountFor(body.method),
        senderName: body.senderName,
        senderAccount: body.senderAccount,
        transactionId: body.transactionId,
        bankName: body.bankName ?? null,
        branchName: body.branchName ?? null,
        paidAt: body.paidAt,
        note: body.note ?? null,
        proofUrl: body.proofUrl ?? null,
      });

      // onConflictDoNothing returns nothing when the unique index fires, which
      // is the concurrent-duplicate case the read-then-write check above misses.
      if (!payment) {
        return res.status(409).json({
          message: "That transaction ID has already been submitted",
        });
      }

      await storage.recordPaymentEvent({
        paymentId: payment.id,
        eventType: "created",
        toStatus: payment.status,
        actorUserId: req.user!.id,
        actorIp: req.ip ?? null,
      });

      res.status(201).json(payment);
    } catch (error) {
      console.error("Failed to submit payment", error);
      res.status(500).json({ message: "Failed to submit payment" });
    }
  });

  /**
   * Serves a payment receipt.
   *
   * Receipts are stored as private Cloudinary assets, so they are not reachable
   * by URL alone; this route re-checks ownership on every view and redirects to
   * a short-lived signed URL. Previously the image sat at a public, guessable
   * path containing someone's wallet number and name.
   */
  app.get("/api/payments/:id/proof", isAuthenticated, async (req, res) => {
    try {
      const payment = await storage.getPayment(parseInt(req.params.id));
      if (!payment) return res.status(404).json({ message: "Payment not found" });

      if (payment.userId !== req.user!.id && req.user!.role !== "admin") {
        return res.status(403).json({ message: "Forbidden" });
      }
      if (!payment.proofUrl) {
        return res.status(404).json({ message: "No receipt attached" });
      }

      const publicId = publicIdFromUrl(payment.proofUrl);
      if (!publicId) {
        // A pre-Cloudinary /uploads/... path. Those files did not survive the
        // move off local disk, so say so rather than redirecting nowhere.
        return res.status(410).json({ message: "This receipt is no longer available" });
      }

      res.set("Cache-Control", "private, no-store");
      return res.redirect(signedProofUrl(publicId));
    } catch {
      return res.status(500).json({ message: "Failed to load receipt" });
    }
  });

  // Submitters can withdraw a claim while it is still untouched.
  app.delete("/api/payments/:id", isAuthenticated, async (req, res) => {
    try {
      const payment = await storage.getPayment(parseInt(req.params.id));
      if (!payment) return res.status(404).json({ message: "Payment not found" });

      const isOwner = payment.userId === req.user!.id;
      if (!isOwner && req.user!.role !== "admin") {
        return res.status(403).json({ message: "Forbidden" });
      }
      if (isOwner && req.user!.role !== "admin" && payment.status !== "pending") {
        return res.status(400).json({ message: "Only pending payments can be withdrawn" });
      }

      await storage.deletePayment(payment.id);

      await storage.recordPaymentEvent({
        paymentId: payment.id,
        eventType: "withdrawn",
        fromStatus: payment.status,
        actorUserId: req.user!.id,
        actorIp: req.ip ?? null,
      });

      // Best effort: the row is soft-deleted either way, but an orphaned receipt
      // would otherwise sit in storage forever.
      if (payment.proofUrl) {
        const publicId = publicIdFromUrl(payment.proofUrl);
        if (publicId) void destroyImage(publicId, "payment-proof");
      }

      res.status(204).send();
    } catch {
      res.status(500).json({ message: "Failed to delete payment" });
    }
  });

  /** The audit trail for one payment. */
  app.get("/api/admin/payments/:id/events", isAdmin, async (req, res) => {
    try {
      res.json(await storage.getPaymentEvents(parseInt(req.params.id)));
    } catch {
      res.status(500).json({ message: "Failed to fetch payment history" });
    }
  });

  app.get("/api/admin/payments", isAdmin, async (_req, res) => {
    try {
      res.json(await storage.getAllPayments());
    } catch {
      res.status(500).json({ message: "Failed to fetch payments" });
    }
  });

  // Verification is the only thing an admin changes; the reported figures stay
  // as submitted so the record still matches the customer's receipt.
  app.put("/api/admin/payments/:id", isAdmin, async (req, res) => {
    try {
      const parsed = z
        .object({
          status: z.enum(paymentStatusValues),
          adminNote: z.string().trim().max(500).optional(),
        })
        .safeParse(req.body);

      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid review", errors: parsed.error.issues });
      }

      const id = parseInt(req.params.id);
      const existing = await storage.getPayment(id);
      if (!existing || existing.deletedAt) {
        return res.status(404).json({ message: "Payment not found" });
      }

      // Only declared transitions are allowed. Without this any status could be
      // written over any other, including re-verifying a withdrawn claim.
      const next = parsed.data.status;
      const current = existing.status as keyof typeof paymentStatusTransitions;
      if (next !== current && !paymentStatusTransitions[current]?.includes(next)) {
        return res.status(409).json({
          message: `Cannot change a ${current} payment to ${next}.`,
        });
      }

      const payment = await storage.updatePayment(id, {
        status: next,
        adminNote: parsed.data.adminNote ?? null,
        reviewedBy: req.user!.id,
        reviewedAt: new Date(),
      });

      if (!payment) return res.status(404).json({ message: "Payment not found" });

      // The row keeps only the latest reviewer; the sequence lives here. This is
      // what makes a later dispute answerable.
      await storage.recordPaymentEvent({
        paymentId: payment.id,
        eventType: "status_changed",
        fromStatus: current,
        toStatus: next,
        actorUserId: req.user!.id,
        actorIp: req.ip ?? null,
        note: parsed.data.adminNote ?? null,
      });

      res.json(payment);
    } catch (error) {
      console.error("Failed to update payment", error);
      res.status(500).json({ message: "Failed to update payment" });
    }
  });

  // ---------- Contact ----------
  app.post("/api/contact", publicWriteLimiter, async (req, res) => {
    try {
      const parsed = insertContactMessageSchema
        .omit({ userId: true })
        .safeParse(req.body);

      if (!parsed.success) {
        return res.status(400).json({
          message: "Invalid contact message",
          errors: parsed.error.issues,
        });
      }

      const message = await storage.createContactMessage({
        ...parsed.data,
        // Attach the sender when they happen to be logged in.
        userId: req.isAuthenticated() ? req.user!.id : null,
      });

      res.status(201).json({ id: message.id, ok: true });
    } catch {
      res.status(500).json({ message: "Failed to send message" });
    }
  });

  app.get("/api/admin/contact-messages", isAdmin, async (_req, res) => {
    try {
      res.json(await storage.getContactMessages());
    } catch {
      res.status(500).json({ message: "Failed to fetch contact messages" });
    }
  });

  // ---------- Newsletter ----------
  app.post("/api/newsletter", publicWriteLimiter, async (req, res) => {
    const schema = z.object({
      email: z.string().email(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: "Invalid email" });
    }

    // Placeholder: store in DB later (newsletter_subscriptions table).
    // For now return success so newsletter CTA works end-to-end.
    return res.status(200).json({ ok: true });
  });
  
  // Get all medical records for a user's pets
  app.get("/api/pet-medical-records", isAuthenticated, async (req, res) => {
    try {
      const userId = req.user!.id;
      const records = await storage.getPetMedicalRecordsByUser(userId);
      res.json(records);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch pet medical records" });
    }
  });
  
  // Get all medical records for a specific pet
  app.get("/api/pets/:petId/medical-records", isAuthenticated, async (req, res) => {
    try {
      const petId = parseInt(req.params.petId);
      const pet = await storage.getPet(petId);
      
      if (!pet) {
        return res.status(404).json({ message: "Pet not found" });
      }

      // Matches the single-record route below, which already enforced this.
      if (pet.ownerId !== req.user!.id && req.user!.role !== "admin") {
        return res.status(403).json({ message: "Forbidden" });
      }

      const records = await storage.getPetMedicalRecordsByPet(petId);
      res.json(records);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch pet medical records" });
    }
  });
  
  // Get a specific medical record
  app.get("/api/pet-medical-records/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const record = await storage.getPetMedicalRecord(id);
      
      if (!record) {
        return res.status(404).json({ message: "Medical record not found" });
      }
      
      // Users can only view their own pets' medical records unless they're admins
      if (record.userId !== req.user!.id && req.user!.role !== "admin") {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      res.json(record);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch medical record" });
    }
  });
  
  // Create a new medical record
  app.post("/api/pet-medical-records", isAuthenticated, async (req, res) => {
    try {
      const recordData = z
        .object({
          petId: z.number(),
          recordType: z.string(),
          recordDate: z.coerce.date(),
          description: z.string(),
          vetName: z.string().nullable().optional(),
          attachmentUrl: z.string().nullable().optional(),
          notes: z.string().nullable().optional(),
        })
        .parse(req.body);

      // The body chooses the pet; without this check any user could attach
      // medical history to a stranger's listing.
      const targetPet = await storage.getPet(recordData.petId);
      if (!targetPet) {
        return res.status(404).json({ message: "Pet not found" });
      }
      if (targetPet.ownerId !== req.user!.id && req.user!.role !== "admin") {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      const record = await storage.createPetMedicalRecord({
        ...recordData,
        userId: req.user!.id,
      } as any);
      res.status(201).json(record);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid medical record data", errors: error.issues });
      } else {
        res.status(500).json({ message: "Failed to create medical record" });
      }
    }
  });
  
  // Update a medical record
  app.put("/api/pet-medical-records/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const record = await storage.getPetMedicalRecord(id);
      
      if (!record) {
        return res.status(404).json({ message: "Medical record not found" });
      }
      
      // Users can only update their own pets' medical records unless they're admins
      if (record.userId !== req.user!.id && req.user!.role !== "admin") {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      const parsed = insertPetMedicalRecordSchema
        .omit({ userId: true, petId: true })
        .partial()
        .safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid medical record data", errors: parsed.error.issues });
      }

      const updatedRecord = await storage.updatePetMedicalRecord(id, parsed.data);
      res.json(updatedRecord);
    } catch (error) {
      res.status(500).json({ message: "Failed to update medical record" });
    }
  });
  
  // Delete a medical record
  app.delete("/api/pet-medical-records/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const record = await storage.getPetMedicalRecord(id);
      
      if (!record) {
        return res.status(404).json({ message: "Medical record not found" });
      }
      
      // Users can only delete their own pets' medical records unless they're admins
      if (record.userId !== req.user!.id && req.user!.role !== "admin") {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      const result = await storage.deletePetMedicalRecord(id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete medical record" });
    }
  });

  const httpServer = createServer(app);
  
  // Set up WebSocket server for real-time chat
  // maxPayload matters more than the 2000-char content check below: without it
  // ws buffers up to 100 MiB per frame and JSON.parse runs on all of it first.
  const wss = new WebSocketServer({ server: httpServer, path: '/ws', maxPayload: 16 * 1024 });
  
  // Store connected clients
  const clients = new Map<WebSocket, { userId?: number; username?: string; isAdmin?: boolean }>();
  
  wss.on('connection', (ws, req) => {
    // Identity comes only from a server-signed ticket (see issueChatTicket).
    // Anything the client claims about itself is ignored: trusting it let any
    // visitor post as staff, or claim another user's id and receive their
    // private messages.
    clients.set(ws, {});
    const ticket = new URL(req.url ?? "/", "http://localhost").searchParams.get("ticket");
    const ticketUserId = verifyChatTicket(ticket);

    // An absent or invalid ticket used to leave the socket open as a "guest" that
    // could hold a connection indefinitely, broadcast to every other client, and
    // probe which user ids were online. Chat requires an account.
    if (!ticketUserId) {
      ws.close(4401, "Authentication required");
      clients.delete(ws);
      return;
    }

    // Liveness: without this a half-open connection is never reaped.
    let alive = true;
    ws.on('pong', () => { alive = true; });

    // Per-socket flood control. One socket could otherwise drive an unbounded
    // broadcast fan-out to every other connected client.
    const RATE_WINDOW_MS = 10_000;
    const RATE_LIMIT = 20;
    let windowStart = Date.now();
    let sentInWindow = 0;
    const overRateLimit = () => {
      const now = Date.now();
      if (now - windowStart > RATE_WINDOW_MS) {
        windowStart = now;
        sentInWindow = 0;
      }
      return ++sentInWindow > RATE_LIMIT;
    };
    // Listeners are attached synchronously below and await this, so a message
    // sent the instant the socket opens is not lost while the user loads.
    const identified = (async () => {
      if (!ticketUserId) return;
      try {
        const user = await storage.getUser(ticketUserId);
        if (user && clients.has(ws)) {
          clients.set(ws, {
            userId: user.id,
            username: user.name || user.username,
            isAdmin: user.role === "admin",
          });
        }
      } catch (error) {
        console.error("Chat: could not load ticket user, continuing as guest", error);
      }
    })();

    // Handle messages from clients
    ws.on('message', async (message) => {
      await identified;
      try {
        if (overRateLimit()) {
          ws.send(JSON.stringify({
            type: 'error',
            data: { message: 'You are sending messages too quickly.' },
          }));
          return;
        }

        const data = JSON.parse(message.toString());

        // Older clients still send this; answer with who the server says they are.
        if (data.type === 'auth') {
          ws.send(JSON.stringify({ type: 'auth_success', data: clients.get(ws) ?? {} }));
          return;
        }

        // Handle chat messages
        if (data.type === 'chat_message') {
          const text = typeof data.message === "string" ? data.message.trim() : "";
          if (!text || text.length > 2000) {
            ws.send(JSON.stringify({
              type: 'error',
              data: { message: 'Messages must be between 1 and 2000 characters.' }
            }));
            return;
          }

          const clientInfo = clients.get(ws);
          const clientMessageId =
            typeof data.clientMessageId === "string" ? data.clientMessageId : undefined;

          // Create message object with sender info
          const messageToSend = {
            type: 'chat_message',
            data: {
              id: Date.now(), // Use timestamp as temporary ID
              clientMessageId,
              message: text,
              sender: {
                userId: clientInfo?.userId || 'guest',
                username: clientInfo?.username || 'Guest',
                isAdmin: clientInfo?.isAdmin || false
              },
              timestamp: new Date().toISOString()
            }
          };
          
          // Broadcast to all clients or target a specific user
          if (data.recipientId) {
            // Echo to the sender regardless of whether the recipient is connected.
            // Echoing only on a hit turned this into an oracle for enumerating
            // which sequential user ids were currently online. Deliver to every
            // session the recipient has open, not just the first one found.
            for (const [client, info] of clients.entries()) {
              if (info.userId === data.recipientId && client.readyState === WebSocket.OPEN) {
                client.send(JSON.stringify(messageToSend));
              }
            }
            ws.send(JSON.stringify(messageToSend));
          } else {
            // Broadcast to all connected clients
            wss.clients.forEach((client) => {
              if (client.readyState === WebSocket.OPEN) {
                client.send(JSON.stringify(messageToSend));
              }
            });
          }
        }
      } catch (error) {
        console.error('Error processing WebSocket message:', error);
        ws.send(JSON.stringify({
          type: 'error',
          data: { message: 'Invalid message format' }
        }));
      }
    });
    
    // Handle client disconnection
    ws.on('close', () => {
      clients.delete(ws);
    });

    // Reap half-open connections; without this they accumulate file descriptors.
    const heartbeat = setInterval(() => {
      if (!alive) {
        ws.terminate();
        clients.delete(ws);
        clearInterval(heartbeat);
        return;
      }
      alive = false;
      ws.ping();
    }, 30_000);
    ws.on('close', () => clearInterval(heartbeat));

    // Send welcome message once we know who connected.
    identified.then(() => {
      if (ws.readyState !== WebSocket.OPEN) return;
      const me = clients.get(ws);
      ws.send(JSON.stringify({
        type: 'system_message',
        data: {
          message: `Welcome to PawPal chat, ${me?.username ?? "friend"}!`,
          timestamp: new Date().toISOString()
        }
      }));
    });
  });
  
  return httpServer;
}
