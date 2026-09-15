# IV Fluid Monitor — Nurse Dashboard (Web App)

React + Vite web application for the IoT-Based IV Fluid Monitoring System.
This covers **only** the web dashboard — ESP32/HX711/load-cell firmware is
out of scope and developed separately.

## Stack
- React + Vite (JavaScript)
- React Router
- Firebase Authentication + Realtime Database
- Recharts (historical readings chart)

## Getting started

```bash
npm install
cp .env.example .env.local   # then fill in your Firebase project values
npm run dev
```

If `.env.local` is missing or incomplete, the app automatically runs in
**DEMO MODE** with clearly-labeled mock data so you can see the UI without a
live Firebase project. A yellow banner appears at the top whenever demo mode
is active. As soon as valid Firebase env vars are present, the app switches
to real Firebase data automatically — Firebase is always the primary source
when configured.

## Firebase setup

1. Create a Firebase project -> enable **Authentication** (Email/Password
   provider) and **Realtime Database**.
2. Create at least one user under Authentication so you can sign in.
3. Copy your web app config into `.env.local` using the variable names in
   `.env.example`.
4. Realtime Database expected structure (see prompt spec / `src/services`):

```
devices/{deviceId}/
  deviceId, name, status, lastSeen
  current/     { weight, fluidWeight, remainingMl, remainingPercentage, status, timestamp }
  configuration/ { emptyContainerWeight, initialFluidWeight, capacityMl, fluidType, lowThreshold, warningThreshold }

readings/{deviceId}/{timestamp}/ { weight, percentage, remainingMl }

alerts/{alertId}/ { deviceId, type, remainingPercentage, message, timestamp, status }

monitoringSessions/{sessionId}/ { deviceId, fluidType, capacityMl, initialFluidWeight, startedAt, endedAt }
```

The app tolerates missing `current`, `configuration`, or `readings` nodes for
any device — cards render with placeholders instead of crashing.

## Key behavior

- **Alert thresholds:** > 20% NORMAL, 10-20% WARNING, <= 10% CRITICAL.
- **No duplicate alerts:** a new alert is only written to `/alerts` the
  moment a device transitions from non-critical to critical — consecutive
  critical readings (9.9% -> 9.8% -> 9.7%...) do not create repeat alerts.
  See `src/hooks/useDevices.js`.
- **Offline detection:** a device is OFFLINE if `lastSeen` is older than the
  timeout in `src/utils/appConfig.js` (`OFFLINE_TIMEOUT_MS`, default 15s) —
  change it in that one file. While offline, the last known fluid status is
  not shown as current.
- **Real-time updates:** all data uses Firebase `onValue` listeners — no
  polling.

## Project structure

```
src/
  components/   DeviceCard, StatusBadge, AlertBanner, SummaryCard, Sidebar, Header, FluidLevel, WeightCard, AppLayout
  pages/        Login, Dashboard, Devices, DeviceDetails, Alerts, History, NewMonitoring, Settings
  firebase/     config.js (env-based init + isFirebaseConfigured flag)
  services/     devices.js, alerts.js, monitoring.js (Firebase reads/writes)
  hooks/        useAuth, useDevices, useDevice
  utils/        alertUtils.js, appConfig.js, demoData.js
```

## Testing checklist

1. Login (redirect to /dashboard)
2. Dashboard summary counts + device cards
3. Real-time updates without refresh (change a value in Firebase console)
4. Critical alert banner + entry in Alerts page at <=10%
5. Warning styling at 10-20%
6. Normal styling above 20%
7. Offline badge after lastSeen timeout
8. Device Details page + historical chart
9. New Monitoring form writes configuration + session
10. History page + device filter
11. Sign out
