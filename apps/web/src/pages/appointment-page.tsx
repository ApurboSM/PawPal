import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import type { Appointment, Pet } from "@pawpal/shared/schema";
import { Helmet } from "react-helmet";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardFooter, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogFooter, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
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
import { 
  Form, 
  FormControl, 
  FormField, 
  FormItem, 
  FormLabel, 
  FormMessage 
} from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Calendar as CalendarIcon,
  Clock,
  Info,
  CheckCircle2,
  XCircle,
  ClipboardList,
  MapPin,
  Navigation,
  ExternalLink
} from "lucide-react";
import {
  LocationPickerFields,
  emptyLocation,
} from "@/components/forms/location-picker-fields";
import { LocationMapView } from "@/components/map/location-map-view";
import { formatLocation, googleDirectionsUrl, googleMapsUrl, toCoords } from "@/lib/maps";
import { Skeleton } from "@/components/ui/skeleton";
import { ListRowsSkeleton } from "@/components/skeletons/page-skeletons";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { format, addDays, isBefore, startOfDay } from "date-fns";

// Form schema for appointment booking
const locationSchema = z.object({
  country: z.string().min(1, "Select a country"),
  countryCode: z.string().min(1, "Select a country"),
  state: z.string().min(1, "Select a state or division"),
  stateCode: z.string().min(1, "Select a state or division"),
  city: z.string().min(1, "Select a city"),
  address: z.string().trim().min(5, "Write your address"),
  lat: z.string().min(1, "Pin the exact spot on the map"),
  lng: z.string().min(1, "Pin the exact spot on the map"),
});

const appointmentSchema = z.object({
  petId: z.number().nullable(),
  type: z.string({
    required_error: "Please select an appointment type",
  }),
  date: z.date({
    required_error: "Please select a date",
  }),
  time: z
    .string()
    .regex(/^([01][0-9]|2[0-3]):[0-5][0-9]$/, "Please select a valid time"),
  notes: z.string().optional(),
  location: locationSchema,
});

type AppointmentFormValues = z.infer<typeof appointmentSchema>;

