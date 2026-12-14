// SAMPLE DATA ONLY — fictional clinics for development. Replace with verified listings.
// lat/lng are approximate city centres, used to place the map markers.
// type: "bite" marks an animal bite center (anti-rabies shots for people). Anything else is a vet clinic.
window.CLINICS = [
  { name: "Sample Paws Animal Clinic", city: "Quezon City", lat: 14.676, lng: 121.0437, region: "NCR", services: ["Consultation", "Vaccination", "Grooming"], open24h: false, phone: "(02) 0000-0001" },
  { name: "Sample 24/7 Pet Hospital", city: "Makati", lat: 14.5547, lng: 121.0244, region: "NCR", services: ["Emergency", "Surgery", "Laboratory"], open24h: true, phone: "(02) 0000-0002" },
  { name: "Sample Bayside Vet Center", city: "Cebu City", lat: 10.3157, lng: 123.8854, region: "Central Visayas", services: ["Consultation", "Dental", "Vaccination"], open24h: false, phone: "(032) 000-0003" },
  { name: "Sample Mindanao Animal Care", city: "Davao City", lat: 7.1907, lng: 125.4553, region: "Davao", services: ["Emergency", "Consultation", "Exotic pets"], open24h: true, phone: "(082) 000-0004" },
  { name: "Sample Pines Vet Clinic", city: "Baguio", lat: 16.4023, lng: 120.596, region: "CAR", services: ["Consultation", "Deworming", "Grooming"], open24h: false, phone: "(074) 000-0005" },
  { name: "Sample Iloilo Pet Wellness", city: "Iloilo City", lat: 10.7202, lng: 122.5621, region: "Western Visayas", services: ["Vaccination", "Surgery", "Spay/Neuter"], open24h: false, phone: "(033) 000-0006" },
  { type: "bite", name: "Sample QC Animal Bite Center", city: "Quezon City", lat: 14.6507, lng: 121.0494, region: "NCR", services: ["Anti-rabies vaccine", "Wound care"], open24h: false, phone: "(02) 0000-0007" },
  { type: "bite", name: "Sample Cebu Animal Bite Center", city: "Cebu City", lat: 10.2969, lng: 123.8967, region: "Central Visayas", services: ["Anti-rabies vaccine", "Wound care", "Tetanus shot"], open24h: true, phone: "(032) 000-0008" },
  { type: "bite", name: "Sample Davao Animal Bite Center", city: "Davao City", lat: 7.0731, lng: 125.6128, region: "Davao", services: ["Anti-rabies vaccine", "Wound care"], open24h: false, phone: "(082) 000-0009" }
];
