# IV Fluid Monitoring System

An IoT-Based IV Fluid Monitoring System with a real-time nurse dashboard designed to monitor IV fluid levels, track device status, and generate alerts when fluid levels become critically low.

## Project Overview

The IV Fluid Monitoring System combines IoT hardware and a web-based monitoring dashboard to help healthcare staff monitor IV fluid levels more efficiently.

The system uses a load cell and ESP32-based hardware to measure IV fluid weight and transmit monitoring data to Firebase. The web dashboard provides real-time device monitoring, fluid status visualization, historical readings, and alert management.

## Project Gallery

### Nurse Monitoring Dashboard

<!-- Add your actual dashboard screenshots here -->

![Dashboard Overview](docs/images/dashboard-overview.png)

*Main dashboard displaying device monitoring information and fluid status.*

![Device Monitoring](docs/images/dashboard-devices.png)

*Real-time device status and remaining IV fluid levels.*

![Alerts Dashboard](docs/images/dashboard-alerts.png)

*Alert management interface for warning and critical fluid levels.*

![Device Details](docs/images/device-details.png)

*Device details and historical fluid readings.*

### Hardware Prototype

<!-- Add actual photographs of your hardware -->

![IV Fluid Monitoring Hardware](docs/images/hardware-setup.jpg)

*Complete IV fluid monitoring hardware prototype.*

![ESP32 and Sensors](docs/images/esp32-module.jpg)

*ESP32 and sensor integration.*



### System Architecture

![System Architecture](docs/images/system-architecture.png)

## Key Features

- Real-time IV fluid level monitoring.
- Live device status tracking.
- Normal, Warning, and Critical fluid-level indicators.
- Automatic low-fluid alerts.
- Duplicate critical alert prevention.
- Device offline detection.
- Historical fluid readings and charts.
- Device management and monitoring sessions.
- Firebase-based authentication and real-time data synchronization.
- Demo mode with mock data when Firebase is not configured.

## Technology Stack

| Component | Technologies |
|---|---|
| Frontend | React, Vite, JavaScript |
| Routing | React Router |
| Authentication | Firebase Authentication |
| Database | Firebase Realtime Database |
| Charts | Recharts |
| Hardware | ESP32, HX711, Load Cell |
| Version Control | Git, GitHub |

## System Architecture

The overall system consists of two main components:

1. **IoT Hardware:** ESP32, HX711 and load cell for measuring IV fluid weight and transmitting sensor readings.
2. **Web Dashboard:** React-based nurse dashboard for monitoring devices, displaying fluid levels, and managing alerts.

Firebase Realtime Database acts as the communication layer between the IoT hardware and the web application.

**Note:** This repository contains the React + Vite web dashboard. ESP32/HX711 firmware is developed separately.

## Alert Thresholds

| Fluid Level | Status |
|---|---|
| Above 20% | NORMAL |
| 10% – 20% | WARNING |
| 10% and below | CRITICAL |

### Alert Management

- Alerts are generated when a device transitions from a non-critical state to a critical state.
- Consecutive critical readings do not generate duplicate alerts.
- Device offline status is determined using the last-seen timestamp.

## Getting Started

### Prerequisites

- Node.js
- npm
- Firebase project (optional for demo mode)

### Installation

```bash
git clone https://github.com/Rifthy2003/IV-Fluid-Monitoring.git

cd IV-Fluid-Monitoring

npm install
```

Create your environment configuration:

```bash
cp .env.example .env.local
```

Configure your Firebase project values inside `.env.local`.

Start the development server:

```bash
npm run dev
```

If Firebase environment variables are missing or incomplete, the application automatically runs in Demo Mode using mock data.

## Firebase Configuration

1. Create a Firebase project.
2. Enable Email/Password Authentication.
3. Enable Firebase Realtime Database.
4. Create a user account for dashboard access.
5. Configure the Firebase credentials in `.env.local`.

### Database Structure

```text
devices/{deviceId}/
  deviceId
  name
  status
  lastSeen
  current/
  configuration/

readings/{deviceId}/{timestamp}/

alerts/{alertId}/

monitoringSessions/{sessionId}/
```

The application supports missing device configuration, current readings, and historical reading nodes without crashing.

## Project Structure

```text
src/
├── components/
├── pages/
├── firebase/
├── services/
├── hooks/
└── utils/

docs/
└── images/
```

## Testing Checklist

- User authentication and sign-out.
- Dashboard summary and device cards.
- Real-time Firebase data updates.
- Critical and warning alerts.
- Duplicate alert prevention.
- Device offline detection.
- Device details and historical charts.
- New monitoring session creation.
- History page and device filtering.

## Future Improvements

- Mobile-responsive monitoring experience.
- Additional device monitoring capabilities.
- Improved reporting and analytics.
- Enhanced notification mechanisms.

## Author

**Rifthy M.F.**

Computer Engineering Undergraduate | Cybersecurity & Software Development

GitHub: [@Rifthy2003](https://github.com/Rifthy2003)

LinkedIn: [LinkedIn Profile](https://www.linkedin.com/in/rifthy-mf-1ba382343)

---

*This project is developed as an IoT-based healthcare monitoring solution. It is a prototype and is not intended to replace clinical monitoring or medical supervision.*
