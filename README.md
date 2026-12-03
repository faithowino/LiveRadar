# LiveRadar

The project is currently a frontend prototype with an API client for event discovery and related server operations. Some screens are connected to the API, while profile editing and host tools still use temporary in-memory demo data. See [Prototype status](#prototype-status) before treating those flows as production-ready.

## Mission

Create a reliable mobile application that instantly connects college students and young adults in Ithaca, New York, with the social events happening around them.

## Audience

- **Primary:** College students and young adults in Ithaca looking for affordable nearby events, including music, arts and culture, game nights, sports, community events, and other social activities.
- **Hosts:** Local businesses, campus organizations, and community hosts seeking a straightforward way to promote events without relying on flyers or scattering information across multiple websites and social platforms.
- **Visitors and new residents:** People looking to discover local experiences and get connected to Ithaca's culture.

## Product vision

LiveRadar aims to be a location-based discovery platform for events and experiences happening nearby. Its focus is everyday community life—open mics, live performances, campus pop-ups, game nights, and local culture—in addition to larger scheduled events. A map and a single, filterable event feed are intended to make it easier to decide what to do without searching across many event sites and social accounts.

The longer-term product direction includes saving events, adding them to a calendar, and setting reminders. Saving is represented in the app and has API support, but requires a connected user identity; calendar writes and reminder delivery are not implemented yet.

## What the app does

LiveRadar is built with Expo and React Native. Its current main experience is a live map of nearby events: people can search by event or place, narrow the map with filters, browse event cards, and open event details. The app also includes Explore, Saved, Profile, and a prototype host dashboard.

- **Radar:** Displays events on a map and in a synchronized card carousel. Map pins can focus an event and select its corresponding card.
- **Search and filters:** Search event names, categories, venues, or enter a city/address to move the map. Filter by category, live/tonight/this-week timing, age, budget, and a radius from 0.5 to 25 miles.
- **Event details:** View dates, times, venue, description, price, age restriction, and event perks. Open directions in the device's maps app and save an event when a user account is available.
- **Explore:** Browse and search events in a list, with category and budget filters and interest-based ordering.
- **Saved:** View saved events returned by the API. The current app does not yet provide a signed-in user ID, so this flow displays a sign-in prompt.
- **Profile:** Edit a demo attendee profile, choose a profile image, select interests, and set budget/distance preferences. Calendar and notification preferences are UI-only.
- **Host dashboard:** Preview demo host verification, create and edit local demo events, view placeholder metrics, and repeat events. This does not publish to the events API.

The interface is designed for mobile, with a bottom tab bar, safe-area handling, native map/location capabilities, and adaptive event cards. Expo web is also configured.

## Technology

- Expo SDK 58, React 19, React Native 0.88, and TypeScript 6
- Expo Router for file-based navigation
- `react-native-maps` for the event map
- `expo-location` for foreground location and place geocoding
- `expo-image-picker` for profile images and demo event posters
- Expo icons, Playfair Display fonts, and React Native styling

## Getting started

### Requirements

- Node.js and npm
- A backend that implements the API endpoints listed under [Backend API](#backend-api)
- For device testing, a device or simulator/emulator with network access to that backend

### Install and run

```bash
npm install
npm start
```

Use the Expo CLI prompts to open the app on a device, simulator, emulator, or web. The package scripts also include:

```bash
npm run ios
npm run android
npm run web
```

The project uses Expo Continuous Native Generation; native `ios/` and `android/` directories are not checked in. Native configuration belongs in `app.json` and Expo config plugins.

### Configure the API

Set `EXPO_PUBLIC_API_URL` to the base URL of the backend before starting Expo. For example, create a local `.env.local` file:

```dotenv
EXPO_PUBLIC_API_URL=http://localhost:3000
```

The API client removes trailing slashes from this URL and sends JSON requests. Use a URL reachable from the device or emulator when testing away from the development machine; `localhost` on a phone refers to the phone itself. Expo public environment variables are bundled into the app, so this value must not contain secrets.

Without this setting, event and category requests fail with an explicit configuration error. The app does not include a backend server or seed data.

## How it works

### Navigation and app providers

Expo Router uses `src/app/` for route files. The root route (`/`) renders Radar; the other routes render Explore, Saved, and Profile screens, with nested Profile routes for editing, hosted events, and host verification. These route files are thin wrappers around feature screens in `src/features/live-radar/`.

The root layout loads Playfair Display before showing the app and wraps the screens in shared providers:

1. `EventsProvider` loads event categories and events from the backend when the app starts. It exposes the event list, loading/error state, refresh, event creation, and metric methods.
2. `ProfileProvider` supplies attendee and host profile state. It currently uses an in-memory demo profile.
3. `SavedEventsProvider` uses the current user ID to fetch and update saved event IDs, then matches those IDs to the loaded event list.
4. `AppShell` renders the active route and shared bottom navigation.

### Event data and map

`src/lib/api.ts` is the HTTP client. It checks API responses, converts backend event records into the shared `Event` type in `src/types/event.ts`, formats event dates in their supplied time zone, maps category slugs to labels, and raises `ApiError` for request or response problems. If an event has no poster key, the app uses the bundled `assets/images/Bar.png` image.

Radar requests foreground location permission and uses the device's balanced-accuracy location when granted. If permission is unavailable, the map starts centered on Ithaca, New York, and the user can search for a place manually. Event radius and distance filtering, category/time/age/budget filters, and interest-based ordering are applied in the app to the events returned by the API. Selecting a map marker focuses the matching carousel card and records a map-view metric. Directions open the platform's map destination URL and then attempt to record a directions metric.

### Source layout

```text
src/
  app/                         Expo Router route definitions
    _layout.tsx                Fonts, providers, and app shell
    index.tsx                  Radar route
    explore.tsx                Explore route
    saved.tsx                  Saved events route
    profile/                   Profile, edit, host dashboard, verification routes
  features/live-radar/         Screens, shared UI, hooks, and location helpers
    AppShell.tsx               Route outlet and bottom tab navigation
    RadarScreen.tsx            Map, search, filters, and event carousel
    ExploreScreen.tsx          Searchable event list
    ProfileScreen.tsx          Attendee preferences and host entry point
    HostedEventsScreen.tsx     Local host dashboard prototype
    use-events.tsx             Event/category API state
    use-profile.tsx            In-memory attendee and host profile state
    use-saved-events.tsx       Saved-event API state
    location.ts                Foreground location and geocoding helpers
  lib/api.ts                   API types, request handling, and response mapping
  styles/app.styles.ts         Shared React Native styles
  types/event.ts               Shared event model and price formatting
assets/                        App icons, illustrations, event images, and tab icons
app.json                       Expo app settings and native permission plugins
package.json                   Dependencies and npm scripts
```

## Backend API

The frontend expects the following endpoints relative to `EXPO_PUBLIC_API_URL`:

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/categories` | Load event categories (`id`, `slug`, `label`) |
| `GET` | `/api/events` | Load events and event metrics |
| `POST` | `/api/events` | Create an event through the API client |
| `POST` | `/api/events/{eventId}/metrics` | Record `map_view` or `directions_click` |
| `GET` | `/api/users/{userId}/saved-events` | Load saved event IDs and timestamps |
| `POST` | `/api/users/{userId}/saved-events` | Save an event using `{ "eventId": "..." }` |
| `DELETE` | `/api/users/{userId}/saved-events/{eventId}` | Remove a saved event |
| `GET` | `/api/users/{userId}/profile` | Load profile, preferences, host, and interests |

Event responses are expected to include an ID, title, start/end timestamps, status, price in cents, latitude/longitude, and optional descriptive, location, category, image, host, and metric fields. The client validates and maps these server fields before rendering them. The client currently does not implement authentication or send authorization headers.

Although the API client has profile and event-creation methods, the current profile provider and host dashboard do not call them. Only event/category loading, saved-event operations (when a user ID is supplied), and event metrics use the backend from the app's active screens.

## Development and validation

```bash
npx expo lint
npx tsc --noEmit
```

There is no test script configured in `package.json` yet.

## Prototype status

- **No authentication is wired up.** `ProfileProvider` defaults both `userId` and `hostId` to `null`; Saved therefore cannot sync until a real sign-in flow supplies a user ID.
- **Profile and host state is not persisted.** Editing the profile, completing demo verification, and creating host events only update React context state and are lost when the app process is restarted.
- **Host verification is intentionally a demo.** The student path displays a fixed OTP (`123456`) in the UI, sends no email, and verifies no real person or organization. Business verification is also simulated.
- **Host-created events and host metrics are local preview data.** They are not submitted to `POST /api/events` or populated from backend analytics.
- **Calendar sync and notifications are not connected.** Their controls only demonstrate preference settings.
- **Explore's “Near You” and “Popular” sections currently render the same filtered event list.** There is no separate popularity ranking in the client.

## Useful project files

- `app.json` contains the Expo app identity, platform settings, and permission text for location and photo-library access.
- `eslint.config.js` configures Expo's ESLint rules.
- `tsconfig.json` extends Expo's TypeScript configuration and defines `@/` aliases for `src/`.
- `.gitignore` excludes local environment files, dependencies, generated Expo output, and generated native projects.
- `LICENSE` contains the license text included with this repository.
