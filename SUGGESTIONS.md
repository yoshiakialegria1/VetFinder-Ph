# Suggestions for VetFinder PH

## Quick wins
1. ~~**Real clinic data.**~~ ✅ Done: real vet clinics and animal bite centers from Overture Maps. Next step: verify them, starting with one city, and record a "last verified" date, real services and opening hours for each one.
2. ~~**Map view.**~~ ✅ Done: realistic 3D map (MapLibre) with terrain, 3D buildings and satellite view. Next step: cluster pins (MapLibre has built-in clustering for GeoJSON sources) once there are many clinics.
3. **"Near me" sorting.** Use the browser's Geolocation API to sort clinics by distance.
4. **Opening hours.** Store hours per day and show an "Open now" badge.
5. **Emergency button.** A clear button that lists the nearest 24-hour clinics first.

## Features made for the Philippines
- **Filipino / English toggle**, and possibly Cebuano.
- **Filter by animal type:** dogs, cats, exotic pets, livestock and poultry. Provincial users often need farm-animal vets.
- **Low-data mode.** Many users are on mobile data, so keep the page light and make it work offline as a PWA.
- **Contact options:** phone, SMS, Viber and Facebook Messenger links, since many clinics reply on Messenger.
- **Price ranges** for common services (vaccines, kapon/spay-neuter, consultations).
- **Rabies vaccination drives** and free kapon events run by LGUs.

## Bigger features
- **Database and admin panel** (for example Supabase or Firebase) so clinics can be added without editing code.
- **Clinic self-registration and verification**, so owners can claim and update their listing.
- **Reviews and ratings**, with moderation.
- **Appointment requests** sent to the clinic.
- **Pet profiles** with vaccination reminders.

## Code and project health
- Move to a framework (React with Vite, or Next.js) once the app grows past a few pages.
- Add ESLint and Prettier, and a GitHub Actions workflow that runs them.
- Deploy free on GitHub Pages, Netlify or Vercel.
- Follow the Data Privacy Act of 2012 (RA 10173) if you collect user or pet-owner data.
