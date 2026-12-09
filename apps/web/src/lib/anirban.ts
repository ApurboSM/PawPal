import type { AppointmentLocation } from "@/lib/maps";

/**
 * AniRBan Trust, its Biral Bari sanctuary and the Robbie Bobbie Cat Café that
 * shares the building — from their Google Maps listings and the "Help Us Help
 * Cats" poster in the café. One source so the footer, contact page and donation
 * page can never disagree.
 */
export const ANIRBAN = {
  trustName: "AniRBan Trust",
  trustLongName: "Animal Rehabilitation Bangladesh (AniRBan) Trust",
  sanctuaryName: "Biral Bari",
  sanctuaryNameBn: "বিড়াল বাড়ি",
  addressLines: ["Plot 2468, Road 12, Block L", "Bashundhara R/A, Dhaka 1229"],
  address: "Plot 2468, Road 12, Block L, Bashundhara R/A, Dhaka 1229",
  lat: 23.8252146,
  lng: 90.4513611,
  sanctuary: {
    floor: "2nd floor",
    phone: "01781-056316",
    phoneHref: "tel:+8801781056316",
    hours: "Open 24 hours",
  },
  cafe: {
    name: "Robbie Bobbie Cat Café",
    floor: "1st floor",
    phone: "01309-965573",
    phoneHref: "tel:+8801309965573",
    hours: "Every day, 12 PM – 11 PM",
    facebook: "https://www.facebook.com/robbiebobbiecafe",
    facebookHandle: "/robbiebobbiecafe",
    instagram: "https://www.instagram.com/robbiebobbiecafe",
    instagramHandle: "/robbiebobbiecafe",
    perk: "Show a Climbing Garden membership card for 10% off.",
  },
  /** What a gift buys, straight off the poster (৳). */
  impact: [
    { label: "Rabies vaccine", amount: 500, display: "৳500" },
    { label: "Combination disease vaccine", amount: 1600, display: "৳1,600" },
    { label: "Neuter surgery for a male cat", amount: 2000, display: "৳2,000" },
    { label: "Spay surgery for a female cat", amount: 3000, display: "৳3,000" },
    { label: "Orthopedic surgery", amount: 7000, display: "৳7,000–10,000" },
    { label: "Cat food for the sanctuary", amount: 20000, display: "৳20,000–25,000" },
  ],
  donationReference: "Donation (your name)",
} as const;

/** The building, in the shape the map components take. */
export const BIRAL_BARI_LOCATION: AppointmentLocation = {
  locationAddress: `${ANIRBAN.sanctuaryName} · ${ANIRBAN.addressLines[0]}`,
  locationCity: ANIRBAN.addressLines[1],
  locationLat: String(ANIRBAN.lat),
  locationLng: String(ANIRBAN.lng),
};
