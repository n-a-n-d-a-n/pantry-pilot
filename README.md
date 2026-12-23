<div align="center">

# 🌿 PantryPilot

### AI-Powered, 100% Vegetarian Zero-Waste Kitchen Assistant

Snap a photo. Gemini handles the rest - expiry tracking, zero-waste recipes, and pantry management, entirely in Hindi or English.

![React](https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)
![Gemini](https://img.shields.io/badge/Gemini_API-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=node.js&logoColor=white)

</div>

---

## 📋 Table of Contents

- [The Problem](#-the-problem)
- [Key Features](#-key-features)
- [Tech Stack](#-tech-stack)
- [Architecture](#-architecture)
- [Getting Started](#-getting-started)
- [Environment Variables](#-environment-variables)
- [Project Structure](#-project-structure)
- [Security](#-security)
- [Roadmap](#-roadmap)
- [License](#-license)

---

## 🎯 The Problem

Groceries can spoil before you remember what you bought. PantryPilot turns a grocery or receipt photo into a list of items with estimated shelf lives. Review the list, then use the ingredients closest to expiry to plan a vegetarian meal in Hindi or English.

---

## ✨ Key Features

### 📸 Frictionless Image-to-Inventory
Live camera capture or drag-and-drop upload of groceries, an open fridge, or a receipt. Gemini's multimodal vision extracts item names, quantities, and shelf-life estimates via strict `responseSchema` structured JSON output - zero manual typing.

### 🧾 Receipt Scan Mode (OCR)
Photograph a receipt and line items are parsed directly into inventory with realistic home shelf-life estimates.

### 🚦 Color-Coded Urgency Dashboard
Real-time filtering by urgency, storage location, and category - backed by live Firestore sync across devices.

### 👨‍🍳 "Cook This" Zero-Waste Recipe Generator
Generates recipes engineered to rescue whichever ingredients are closest to expiry, with difficulty rating, cook time, and a one-tap "I Cooked This" action that closes the loop back into inventory and the Zero-Waste Score.

### 🇮🇳 Built for India, Not Adapted for It
- **100% vegetarian by design** - Gemini's vision and recipe pipelines hard-exclude meat, poultry, fish, and eggs at the prompt level, with skipped items surfaced transparently rather than silently dropped.
- **Native ₹ reasoning** - pricing and savings estimates are grounded in realistic Indian grocery prices, not a currency symbol applied over USD-flavored numbers.
- **Bilingual recipes** - every recipe renders in English and Hindi (हिन्दी) with natural translation and a one-tap language toggle.

### 📊 Waste & Impact Insights
7-day recipe-rescue trend chart, Zero-Waste Score, and estimated money saved - computed from real usage data.

### 🌗 Dark Mode & Glassmorphism UI
Full light/dark theming with system-preference detection, and a warm-minimalist glass aesthetic throughout.

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19, TypeScript, Tailwind CSS v4 |
| **Build Tool** | Vite |
| **AI / Vision** | Gemini 3.7 Flash (primary) → Gemini 2.5 Flash (fallback) |
| **Auth** | Firebase Authentication (Email/Password + Google Sign-In) |
| **Database** | Cloud Firestore (real-time listeners, owner-scoped security rules) |
| **Charts** | Recharts |
| **Server** | Node.js (tsx / esbuild) |

---

## 🏗️ Architecture

```mermaid
flowchart TD
    UI["PantryPilot · React app"]
    UI <-->|Sign in| Auth["Firebase Authentication"]
    UI <-->|Read and save pantry items| DB["Cloud Firestore"]
    UI <-->|Grocery photos and recipe requests| API["Node.js · Express API"]
    API <-->|Identify groceries and generate recipes| AI["Google Gemini"]
```

- **AI reliability** — The Express server retries temporary Gemini failures and can switch models when a request fails.
- **Data Isolation:** Every Firestore read/write is scoped to `users/{uid}/...` with default-deny security rules and per-field schema validation on writes.
- **Scan results** — If Gemini cannot process a request during heavy traffic, the [scan handler](server.ts) can return editable sample items with a notice. Retry the scan or check every item before saving. These samples may have no connection to the uploaded photo.

### Check the server without using a Gemini request

With the [development server running](#-getting-started), run the following in a second terminal. Use `curl.exe` in Windows PowerShell.

```bash
curl -i http://localhost:3000/api/health
curl -i -H "Content-Type: application/json" -d "{}" http://localhost:3000/api/scan/groceries
```

The first request should return HTTP 200 and a timestamp. The second deliberately omits the image and should return HTTP 400 with `Missing imageBase64 in request body`. These checks cover server availability and input validation. Use a real photo to check recognition.

---

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (LTS recommended)
- A [Gemini API key](https://ai.google.dev/)
- A [Firebase project](https://console.firebase.google.com/) with Authentication and Firestore enabled

### Installation

```bash
git clone https://github.com/n-a-n-d-a-n/pantry-pilot.git
cd pantry-pilot
npm install
cp .env.example .env
```

In PowerShell, use `Copy-Item .env.example .env` for the last step.

Before starting the app, configure both files described in [Environment Variables](#-environment-variables). Then run `npm run dev` and open [PantryPilot](http://localhost:3000).

### Check the setup

- Open [the health endpoint](http://localhost:3000/api/health). The server should return `"status": "ok"` and a timestamp. This checks Express only.
- Sign in, add a pantry item and refresh the page to check that Firestore saved it.
- Upload a grocery photo and review the detected items to test the Gemini integration.

### Type checking and production build

```bash
npm run lint
npm run build
```

---

## 🔑 Environment Variables

The app needs two local files in the repository root. Git ignores both.

1. **`.env`** — Set `GEMINI_API_KEY` to your own key. Express loads this file through `dotenv`. Keep the key on the server and leave the `VITE_` prefix off it.
2. **`firebase-applet-config.json`** — Create this file with your Firebase web app settings. The client [imports it directly](src/lib/firebase.ts), so it must exist even when you configure Firebase through environment variables.

Choose one Firebase setup:

- **JSON configuration** — Replace the sample values below with those from your Firebase web app. Add `firestoreDatabaseId` if you use a named database.
- **Environment configuration** — Save `{}` in the JSON file and fill in the `VITE_FIREBASE_*` values in `.env`. Nonempty JSON fields take precedence.

```json
{
  "apiKey": "YOUR_FIREBASE_WEB_API_KEY",
  "authDomain": "YOUR_PROJECT_ID.firebaseapp.com",
  "projectId": "YOUR_PROJECT_ID",
  "appId": "YOUR_FIREBASE_APP_ID"
}
```

Enable Google or Email/Password sign-in in Firebase Authentication and apply the [Firestore rules](firestore.rules) to your database. Restart the development server after changing configuration.

---

## 📁 Project Structure

```
pantry-pilot/
├── src/
│   ├── components/       # UI components (modals, dashboard, navbar)
│   ├── context/          # React context (Theme, Auth, Firebase Health)
│   ├── services/         # Firestore service layer
│   ├── lib/               # Utilities (currency formatting, Firebase init)
│   └── data/              # Seed/sample data
├── server.ts              # Gemini API integration & endpoints
├── firestore.rules        # Firestore security rules
└── vite.config.ts
```

---

## 🔒 Security

- Firestore security rules enforce strict per-user data isolation (`users/{uid}/...`), verified against unauthorized cross-user access paths.
- All AI-generated content passes through explicit vegetarian-exclusion guardrails at the prompt level.
- API keys are handled per Firebase's standard client-side security model, where the Firestore rules - not the API key - form the actual security boundary.

---

## 🗺️ Roadmap

- [ ] Shopping-list auto-generation from recurring waste patterns
- [ ] Push notifications for expiring items
- [ ] Expanded recipe fallback for items with no direct match

---

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.

---

<div align="center">

**Built by [Nandan Kabra](https://github.com/n-a-n-d-a-n)**  
B.Tech AI & Data Science, Vishwakarma Institute of Technology, Pune

</div>
