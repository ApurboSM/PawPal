import { Suspense, lazy, useState } from "react";
import { Link } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Helmet } from "react-helmet";
import { 
  Card, 
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import { 
  Form, 
  FormControl, 
  FormDescription, 
  FormField, 
  FormItem, 
  FormLabel, 
  FormMessage 
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { 
  Select, 
  SelectContent, 
  SelectItem,
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { MapPin, Phone, Facebook, Clock, CheckCircle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { ANIRBAN, BIRAL_BARI_LOCATION } from "@/lib/anirban";

// Leaflet is ~160 KB; load it only once someone reaches this page.
const LocationMapView = lazy(() =>
  import("@/components/map/location-map-view").then((m) => ({ default: m.LocationMapView })),
);

// Form schema
const contactFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Please enter a valid email address"),
  phone: z.string().optional(),
  subject: z.string().min(1, "Subject is required"),
  message: z.string().min(10, "Message must be at least 10 characters"),
});

type ContactFormValues = z.infer<typeof contactFormSchema>;
 
export default function ContactPage() {
  const { toast } = useToast();
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  
  // Initialize form
  const form = useForm<ContactFormValues>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      subject: "",
      message: "",
    },
  });
  
  // Handle form submission
  const onSubmit = async (data: ContactFormValues) => {
    setIsLoading(true);

    try {
      await apiRequest("POST", "/api/contact", {
        ...data,
        phone: data.phone?.trim() ? data.phone.trim() : null,
      });

      setIsSubmitted(true);
      form.reset();

      toast({
        title: "Message Sent",
        description: "Thank you for contacting with us. We'll get back to you soon!",
      });
    } catch (error) {
      toast({
        title: "Message not sent",
        description:
          error instanceof Error ? error.message : "Something went wrong. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>Contact Us - Biral Bari</title>
        <meta name="description" content="Get in touch with Biral Bari for questions about pet adoption, pet care, appointments, or general inquiries. We're here to help with your pet needs." />
      </Helmet>
       
      
      <main className="min-h-screen bg-neutral-100">
        {/* Header */}
        <div className="bg-[#4A6FA5] text-white py-12">
          <div className="container mx-auto px-4">
            <h1 className="text-3xl md:text-4xl font-bold mb-4">Contact Us</h1>
            <p className="text-lg max-w-3xl">
              Have questions about adopting a pet or need assistance with pet care? Our team is here to help. Reach out to us using any of the methods below.
            </p>
          </div>
        </div>
        
        {/* Contact Content */}
        <div className="container mx-auto px-4 py-12">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Contact Information */}
            <div>
              <h2 className="text-2xl font-bold mb-6">Get In Touch</h2>
              
              <div className="space-y-6">
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-start">
                      <div className="flex-shrink-0 bg-[#4A6FA5]/10 p-3 rounded-full mr-4">
                        <MapPin className="h-6 w-6 text-[#4A6FA5]" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-semibold text-lg">Visit Biral Bari</h3>
                        <p className="text-neutral-600 mt-1">
                          {ANIRBAN.addressLines[0]}
                          <br />
                          {ANIRBAN.addressLines[1]}
                        </p>
                        <p className="mt-2 text-sm text-neutral-500">
                          Café on the {ANIRBAN.cafe.floor}, sanctuary on the {ANIRBAN.sanctuary.floor}.
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-start">
                      <div className="flex-shrink-0 bg-[#4A6FA5]/10 p-3 rounded-full mr-4">
                        <Phone className="h-6 w-6 text-[#4A6FA5]" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-semibold text-lg">Call Us</h3>
                        <dl className="mt-1 space-y-1 text-neutral-600">
                          <div>
                            <dt className="inline">{ANIRBAN.trustName}: </dt>
                            <dd className="inline">
                              <a href={ANIRBAN.sanctuary.phoneHref} className="whitespace-nowrap font-medium text-[#4A6FA5] hover:underline">
                                {ANIRBAN.sanctuary.phone}
                              </a>
                            </dd>
                          </div>
                          <div>
                            <dt className="inline">{ANIRBAN.cafe.name}: </dt>
                            <dd className="inline">
                              <a href={ANIRBAN.cafe.phoneHref} className="whitespace-nowrap font-medium text-[#4A6FA5] hover:underline">
                                {ANIRBAN.cafe.phone}
                              </a>
                            </dd>
                          </div>
                        </dl>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-start">
                      <div className="flex-shrink-0 bg-[#4A6FA5]/10 p-3 rounded-full mr-4">
                        <Facebook className="h-6 w-6 text-[#4A6FA5]" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-semibold text-lg">Message Us</h3>
                        <a
                          href={ANIRBAN.cafe.facebook}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1 inline-block break-all font-medium text-[#4A6FA5] hover:underline"
                        >
                          facebook.com{ANIRBAN.cafe.facebookHandle}
                        </a>
                        <a
                          href={ANIRBAN.cafe.instagram}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1 block break-all font-medium text-[#4A6FA5] hover:underline"
                        >
                          instagram.com{ANIRBAN.cafe.instagramHandle}
                        </a>
                        <p className="mt-1 text-sm text-neutral-500">Or use the form — it reaches the same team.</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-start">
                      <div className="flex-shrink-0 bg-[#4A6FA5]/10 p-3 rounded-full mr-4">
                        <Clock className="h-6 w-6 text-[#4A6FA5]" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="font-semibold text-lg">Opening Hours</h3>
                        <div className="text-neutral-600 mt-1 space-y-1">
                          <div className="flex flex-col sm:flex-row sm:justify-between sm:gap-4">
                            <span>{ANIRBAN.sanctuaryName} sanctuary</span>
                            <span className="font-medium text-foreground sm:text-right">{ANIRBAN.sanctuary.hours}</span>
                          </div>
                          <div className="flex flex-col sm:flex-row sm:justify-between sm:gap-4">
                            <span>Robbie Bobbie Café</span>
                            <span className="font-medium text-foreground sm:text-right">{ANIRBAN.cafe.hours}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
            
            {/* Contact Form */}
            <div className="lg:col-span-2">
              <Card className="w-full">
                <CardHeader>
                  <CardTitle>Send Us a Message</CardTitle>
                  <CardDescription>
                    Fill out the form below and we'll get back to you as soon as possible.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {isSubmitted ? (
                    <div className="text-center py-8">
                      <div className="bg-green-100 text-green-700 rounded-full p-3 mx-auto w-16 h-16 flex items-center justify-center mb-4">
                        <CheckCircle className="h-8 w-8" />
                      </div>
                      <h3 className="text-2xl font-semibold mb-2">Message Sent!</h3>
                      <p className="text-neutral-600 mb-6">
                        Thank you for contacting us. We've received your message and will respond shortly.
                      </p>
                      <Button 
                        onClick={() => setIsSubmitted(false)}
                        className="bg-[#4A6FA5] hover:bg-[#3A5A87]"
                      >
                        Send Another Message
                      </Button>
                    </div>
                  ) : (
                    <Form {...form}>
                      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <FormField
                            control={form.control}
                            name="name"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Name</FormLabel>
                                <FormControl>
                                  <Input placeholder="Your full name" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          
                          <FormField
                            control={form.control}
                            name="email"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Email</FormLabel>
                                <FormControl>
                                  <Input type="email" placeholder="Your email address" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <FormField
                            control={form.control}
                            name="phone"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Phone (Optional)</FormLabel>
                                <FormControl>
                                  <Input placeholder="Your phone number" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          
                          <FormField
                            control={form.control}
                            name="subject"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Subject</FormLabel>
                                <Select 
                                  onValueChange={field.onChange} 
                                  defaultValue={field.value}
                                >
                                  <FormControl>
                                    <SelectTrigger>
                                      <SelectValue placeholder="Select a subject" />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    <SelectItem value="General Inquiry">General Inquiry</SelectItem>
                                    <SelectItem value="Adoption Information">Adoption Information</SelectItem>
                                    <SelectItem value="Veterinary Services">Veterinary Services</SelectItem>
                                    <SelectItem value="Volunteer Opportunities">Volunteer Opportunities</SelectItem>
                                    <SelectItem value="Donation Information">Donation Information</SelectItem>
                                    <SelectItem value="Other">Other</SelectItem>
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                        
                        <FormField
                          control={form.control}
                          name="message"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Message</FormLabel>
                              <FormControl>
                                <Textarea 
                                  placeholder="How can we help you?" 
                                  className="min-h-[150px]" 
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
                          disabled={isLoading}
                        >
                          {isLoading ? (
                            <Skeleton className="h-4 w-28" />
                          ) : (
                            'Send Message'
                          )}
                        </Button>
                      </form>
                    </Form>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
          
          {/* Map Section */}
          <div className="mt-12">
            <h2 className="text-2xl font-bold mb-2">Find Us on the Map</h2>
            <p className="mb-6 text-neutral-600">{ANIRBAN.address}</p>
            <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
              <LocationMapView location={BIRAL_BARI_LOCATION} heightClass="h-96" />
            </Suspense>
          </div>
          
          {/* FAQ Section */}
          <div className="mt-16">
            <h2 className="text-2xl font-bold mb-6">Frequently Asked Questions</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Can I visit the cats?</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-neutral-600">
                    Yes. {ANIRBAN.cafe.name} on the {ANIRBAN.cafe.floor} is open {ANIRBAN.cafe.hours.toLowerCase()}, and
                    the {ANIRBAN.sanctuaryName} sanctuary is right upstairs. Call the trust on{" "}
                    <a href={ANIRBAN.sanctuary.phoneHref} className="whitespace-nowrap text-[#4A6FA5] hover:underline">
                      {ANIRBAN.sanctuary.phone}
                    </a>{" "}
                    before you come so someone can show you around.
                  </p>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">What does my donation pay for?</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-1 text-neutral-600">
                    {ANIRBAN.impact.map((item) => (
                      <li key={item.label} className="flex justify-between gap-4">
                        <span>{item.label}</span>
                        <span className="shrink-0 whitespace-nowrap font-medium text-foreground">{item.display}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">How do I donate?</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-neutral-600">
                    Send any amount by bKash, Nagad or Brac Bank, and write "{ANIRBAN.donationReference}" as the
                    reference. Every account number is on the{" "}
                    <Link href="/donate" className="text-[#4A6FA5] hover:underline">
                      donation page
                    </Link>
                    .
                  </p>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">How else can I help?</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-neutral-600">
                    Give a rescued cat a forever home, share our story and bring a friend, or simply have a coffee
                    downstairs — the café helps fund the sanctuary. {ANIRBAN.cafe.perk}
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>
      
    </>
  );
}
