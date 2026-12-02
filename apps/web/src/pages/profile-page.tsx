import { useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Link, useSearch } from "wouter";
import type { Appointment, AdoptionApplication, Pet } from "@pawpal/shared/schema";
import { ProfileSkeleton } from "@/components/skeletons/page-skeletons";
import { useAuth } from "@/hooks/use-auth";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, invalidatePetsQueries, queryClient, toApiError } from "@/lib/queryClient";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { format } from "date-fns";
import { Calendar, MapPin, Phone, User, PawPrint, Pencil, Trash2, Settings, LogOut, Heart } from "lucide-react";

const appointmentTypeLabel = (type: string) => {
  if (type === "meet_and_greet") return "Meet & Greet";
  if (type === "veterinary_care") return "Veterinary Care";
  if (type === "grooming") return "Grooming Services";
  return type;
};

/** Badge styles keyed by the stored status, so a cancelled visit never reads "Upcoming". */
const STATUS_BADGE: Record<string, { label: string; className: string }> = {
  scheduled: { label: "Scheduled", className: "bg-[#D58BAA] text-white" },
  completed: { label: "Completed", className: "bg-emerald-600 text-white" },
  cancelled: { label: "Cancelled", className: "bg-neutral-400 text-white" },
  pending: { label: "Pending review", className: "bg-amber-500 text-white" },
  approved: { label: "Approved", className: "bg-emerald-600 text-white" },
  rejected: { label: "Not approved", className: "bg-neutral-400 text-white" },
  adopted: { label: "Adopted", className: "bg-emerald-600 text-white" },
};

function StatusBadge({ status }: { status?: string | null }) {
  const style = STATUS_BADGE[status ?? ""] ?? { label: status ?? "—", className: "bg-neutral-400 text-white" };
  return <Badge className={`border-0 ${style.className}`}>{style.label}</Badge>;
}

function EmptyState({ message, href, action }: { message: string; href: string; action: string }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-[#ECD3DF] bg-white/60 px-6 py-10 text-center">
      <p className="text-[#845069]">{message}</p>
      <Link href={href}>
        <Button size="sm" className="bg-[#4A6FA5] hover:bg-[#3A5A87]">{action}</Button>
      </Link>
    </div>
  );
}

function AppointmentCard({ appointment, petName }: { appointment: Appointment; petName: string }) {
  return (
    <Link href={`/appointments/${appointment.id}`} className="block">
      <Card className="h-full border border-[#ECD3DF] bg-white/90 text-[#70485F] shadow-md transition-all hover:-translate-y-0.5 hover:shadow-xl">
        <CardContent className="p-5">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <p className="mb-1 text-xs uppercase tracking-wide text-[#9A6A80]">Appointment #{appointment.id}</p>
              <h3 className="text-lg font-semibold text-[#5F2F47]">{appointmentTypeLabel(appointment.type)}</h3>
            </div>
            <StatusBadge status={appointment.status} />
          </div>
          <div className="space-y-2 text-sm">
            <p>
              <span className="font-medium">Date:</span> {format(new Date(appointment.date!), "PPP p")}
            </p>
            <p>
              <span className="font-medium">Pet:</span> {petName}
            </p>
            <p className="line-clamp-2 text-[#70485F]/80">{appointment.notes?.trim() || "No additional notes."}</p>
          </div>
          <div className="mt-4 text-sm font-medium text-[#B35C84]">View details →</div>
        </CardContent>
      </Card>
    </Link>
  );
}

type EditPetDraft = Pick<
  Pet,
  "id" | "name" | "species" | "breed" | "age" | "gender" | "size" | "description" | "location" | "healthDetails" | "status" | "imageUrl"
>;