export default function AppointmentPage() {
  const { toast } = useToast();
  const { user } = useAuth();
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  
  // Fetch user's appointments
  const { 
    data: appointments, 
    isLoading: isAppointmentsLoading,
    refetch: refetchAppointments
  } = useQuery<Appointment[]>({
    queryKey: ["/api/appointments"],
  });
  
  // Fetch available pets
  const { 
    data: pets, 
    isLoading: isPetsLoading 
  } = useQuery<Pet[]>({
    queryKey: ["/api/pets?status=available"],
  });
  
  // Initialize form
  const form = useForm<AppointmentFormValues>({
    resolver: zodResolver(appointmentSchema),
    defaultValues: {
      petId: null,
      type: "",
      date: undefined,
      time: "09:00",
      notes: "",
      location: emptyLocation,
    },
  });
  
  // Create appointment mutation
  const createAppointmentMutation = useMutation({
    mutationFn: async ({ location, time, ...data }: AppointmentFormValues) => {
      const response = await apiRequest("POST", "/api/appointments", {
        ...data,
        // The nested location the form works with, flattened onto the columns
        // the appointment row actually has.
        locationCountry: location.country,
        locationCountryCode: location.countryCode,
        locationState: location.state,
        locationStateCode: location.stateCode,
        locationCity: location.city,
        locationAddress: location.address.trim(),
        locationLat: location.lat,
        locationLng: location.lng,
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Appointment Scheduled",
        description: "Your appointment has been successfully scheduled.",
      });
      form.reset();
      queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
      refetchAppointments();
    },
    onError: (error) => {
      toast({
        title: "Failed to Schedule Appointment",
        description: error.message,
        variant: "destructive",
      });
    },
  });
  
  // Delete appointment mutation
  const deleteAppointmentMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/appointments/${id}`);
    },
    onSuccess: () => {
      toast({
        title: "Appointment Cancelled",
        description: "Your appointment has been successfully cancelled.",
      });
      setSelectedAppointment(null);
      setDeleteDialogOpen(false);
      refetchAppointments();
    },
    onError: (error) => {
      toast({
        title: "Failed to Cancel Appointment",
        description: error.message,
        variant: "destructive",
      });
    },
  });
  
  // Handle form submission
  const onSubmit = (data: AppointmentFormValues) => {
    const [hours, minutes] = data.time.split(":").map((v) => Number(v));
    const dateTime = new Date(data.date);
    dateTime.setHours(hours, minutes, 0, 0);

    createAppointmentMutation.mutate({
      ...data,
      date: dateTime,
    });
  };
  
  // Handle appointment deletion
  const handleDeleteAppointment = () => {
    if (selectedAppointment) {
      deleteAppointmentMutation.mutate(selectedAppointment.id);
    }
  };
  
  // Format appointment date
  const formatAppointmentDate = (date: Date) => {
    return format(new Date(date), "PPP 'at' p");
  };

  const hourDial = Array.from({ length: 12 }, (_, i) => ({
    value: String(i + 1).padStart(2, "0"),
    angle: i * 30 - 90,
  }));
  const minuteDial = Array.from({ length: 12 }, (_, i) => ({
    value: String(i * 5).padStart(2, "0"),
    angle: i * 30 - 90,
  }));

  const parseTimeParts = (value?: string) => {
    if (!value) {
      return { hour: "09", minute: "00", period: "AM" };
    }
    const [h, m] = value.split(":");
    const hour24 = Number(h);
    const period = hour24 >= 12 ? "PM" : "AM";
    const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
    return {
      hour: String(hour12).padStart(2, "0"),
      minute: m ?? "00",
      period,
    };
  };

  const to24Hour = (hour: string, minute: string, period: string) => {
    let h = Number(hour) % 12;
    if (period === "PM") h += 12;
    return `${String(h).padStart(2, "0")}:${minute}`;
  };
  
  // Get pet name by ID
  const getPetName = (petId: number | null) => {
    if (!petId || !pets) return "N/A";
    const pet = pets.find(p => p.id === petId);
    return pet ? pet.name : "N/A";
  };
  
  return (
    <>
      <Helmet>
        <title>Book an Appointment - Biral Bari</title>
        <meta name="description" content="Schedule a visit or veterinary appointment for your pet. Book meet & greets, vet check-ups, or grooming services at Biral Bari." />
      </Helmet>
      
      
      <main className="min-h-screen bg-neutral-100 py-12">
        <div className="container mx-auto px-4">
          <h1 className="text-3xl font-bold mb-2">Appointments</h1>
          <p className="text-lg text-neutral-600 mb-8">
            Schedule a visit or veterinary service for your pets.
          </p>
          
          <Tabs defaultValue="book">
            <div className="mb-8 overflow-x-auto">
              <TabsList className="min-w-max">
                <TabsTrigger value="book" className="whitespace-nowrap">Book Appointment</TabsTrigger>
                <TabsTrigger value="upcoming" className="whitespace-nowrap">
                Upcoming Appointments
                {appointments && appointments.length > 0 && (
                  <span className="ml-2 bg-[#4A6FA5] text-white text-xs rounded-full px-2 py-0.5">
                    {appointments.length}
                  </span>
                )}
                </TabsTrigger>
              </TabsList>
            </div>
            
            <TabsContent value="book">
              {/* The form runs full width: the location step pairs a column of
                  dropdowns with a map, which needs the room. */}
              <div className="grid grid-cols-1 gap-8">
                {/* Appointment Booking Form */}
                <Card>
                  <CardHeader>
                    <CardTitle>Book an Appointment</CardTitle>
                    <CardDescription>
                      Fill out the form below to schedule your appointment.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Form {...form}>
                      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                        {/* Appointment Type */}
                        <FormField
                          control={form.control}
                          name="type"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Appointment Type</FormLabel>
                              <Select 
                                onValueChange={field.onChange} 
                                defaultValue={field.value}
                              >
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select appointment type" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="meet_and_greet">Meet & Greet</SelectItem>
                                  <SelectItem value="veterinary_care">Veterinary Care</SelectItem>
                                  <SelectItem value="grooming">Grooming Services</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        {/* Pet Selection */}
                        <FormField
                          control={form.control}
                          name="petId"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>
                                Pet (Optional for Meet & Greets)
                              </FormLabel>
                              <Select 
                                onValueChange={(value) => field.onChange(value ? parseInt(value) : null)} 
                                defaultValue={field.value?.toString()}
                              >
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select a pet" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="none">None (For Meet & Greet)</SelectItem>
                                  {isPetsLoading ? (
                                    <SelectItem value="loading" disabled>
                                      <div className="w-full">
                                        <Skeleton className="h-4 w-24" />
                                      </div>
                                    </SelectItem>
                                  ) : pets && pets.length > 0 ? (
                                    pets.map(pet => (
                                      <SelectItem key={pet.id} value={pet.id.toString()}>
                                        {pet.name} ({pet.breed})
                                      </SelectItem>
                                    ))
                                  ) : (
                                    <SelectItem value="no-pets" disabled>
                                      No pets available
                                    </SelectItem>
                                  )}
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        {/* Date + Time Selection. Both pickers are small, fixed-size
                            controls, so the row is capped and centred: left to fill
                            the form's full width they sat as two islands with a third
                            of the card empty beside them. Equal-height cards, each
                            centring its own control, keeps the pair symmetric. */}
                        <div className="mx-auto grid w-full max-w-5xl grid-cols-1 gap-4 lg:grid-cols-2">
                          <FormField
                            control={form.control}
                            name="date"
                            render={({ field }) => (
                              <FormItem className="flex h-full flex-col">
                                <FormLabel>Appointment Date</FormLabel>
                                <div className="flex flex-1 items-center justify-center rounded-md border p-1.5 sm:p-4">
                                  <Calendar
                                    mode="single"
                                    selected={field.value}
                                    onSelect={field.onChange}
                                    disabled={(date) =>
                                      isBefore(date, startOfDay(new Date())) ||
                                      date.getDay() === 0 // Disable Sundays
                                    }
                                    // The month is a flex item, so it sits at its
                                    // content width unless it is told to fill — which
                                    // is what pinned the grid to the left edge.
                                    className="w-full max-w-[20rem] p-0 sm:p-2"
                                    classNames={{
                                      months:
                                        "flex w-full flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0",
                                      month: "w-full space-y-4",
                                    }}
                                    // No initialFocus: that is for calendars inside a
                                    // popover. On this inline form it grabs focus on
                                    // load and scrolls the page past its own heading.
                                  />
                                </div>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name="time"
                            render={({ field }) => {
                              const parts = parseTimeParts(field.value);
                              const updateTime = (next: {
                                hour?: string;
                                minute?: string;
                                period?: string;
                              }) => {
                                const hour = next.hour ?? parts.hour;
                                const minute = next.minute ?? parts.minute;
                                const period = next.period ?? parts.period;
                                field.onChange(to24Hour(hour, minute, period));
                              };

                              return (
                                <FormItem className="flex h-full flex-col">
                                  <FormLabel>Appointment Time</FormLabel>
                                  <div className="flex flex-1 flex-col rounded-md border p-3 sm:p-4">
                                    <div className="flex items-center justify-between mb-4">
                                      <div className="flex items-center gap-2 text-sm text-neutral-600">
                                        <Clock className="h-4 w-4" />
                                        Select time
                                      </div>
                                      <div className="flex items-center gap-2">
                                        <button
                                          type="button"
                                          className={`min-h-[36px] px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                                            parts.period === "AM"
                                              ? "bg-[#4A6FA5] text-white"
                                              : "bg-neutral-100 text-neutral-600"
                                          }`}
                                          onClick={() => updateTime({ period: "AM" })}
                                        >
                                          AM
                                        </button>
                                        <button
                                          type="button"
                                          className={`min-h-[36px] px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                                            parts.period === "PM"
                                              ? "bg-[#4A6FA5] text-white"
                                              : "bg-neutral-100 text-neutral-600"
                                          }`}
                                          onClick={() => updateTime({ period: "PM" })}
                                        >
                                          PM
                                        </button>
                                      </div>
                                    </div>

                                    {/* Takes the slack when this card is stretched to
                                        match a taller calendar, so the dial stays
                                        centred instead of leaving a gap under it. */}
                                    <div className="flex flex-1 items-center justify-center">
                                      <div className="relative h-48 w-48 sm:h-56 sm:w-56">
                                        <div className="absolute inset-0 rounded-full border border-neutral-200 bg-white shadow-sm"></div>
                                        <div className="absolute inset-4 rounded-full border border-neutral-100 bg-gradient-to-br from-neutral-50 to-white"></div>

                                        {hourDial.map((hour) => (
                                          <button
                                            key={`hour-${hour.value}`}
                                            type="button"
                                            className={`absolute left-1/2 top-1/2 h-8 w-8 sm:h-9 sm:w-9 -translate-x-1/2 -translate-y-1/2 rounded-full text-[11px] sm:text-xs font-semibold transition ${
                                              parts.hour === hour.value
                                                ? "bg-[#4A6FA5] text-white shadow"
                                                : "bg-white text-neutral-600 hover:bg-neutral-100"
                                            }`}
                                            style={{
                                              transform: `translate(-50%, -50%) rotate(${hour.angle}deg) translate(76px) rotate(${-hour.angle}deg)`,
                                            }}
                                            onClick={() => updateTime({ hour: hour.value })}
                                          >
                                            {hour.value}
                                          </button>
                                        ))}

                                        {minuteDial.map((minute) => (
                                          <button
                                            key={`minute-${minute.value}`}
                                            type="button"
                                            className={`absolute left-1/2 top-1/2 h-7 w-7 sm:h-8 sm:w-8 -translate-x-1/2 -translate-y-1/2 rounded-full text-[10px] sm:text-[11px] font-semibold transition ${
                                              parts.minute === minute.value
                                                ? "bg-[#FF6B98] text-white shadow"
                                                : "bg-white text-neutral-500 hover:bg-neutral-100"
                                            }`}
                                            style={{
                                              transform: `translate(-50%, -50%) rotate(${minute.angle}deg) translate(44px) rotate(${-minute.angle}deg)`,
                                            }}
                                            onClick={() => updateTime({ minute: minute.value })}
                                          >
                                            {minute.value}
                                          </button>
                                        ))}

                                        <div className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#4A6FA5]"></div>
                                      </div>
                                    </div>

                                    <div className="mt-4 flex items-center justify-center gap-2 text-sm font-semibold text-neutral-700">
                                      <span className="rounded-full bg-[#4A6FA5]/10 px-3 py-1">
                                        {parts.hour}:{parts.minute}
                                      </span>
                                      <span className="rounded-full bg-[#FF6B98]/10 px-3 py-1">
                                        {parts.period}
                                      </span>
                                    </div>
                                  </div>
                                  <FormMessage />
                                </FormItem>
                              );
                            }}
                          />
                        </div>
                        
                        {/* Location: dropdowns + interactive map */}
                        <FormField
                          control={form.control}
                          name="location"
                          render={({ field, fieldState }) => (
                            <FormItem>
                              <div className="mb-3 border-t pt-6">
                                <FormLabel className="flex items-center gap-2 text-base font-semibold">
                                  <MapPin className="h-4 w-4 text-[#FF6B98]" />
                                  Appointment Location
                                </FormLabel>
                                <p className="mt-1 text-sm text-neutral-600">
                                  Pick the area, write the address, then pin the exact spot. Whoever
                                  you are meeting can open that pin in Google Maps or get directions
                                  from wherever they are.
                                </p>
                              </div>
                              <FormControl>
                                <LocationPickerFields
                                  value={field.value}
                                  onChange={field.onChange}
                                  errors={{
                                    countryCode: (fieldState.error as any)?.countryCode?.message,
                                    stateCode: (fieldState.error as any)?.stateCode?.message,
                                    city: (fieldState.error as any)?.city?.message,
                                    address: (fieldState.error as any)?.address?.message,
                                    lat: (fieldState.error as any)?.lat?.message,
                                    lng: (fieldState.error as any)?.lng?.message,
                                  }}
                                />
                              </FormControl>
                            </FormItem>
                          )}
                        />

                        {/* Additional Notes */}
                        <FormField
                          control={form.control}
                          name="notes"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Additional Notes (Optional)</FormLabel>
                              <FormControl>
                                <Textarea
                                  placeholder="Please include any specific concerns or questions you have for your appointment."
                                  className="resize-none min-h-[100px]"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <Button 
                          type="submit"
                          className="w-full bg-[#4A6FA5] hover:bg-[#3A5A87]"
                          disabled={createAppointmentMutation.isPending}
                        >
                          {createAppointmentMutation.isPending ? (
                            <Skeleton className="h-4 w-20" />
                          ) : (
                            'Schedule Appointment'
                          )}
                        </Button>
                      </form>
                    </Form>
                  </CardContent>
                </Card>
                
                {/* Appointment Information */}
                <div className="grid gap-6 lg:grid-cols-2">
                  {/* Service Types */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Our Services</CardTitle>
                      <CardDescription>
                        Learn more about the different appointment types we offer.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-2">
                        <h3 className="text-lg font-semibold flex items-center text-[#4A6FA5]">
                          <span className="bg-[#4A6FA5] text-white p-1 rounded-full mr-2">
                            <CalendarIcon className="h-4 w-4" />
                          </span>
                          Meet & Greet
                        </h3>
                        <p className="text-neutral-600 pl-8">
                          Schedule a time to meet and interact with a pet you're interested in adopting. Our staff will be available to answer any questions about the pet's personality and needs.
                        </p>
                      </div>
                      
                      <div className="space-y-2">
                        <h3 className="text-lg font-semibold flex items-center text-[#4A6FA5]">
                          <span className="bg-[#4A6FA5] text-white p-1 rounded-full mr-2">
                            <Stethoscope className="h-4 w-4" />
                          </span>
                          Veterinary Care
                        </h3>
                        <p className="text-neutral-600 pl-8">
                          Book routine check-ups, vaccinations, or other medical services for your pets. Our experienced veterinarians provide comprehensive care for all kinds of pets.
                        </p>
                      </div>
                      
                      <div className="space-y-2">
                        <h3 className="text-lg font-semibold flex items-center text-[#4A6FA5]">
                          <span className="bg-[#4A6FA5] text-white p-1 rounded-full mr-2">
                            <Scissors className="h-4 w-4" />
                          </span>
                          Grooming Services
                        </h3>
                        <p className="text-neutral-600 pl-8">
                          Schedule grooming appointments to keep your pets clean and comfortable. Our professional groomers offer baths, haircuts, nail trims, and more.
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                  
                  {/* FAQ */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Frequently Asked Questions</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <h3 className="font-semibold mb-1">How long do appointments typically last?</h3>
                        <p className="text-neutral-600 text-sm">
                          Meet & Greets typically last 30-45 minutes, veterinary appointments 30 minutes, and grooming services vary based on the pet and services needed.
                        </p>
                      </div>
                      
                      <div>
                        <h3 className="font-semibold mb-1">What should I bring to my appointment?</h3>
                        <p className="text-neutral-600 text-sm">
                          For veterinary or grooming appointments, bring your pet's medical records if available. For meet & greets, bring any family members who will be part of the adoption decision.
                        </p>
                      </div>
                      
                      <div>
                        <h3 className="font-semibold mb-1">Can I reschedule my appointment?</h3>
                        <p className="text-neutral-600 text-sm">
                          Yes, you can reschedule by cancelling your current appointment and booking a new one. Please try to give at least 24 hours notice.
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </TabsContent>
            
            <TabsContent value="upcoming">
              <Card>
                <CardHeader>
                  <CardTitle>Your Upcoming Appointments</CardTitle>
                  <CardDescription>
                    View and manage your scheduled appointments.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {isAppointmentsLoading ? (
                    <ListRowsSkeleton rows={4} />
                  ) : appointments && appointments.length > 0 ? (
                    <div className="overflow-x-auto">
                      <Table className="min-w-[760px]">
                      <TableHeader>
                        <TableRow>
                          <TableHead>Type</TableHead>
                          <TableHead>Pet</TableHead>
                          <TableHead>Date & Time</TableHead>
                          <TableHead>Location</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {appointments.map(appointment => (
                          <TableRow key={appointment.id}>
                            <TableCell className="font-medium">
                              {appointment.type === "meet_and_greet" ? (
                                "Meet & Greet"
                              ) : appointment.type === "veterinary_care" ? (
                                "Veterinary Care"
                              ) : (
                                "Grooming Services"
                              )}
                            </TableCell>
                            <TableCell>{getPetName(appointment.petId)}</TableCell>
                            <TableCell>{formatAppointmentDate(appointment.date)}</TableCell>
                            <TableCell className="max-w-[260px]">
                              {toCoords(appointment) ? (
                                <div className="space-y-1">
                                  <p className="truncate text-sm" title={formatLocation(appointment)}>
                                    {formatLocation(appointment)}
                                  </p>
                                  <div className="flex flex-wrap gap-3 text-xs">
                                    <a
                                      className="inline-flex items-center text-[#4A6FA5] hover:underline"
                                      href={googleMapsUrl(toCoords(appointment)!)}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                    >
                                      <ExternalLink className="mr-1 h-3 w-3" />
                                      Google Maps
                                    </a>
                                    <a
                                      className="inline-flex items-center text-[#4A6FA5] hover:underline"
                                      href={googleDirectionsUrl(toCoords(appointment)!)}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                    >
                                      <Navigation className="mr-1 h-3 w-3" />
                                      Directions
                                    </a>
                                  </div>
                                </div>
                              ) : (
                                <span className="text-sm text-neutral-400">Not provided</span>
                              )}
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center">
                                {appointment.status === "scheduled" ? (
                                  <span className="flex items-center text-amber-600">
                                    <Clock className="h-4 w-4 mr-1" />
                                    Scheduled
                                  </span>
                                ) : appointment.status === "completed" ? (
                                  <span className="flex items-center text-green-600">
                                    <CheckCircle2 className="h-4 w-4 mr-1" />
                                    Completed
                                  </span>
                                ) : (
                                  <span className="flex items-center text-red-600">
                                    <XCircle className="h-4 w-4 mr-1" />
                                    Cancelled
                                  </span>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex space-x-2">
                                <Dialog>
                                  <DialogTrigger asChild>
                                    <Button 
                                      variant="outline" 
                                      size="sm"
                                      className="text-[#4A6FA5] border-[#4A6FA5]"
                                    >
                                      <Info className="h-4 w-4 mr-1" />
                                      Details
                                    </Button>
                                  </DialogTrigger>
                                  <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
                                    <DialogHeader>
                                      <DialogTitle>Appointment Details</DialogTitle>
                                    </DialogHeader>
                                    <div className="space-y-4 py-4">
                                      <div className="grid grid-cols-3 gap-4">
                                        <div>
                                          <h4 className="text-sm font-medium text-neutral-500">Type</h4>
                                          <p>
                                            {appointment.type === "meet_and_greet" ? (
                                              "Meet & Greet"
                                            ) : appointment.type === "veterinary_care" ? (
                                              "Veterinary Care"
                                            ) : (
                                              "Grooming Services"
                                            )}
                                          </p>
                                        </div>
                                        <div>
                                          <h4 className="text-sm font-medium text-neutral-500">Pet</h4>
                                          <p>{getPetName(appointment.petId)}</p>
                                        </div>
                                        <div>
                                          <h4 className="text-sm font-medium text-neutral-500">Status</h4>
                                          <p className="capitalize">{appointment.status}</p>
                                        </div>
                                      </div>
                                      <div>
                                        <h4 className="text-sm font-medium text-neutral-500">Date & Time</h4>
                                        <p>{formatAppointmentDate(appointment.date)}</p>
                                      </div>
                                      <div>
                                        <h4 className="text-sm font-medium text-neutral-500">Notes</h4>
                                        <p className="text-sm">{appointment.notes || "No additional notes provided."}</p>
                                      </div>
                                      <div>
                                        <h4 className="mb-2 text-sm font-medium text-neutral-500">Location</h4>
                                        <LocationMapView location={appointment} />
                                      </div>
                                    </div>
                                    <DialogFooter>
                                      <Button variant="outline" onClick={() => {}}>
                                        Close
                                      </Button>
                                    </DialogFooter>
                                  </DialogContent>
                                </Dialog>
                                
                                {appointment.status === "scheduled" && (
                                  <AlertDialog
                                    open={deleteDialogOpen && selectedAppointment?.id === appointment.id}
                                    onOpenChange={(open) => {
                                      if (!open) setSelectedAppointment(null);
                                      setDeleteDialogOpen(open);
                                    }}
                                  >
                                    <AlertDialogTrigger asChild>
                                      <Button 
                                        variant="destructive" 
                                        size="sm"
                                        onClick={() => setSelectedAppointment(appointment)}
                                      >
                                        <XCircle className="h-4 w-4 mr-1" />
                                        Cancel
                                      </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                      <AlertDialogHeader>
                                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                        <AlertDialogDescription>
                                          This will cancel your scheduled appointment. This action cannot be undone.
                                        </AlertDialogDescription>
                                      </AlertDialogHeader>
                                      <AlertDialogFooter>
                                        <AlertDialogCancel>No, keep it</AlertDialogCancel>
                                        <AlertDialogAction
                                          onClick={handleDeleteAppointment}
                                          className="bg-red-500 hover:bg-red-600"
                                        >
                                          {deleteAppointmentMutation.isPending ? (
                                            <Skeleton className="h-4 w-24" />
                                          ) : (
                                            "Yes, cancel appointment"
                                          )}
                                        </AlertDialogAction>
                                      </AlertDialogFooter>
                                    </AlertDialogContent>
                                  </AlertDialog>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                      </Table>
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <ClipboardList className="h-12 w-12 text-neutral-400 mx-auto mb-4" />
                      <h3 className="text-xl font-semibold mb-2">No Appointments</h3>
                      <p className="text-neutral-600 mb-6">
                        You don't have any upcoming appointments scheduled.
                      </p>
                      <Button
                        onClick={() => {
                          const element = document.querySelector('[data-value="book"]') as HTMLElement;
                          if (element) element.click();
                        }}
                        className="bg-[#4A6FA5] hover:bg-[#3A5A87]"
                      >
                        Book an Appointment
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </main>
      
    </>
  );
}

// Custom scissors icon
function Scissors({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="6" cy="6" r="3" />
      <circle cx="6" cy="18" r="3" />
      <path d="M20 4 8.12 15.88" />
      <path d="M14.47 14.48 20 20" />
      <path d="M8.12 8.12 12 12" />
    </svg>
  );
}

// Custom stethoscope icon
function Stethoscope({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M4.5 12.5V6a2.5 2.5 0 0 1 5 0v6.5a5.5 5.5 0 0 0 11 0V9a3 3 0 0 0-3-3h-.5" />
      <circle cx="7" cy="12" r="1" />
      <path d="M7 19v-.5a5.5 5.5 0 0 1 5.5-5.5" />
    </svg>
  );
}