export default function ProfilePage() {
  const search = useSearch();
  const tabParam = new URLSearchParams(search).get("tab");
  const allowedTabs = new Set([
    "my-profile",
    "my-pets",
    "settings",
    "appointment-history",
    "adoption",
  ]);
  const initialTab = tabParam && allowedTabs.has(tabParam) ? tabParam : "my-profile";

  const { user, logoutMutation } = useAuth();
  const { toast } = useToast();
  const [editPet, setEditPet] = useState<EditPetDraft | null>(null);
  const [editPetImageFile, setEditPetImageFile] = useState<File | null>(null);
  const [editPetImagePreview, setEditPetImagePreview] = useState<string>("");
  const [profileDraft, setProfileDraft] = useState<{ name: string; phone: string; location: string }>({
    name: "",
    phone: "",
    location: "",
  });

  const { data: myPets = [] } = useQuery<Pet[]>({
    queryKey: ["/api/me/pets"],
    enabled: !!user,
  });

  const { data: allPets = [] } = useQuery<Pet[]>({
    queryKey: ["/api/pets"],
    enabled: !!user,
  });

  const { data: appointments = [] } = useQuery<Appointment[]>({
    queryKey: ["/api/appointments"],
    enabled: !!user,
  });

  const { data: adoptionApplications = [] } = useQuery<AdoptionApplication[]>({
    queryKey: ["/api/adoption-applications"],
    enabled: !!user,
  });

  const petById = useMemo(() => new Map(myPets.map((p) => [p.id, p])), [myPets]);
  const allPetById = useMemo(() => new Map(allPets.map((p) => [p.id, p])), [allPets]);
  const appointmentHistory = useMemo(
    () =>
      [...appointments].sort(
        (a, b) => new Date(a.date!).getTime() - new Date(b.date!).getTime(),
      ),
    [appointments],
  );
  const now = Date.now();
  // A cancelled visit is history even if its date is still ahead.
  const isUpcoming = (a: Appointment) => new Date(a.date!).getTime() >= now && a.status !== "cancelled";
  const upcomingAppointments = useMemo(
    () => appointmentHistory.filter(isUpcoming),
    [appointmentHistory, now],
  );
  const pastAppointments = useMemo(
    () =>
      appointmentHistory
        .filter((a) => !isUpcoming(a))
        .sort((a, b) => new Date(b.date!).getTime() - new Date(a.date!).getTime()),
    [appointmentHistory, now],
  );
  const petNameFor = (petId?: number | null) =>
    petId ? allPetById.get(petId)?.name ?? `Pet #${petId}` : "None selected";

  // Every application, newest first — pending ones are the ones people check on.
  const sortedApplications = useMemo(
    () =>
      [...adoptionApplications].sort(
        (a, b) =>
          new Date(b.applicationDate ?? 0).getTime() - new Date(a.applicationDate ?? 0).getTime(),
      ),
    [adoptionApplications],
  );

  // Pets this user listed that have since found (or are finding) a home.
  const rehomedPets = useMemo(
    () => myPets.filter((p) => ["adopted", "pending"].includes(p.status ?? "available")),
    [myPets],
  );

  const updateProfileMutation = useMutation({
    mutationFn: async (data: { name: string; phone: string; location: string }) => {
      const res = await apiRequest("PATCH", "/api/user", {
        name: data.name,
        phone: data.phone?.trim() ? data.phone.trim() : null,
        location: data.location?.trim() ? data.location.trim() : null,
      });
      return res.json();
    },
    onSuccess: (nextUser) => {
      queryClient.setQueryData(["/api/user"], nextUser);
      toast({ title: "Profile updated", description: "Your profile details were saved." });
    },
    onError: (error: Error) => {
      toast({ title: "Update failed", description: error.message, variant: "destructive" });
    },
  });

  useEffect(() => {
    if (!user) return;
    setProfileDraft({
      name: user.name ?? "",
      phone: ((user as any).phone ?? "") as string,
      location: ((user as any).location ?? "") as string,
    });
  }, [user?.id]);

  const deletePetMutation = useMutation({
    mutationFn: async (petId: number) => {
      await apiRequest("DELETE", `/api/pets/${petId}`);
    },
    onSuccess: () => {
      toast({ title: "Pet deleted", description: "Your listing has been removed." });
      queryClient.invalidateQueries({ queryKey: ["/api/me/pets"] });
      invalidatePetsQueries(queryClient);
    },
    onError: (error: Error) => {
      toast({ title: "Delete failed", description: error.message, variant: "destructive" });
    },
  });

  const updatePetMutation = useMutation({
    mutationFn: async (draft: EditPetDraft) => {
      let imageUrl = draft.imageUrl;
      if (editPetImageFile) {
        const fd = new FormData();
        fd.append("file", editPetImageFile);
        const uploadRes = await fetch("/api/uploads/pet-image", {
          method: "POST",
          body: fd,
          credentials: "include",
        });
        if (!uploadRes.ok) throw await toApiError(uploadRes, "Failed to upload image");
        const uploaded = (await uploadRes.json()) as { url: string };
        imageUrl = uploaded.url;
      }

      const res = await apiRequest("PUT", `/api/pets/${draft.id}`, {
        ...draft,
        imageUrl,
      });
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Pet updated", description: "Your listing changes were saved." });
      setEditPet(null);
      setEditPetImageFile(null);
      setEditPetImagePreview("");
      queryClient.invalidateQueries({ queryKey: ["/api/me/pets"] });
      invalidatePetsQueries(queryClient);
    },
    onError: (error: Error) => {
      toast({ title: "Update failed", description: error.message, variant: "destructive" });
    },
  });

  // ProtectedRoute already redirects if unauthenticated, but we must still return an element for typing.
  if (!user) {
    return (
      <>
        <main className="min-h-screen bg-neutral-100 py-10">
          <ProfileSkeleton />
        </main>
      </>
    );
  }

  return (
    <>
      <Helmet>
        <title>My Profile - Biral Bari</title>
        <meta name="description" content="Manage your Biral Bari profile, pets, and history." />
      </Helmet>


      <main className="min-h-screen bg-neutral-100 py-10">
        <div className="container mx-auto px-4">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold">My Profile</h1>
              <p className="text-neutral-600 mt-1">
                Welcome, <span className="font-medium">{user.name}</span>
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/pets/register">
                <Button className="bg-[#4A6FA5] hover:bg-[#3A5A87]">
                  <PawPrint className="h-4 w-4 mr-2" />
                  Register / List your pets
                </Button>
              </Link>
              <Link href="/appointments">
                <Button variant="outline">
                  <Calendar className="h-4 w-4 mr-2" />
                  Book Appointment
                </Button>
              </Link>
            </div>
          </div>

          <Tabs defaultValue={initialTab}>
            {/* A centred pill rather than a full-width strip. The pill itself is
                centred (mx-auto); its contents start at the left, because
                justify-center on an overflowing row pushes the first tabs off the
                left edge where they can't be scrolled back into view. */}
            <div className="mb-6">
              <TabsList className="mx-auto flex w-max max-w-full justify-start">
                <TabsTrigger value="my-profile" className="whitespace-nowrap">My Profile</TabsTrigger>
                <TabsTrigger value="my-pets" className="whitespace-nowrap">
                My Pets
                <span className="ml-2 text-xs bg-[#4A6FA5] text-white rounded-full px-2 py-0.5">
                  {myPets.length}
                </span>
              </TabsTrigger>
              <TabsTrigger value="settings" className="flex items-center gap-2 whitespace-nowrap">
                <Settings className="h-4 w-4" />
                Settings
              </TabsTrigger>
              <TabsTrigger value="appointment-history" className="whitespace-nowrap">
                Appointment History
                <span className="ml-2 text-xs bg-[#4A6FA5] text-white rounded-full px-2 py-0.5">
                  {appointmentHistory.length}
                </span>
              </TabsTrigger>
              <TabsTrigger value="adoption" className="whitespace-nowrap">Adoption</TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="my-profile">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <User className="h-5 w-5 text-[#4A6FA5]" />
                    My Profile
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="rounded-lg border bg-white p-4">
                      <div className="text-sm text-neutral-500">Name</div>
                      <div className="font-medium">{user.name}</div>
                    </div>
                    <div className="rounded-lg border bg-white p-4">
                      <div className="text-sm text-neutral-500">Email</div>
                      <div className="font-medium">{user.email}</div>
                    </div>
                    <div className="rounded-lg border bg-white p-4">
                      <div className="text-sm text-neutral-500">Username</div>
                      <div className="font-medium">{user.username}</div>
                    </div>
                    <div className="rounded-lg border bg-white p-4">
                      <div className="text-sm text-neutral-500">Member since</div>
                      <div className="font-medium">{(user as any).createdAt ? format(new Date((user as any).createdAt), "PPP") : "—"}</div>
                    </div>
                    <div className="rounded-lg border bg-white p-4 flex items-start gap-3">
                      <Phone className="h-5 w-5 text-neutral-600 mt-0.5" />
                      <div>
                        <div className="text-sm text-neutral-500">Phone</div>
                        <div className="font-medium">{(user as any).phone ?? "—"}</div>
                      </div>
                    </div>
                    <div className="rounded-lg border bg-white p-4 flex items-start gap-3">
                      <MapPin className="h-5 w-5 text-neutral-600 mt-0.5" />
                      <div>
                        <div className="text-sm text-neutral-500">Location</div>
                        <div className="font-medium">{(user as any).location ?? "—"}</div>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-lg border bg-white p-4">
                    <div className="text-sm font-medium mb-3">Edit Profile</div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <div className="text-sm font-medium mb-1">Name</div>
                        <Input
                          value={profileDraft.name}
                          onChange={(e) => setProfileDraft((p) => ({ ...p, name: e.target.value }))}
                          placeholder="Your name"
                        />
                      </div>
                      <div>
                        <div className="text-sm font-medium mb-1">Phone</div>
                        <Input
                          value={profileDraft.phone}
                          onChange={(e) => setProfileDraft((p) => ({ ...p, phone: e.target.value }))}
                          placeholder="+1 555..."
                        />
                      </div>
                      <div className="md:col-span-2">
                        <div className="text-sm font-medium mb-1">Location</div>
                        <Input
                          value={profileDraft.location}
                          onChange={(e) => setProfileDraft((p) => ({ ...p, location: e.target.value }))}
                          placeholder="City, Country"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end mt-4">
                      <Button
                        className="bg-[#4A6FA5] hover:bg-[#3A5A87]"
                        disabled={updateProfileMutation.isPending}
                        onClick={() => updateProfileMutation.mutate(profileDraft)}
                      >
                        Save Profile
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="settings">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Settings className="h-5 w-5 text-[#4A6FA5]" />
                    Settings
                  </CardTitle>
                </CardHeader>
                {/* There is nothing to toggle server-side yet, so this is the
                    account panel: sign-in details, shortcuts, and sign out. */}
                <CardContent className="space-y-6">
                  <section aria-labelledby="account-heading">
                    <h3 id="account-heading" className="mb-3 text-sm font-semibold text-foreground">
                      Sign-in details
                    </h3>
                    <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {[
                        ["Email", user.email],
                        ["Username", user.username],
                      ].map(([label, value]) => (
                        <div key={label} className="rounded-lg border bg-white p-4">
                          <dt className="text-sm text-neutral-500">{label}</dt>
                          <dd className="break-all font-medium">{value}</dd>
                        </div>
                      ))}
                    </dl>
                    <p className="mt-2 text-xs text-neutral-500">
                      To change your name, phone or location, use the My Profile tab.
                    </p>
                  </section>

                  <section aria-labelledby="shortcuts-heading">
                    <h3 id="shortcuts-heading" className="mb-3 text-sm font-semibold text-foreground">
                      Shortcuts
                    </h3>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      {[
                        { href: "/payments", label: "My payments & donations" },
                        { href: "/appointments", label: "Book an appointment" },
                        { href: "/pets/register", label: "List a pet for adoption" },
                      ].map((link) => (
                        <Link
                          key={link.href}
                          href={link.href}
                          className="rounded-lg border bg-white p-4 text-sm font-medium text-[#4A6FA5] transition hover:border-[#4A6FA5]/40 hover:shadow-sm"
                        >
                          {link.label} →
                        </Link>
                      ))}
                    </div>
                  </section>

                  <div className="flex items-center justify-between gap-4 rounded-lg border border-red-100 bg-red-50/60 p-4">
                    <div>
                      <p className="font-medium text-foreground">Sign out</p>
                      <p className="text-sm text-neutral-600">End your session on this device.</p>
                    </div>
                    <Button
                      variant="outline"
                      className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
                      disabled={logoutMutation.isPending}
                      onClick={() => logoutMutation.mutate()}
                    >
                      <LogOut className="mr-2 h-4 w-4" />
                      Sign out
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="my-pets">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <PawPrint className="h-5 w-5 text-[#4A6FA5]" />
                    My Pets
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {myPets.length === 0 ? (
                    <div className="text-neutral-600">
                      You haven’t listed any pets yet.{" "}
                      <Link href="/pets/register" className="text-[#4A6FA5] underline">
                        Register / List your pets
                      </Link>
                      .
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Pet</TableHead>
                          <TableHead className="hidden sm:table-cell">Status</TableHead>
                          <TableHead className="hidden md:table-cell">Location</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {myPets.map((p) => (
                          <TableRow key={p.id}>
                            <TableCell>
                              <div className="flex items-center gap-3">
                                <span className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded bg-primary/10">
                                  <PawPrint className="h-4 w-4 text-primary/40" aria-hidden="true" />
                                  <img
                                    src={p.imageUrl}
                                    alt={p.name}
                                    onError={(e) => { e.currentTarget.style.visibility = "hidden"; }}
                                    className="absolute inset-0 h-full w-full object-cover"
                                  />
                                </span>
                                <div className="min-w-0">
                                  <Link href={`/pets/${p.id}`} className="font-medium text-[#4A6FA5] underline">
                                    {p.name}
                                  </Link>
                                  <div className="truncate text-xs text-neutral-600">{p.breed}</div>
                                  <Badge className="mt-1 bg-[#6B8DB9] text-white sm:hidden">{p.status}</Badge>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell className="hidden sm:table-cell">
                              <Badge className="bg-[#6B8DB9] text-white">{p.status}</Badge>
                            </TableCell>
                            <TableCell className="hidden md:table-cell">{p.location}</TableCell>
                            <TableCell className="text-right">
                              <div className="inline-flex gap-2">
                                <Dialog
                                  open={!!editPet && editPet.id === p.id}
                                  onOpenChange={(open) => {
                                    if (!open) {
                                      setEditPet(null);
                                      setEditPetImageFile(null);
                                      setEditPetImagePreview("");
                                    }
                                  }}
                                >
                                  <DialogTrigger asChild>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => {
                                        setEditPet({
                                          id: p.id,
                                          name: p.name,
                                          species: p.species,
                                          breed: p.breed,
                                          age: p.age,
                                          gender: p.gender,
                                          size: p.size,
                                          description: p.description,
                                          location: p.location,
                                          healthDetails: p.healthDetails,
                                          status: p.status,
                                          imageUrl: p.imageUrl,
                                        });
                                      }}
                                    >
                                      <Pencil className="h-4 w-4 sm:mr-1" aria-hidden="true" />
                                      <span className="sr-only sm:not-sr-only">Edit</span>
                                    </Button>
                                  </DialogTrigger>
                                  <DialogContent className="max-w-2xl">
                                    <DialogHeader>
                                      <DialogTitle>Edit Pet</DialogTitle>
                                      <DialogDescription>Update your listing details.</DialogDescription>
                                    </DialogHeader>
                                    {editPet ? (
                                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-2">
                                        <div className="space-y-2">
                                          <div className="text-sm font-medium">Name</div>
                                          <Input value={editPet.name} onChange={(e) => setEditPet({ ...editPet, name: e.target.value })} />
                                        </div>
                                        <div className="space-y-2">
                                          <div className="text-sm font-medium">Status</div>
                                          <Input value={editPet.status ?? "available"} onChange={(e) => setEditPet({ ...editPet, status: e.target.value as any })} />
                                        </div>
                                        <div className="space-y-2 md:col-span-2">
                                          <div className="text-sm font-medium">Location</div>
                                          <Input value={editPet.location} onChange={(e) => setEditPet({ ...editPet, location: e.target.value })} />
                                        </div>
                                        <div className="space-y-2 md:col-span-2">
                                          <div className="text-sm font-medium">Description</div>
                                          <Textarea value={editPet.description} onChange={(e) => setEditPet({ ...editPet, description: e.target.value })} />
                                        </div>
                                        <div className="space-y-2 md:col-span-2">
                                          <div className="text-sm font-medium">Pet Image</div>
                                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <Input
                                              type="file"
                                              accept="image/*"
                                              onChange={(e) => {
                                                const f = e.target.files?.[0] ?? null;
                                                setEditPetImageFile(f);
                                                if (f) setEditPetImagePreview(URL.createObjectURL(f));
                                                else setEditPetImagePreview("");
                                              }}
                                            />
                                            <div className="rounded-lg border bg-white overflow-hidden min-h-[120px] flex items-center justify-center">
                                              <img
                                                src={editPetImagePreview || editPet.imageUrl}
                                                alt="Preview"
                                                className="w-full h-32 object-cover"
                                              />
                                            </div>
                                          </div>
                                        </div>
                                      </div>
                                    ) : null}
                                    <DialogFooter>
                                      <Button
                                        variant="outline"
                                        onClick={() => {
                                          setEditPet(null);
                                          setEditPetImageFile(null);
                                          setEditPetImagePreview("");
                                        }}
                                      >
                                        Cancel
                                      </Button>
                                      <Button
                                        className="bg-[#4A6FA5] hover:bg-[#3A5A87]"
                                        disabled={!editPet || updatePetMutation.isPending}
                                        onClick={() => editPet && updatePetMutation.mutate(editPet)}
                                      >
                                        Save Changes
                                      </Button>
                                    </DialogFooter>
                                  </DialogContent>
                                </Dialog>

                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <Button variant="destructive" size="sm">
                                      <Trash2 className="h-4 w-4 sm:mr-1" aria-hidden="true" />
                                      <span className="sr-only sm:not-sr-only">Delete</span>
                                    </Button>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent>
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>Delete this pet listing?</AlertDialogTitle>
                                      <AlertDialogDescription>
                                        This action cannot be undone.
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                                      <AlertDialogAction
                                        onClick={() => deletePetMutation.mutate(p.id)}
                                      >
                                        Delete
                                      </AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                      </Table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="appointment-history">
              <Card className="bg-gradient-to-br from-[#FFF9F4] via-[#FFEFF6] to-[#FDE6F0] border-[#F3D7E6] text-[#70485F] shadow-xl overflow-hidden">
                <CardHeader className="pb-4 border-b border-white/60">
                  <CardTitle className="flex items-center gap-2 text-[#6F3450] tracking-tight">
                    <Calendar className="h-5 w-5 text-[#A05B7A]" />
                    Appointment History
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Tabs defaultValue="upcoming" className="space-y-4">
                    <div className="overflow-x-auto">
                      <TabsList className="grid h-auto w-full grid-cols-2 rounded-2xl border border-[#F1DCE7] bg-white/80 p-1 backdrop-blur-sm sm:inline-flex sm:w-max">
                      <TabsTrigger value="upcoming" className="rounded-xl px-4 py-2 data-[state=active]:bg-[#C97A9E] data-[state=active]:text-white data-[state=active]:shadow-sm">
                        Upcoming<span className="hidden sm:inline">&nbsp;Appointments</span>
                        <span className="ml-2 text-xs bg-white/75 text-[#845069] rounded-full px-2 py-0.5">
                          {upcomingAppointments.length}
                        </span>
                      </TabsTrigger>
                      <TabsTrigger value="past" className="rounded-xl px-4 py-2 data-[state=active]:bg-[#C97A9E] data-[state=active]:text-white data-[state=active]:shadow-sm">
                        Past<span className="hidden sm:inline">&nbsp;Appointments</span>
                        <span className="ml-2 text-xs bg-white/75 text-[#845069] rounded-full px-2 py-0.5">
                          {pastAppointments.length}
                        </span>
                      </TabsTrigger>
                    </TabsList>
                  </div>

                    <TabsContent value="upcoming">
                      {upcomingAppointments.length === 0 ? (
                        <EmptyState message="No upcoming appointments." href="/appointments" action="Book a visit" />
                      ) : (
                        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                          {upcomingAppointments.map((a) => (
                            <AppointmentCard key={a.id} appointment={a} petName={petNameFor(a.petId)} />
                          ))}
                        </div>
                      )}
                    </TabsContent>

                    <TabsContent value="past">
                      {pastAppointments.length === 0 ? (
                        <EmptyState message="No past appointments yet." href="/appointments" action="Book your first visit" />
                      ) : (
                        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                          {pastAppointments.map((a) => (
                            <AppointmentCard key={a.id} appointment={a} petName={petNameFor(a.petId)} />
                          ))}
                        </div>
                      )}
                    </TabsContent>
                  </Tabs>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="adoption">
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Heart className="h-5 w-5 text-[#4A6FA5]" />
                      Your Adoption Applications
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {sortedApplications.length === 0 ? (
                      <EmptyState message="You haven't applied to adopt yet." href="/pets" action="Meet the cats" />
                    ) : (
                      <ul className="divide-y rounded-lg border bg-white">
                        {sortedApplications.map((a) => (
                          <li key={a.id} className="flex items-center justify-between gap-4 p-4">
                            <div className="min-w-0">
                              <Link href={`/pets/${a.petId}`} className="block truncate font-medium text-[#4A6FA5] hover:underline">
                                {petNameFor(a.petId)}
                              </Link>
                              <p className="text-xs text-neutral-500">
                                Application #{a.id}
                                {a.applicationDate ? ` · ${format(new Date(a.applicationDate), "PPP")}` : ""}
                              </p>
                            </div>
                            <StatusBadge status={a.status} />
                          </li>
                        ))}
                      </ul>
                    )}
                  </CardContent>
                </Card>
            
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <PawPrint className="h-5 w-5 text-[#4A6FA5]" />
                      Pets You've Rehomed
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {rehomedPets.length === 0 ? (
                      <EmptyState
                        message="None of your listed pets has been adopted yet."
                        href="/pets/register"
                        action="List a pet"
                      />
                    ) : (
                      <ul className="divide-y rounded-lg border bg-white">
                        {rehomedPets.map((p) => (
                          <li key={p.id} className="flex items-center justify-between gap-4 p-4">
                            <Link href={`/pets/${p.id}`} className="truncate font-medium text-[#4A6FA5] hover:underline">
                              {p.name}
                            </Link>
                            <StatusBadge status={p.status} />
                          </li>
                        ))}
                      </ul>
                    )}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </main>

    </>
  );
}

