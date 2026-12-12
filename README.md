<div align="center">

<img src="frontend/public/aura-logo.png" alt="Aura Luxury Dining" width="280" />

# Dine AI

**An AI-powered smart restaurant platform: QR table ordering, a real-time kitchen display, and Gemini-powered recommendations and sales forecasting.**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-dine--ai--sandy.vercel.app-F97316?style=for-the-badge&logo=vercel&logoColor=white)](https://dine-ai-sandy.vercel.app)

![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs)
![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![NestJS](https://img.shields.io/badge/NestJS-11-E0234E?style=flat-square&logo=nestjs)
![Prisma](https://img.shields.io/badge/Prisma-7-2D3748?style=flat-square&logo=prisma)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Supabase-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO-realtime-010101?style=flat-square&logo=socketdotio)
![FastAPI](https://img.shields.io/badge/FastAPI-Python-009688?style=flat-square&logo=fastapi&logoColor=white)
![Gemini](https://img.shields.io/badge/Google-Gemini-8E75B2?style=flat-square&logo=googlegemini&logoColor=white)
![Azure](https://img.shields.io/badge/Azure-App_Service-0078D4?style=flat-square&logo=microsoftazure)

</div>

---

## ✨ Features

### 🍽️ For guests
- **QR table ordering**: guests scan the QR code on their table and order from their phone, with no app to install.
- **Group ordering**: everyone at the table shares one live cart.
- **AI recommendations and upsells**: Gemini suggests dishes, and an AI waiter chat bubble offers pairings.
- **Call the waiter** and follow order status live.
- **Online payments** through PayHere.
- **Feedback** after the meal.

### 👨‍🍳 For staff
- **Kitchen Display System (KDS)**: new orders appear on the chef's screen in real time.
- **Waiter dashboard**: table calls, ready orders and service requests.
- **Installable staff PWA** for phones and tablets.

### 📊 For admins
- **Live Ops**: tables, orders and staff activity as they happen.
- **Revenue analytics**, plus **AI sales forecasting** by day and by menu item (scikit-learn).
- **Menu management**, with **AI-generated tags** for each dish.
- **Table and QR management**: generate and print a QR card for each table.
- **Staff management**: roles, welcome emails and an audit log.
- **Store settings**, feedback review, and light and dark themes.

## 🖼️ Screenshots

### Manager dashboard
<img src="docs/screenshots/admin-dashboard.png" alt="Manager dashboard with AI revenue forecast and best-seller predictions" width="100%" />

<table>
  <tr>
    <td align="center" width="50%"><b>Live operations</b><br/><img src="docs/screenshots/live-ops.png" alt="Live operations" /></td>
    <td align="center" width="50%"><b>Menu management with AI tagging</b><br/><img src="docs/screenshots/menu-management.jpg" alt="Menu management" /></td>
  </tr>
  <tr>
    <td align="center"><b>QR code manager</b><br/><img src="docs/screenshots/tables-qr.png" alt="Table QR codes" /></td>
    <td align="center"><b>Management portal login</b><br/><img src="docs/screenshots/login.png" alt="Login" /></td>
  </tr>
</table>

### Guest experience

<table>
  <tr>
    <td align="center" width="33%"><b>Scan the table QR</b><br/><img src="docs/screenshots/scan.png" alt="QR scan welcome screen" /></td>
    <td align="center" width="33%"><b>Mobile menu</b><br/><img src="docs/screenshots/customer-menu.jpg" alt="Customer mobile menu" /></td>
    <td align="center" width="33%"><b>AI Waiter suggests sides</b><br/><img src="docs/screenshots/ai-upsell.jpg" alt="AI waiter suggesting side dishes and drinks" /></td>
  </tr>
  <tr>
    <td align="center" colspan="3"><b>Desktop menu</b><br/><img src="docs/screenshots/customer-menu-desktop.jpg" alt="Customer desktop menu" /></td>
  </tr>
</table>

## 🏗️ Architecture

```mermaid
flowchart LR
    G[📱 Guest<br/>QR scan] --> FE
    S[👨‍🍳 Chef / Waiter / Admin] --> FE
    FE[Next.js 16 frontend<br/>Vercel] -- REST + Socket.IO --> BE[NestJS 11 API<br/>Azure App Service]
    BE -- Prisma --> DB[(PostgreSQL<br/>Supabase)]
    BE -- HTTP --> AI[FastAPI AI service<br/>Azure App Service]
    AI --> GEM[Google Gemini]
    AI --> ML[scikit-learn<br/>forecasting]
    BE --> PAY[PayHere]
    BE --> MAIL[Email]
```

## 📁 Project structure

```
dine-ai/
├── frontend/      # Next.js 16 + React 19 + Tailwind CSS 4
│   └── src/app/
│       ├── admin/      # dashboard, live-ops, menu, revenue, staff, tables, feedback, settings
│       ├── chef/       # kitchen display system
│       ├── waiter/     # waiter app
│       ├── customer/   # guest menu and ordering
│       └── scan/       # QR entry point
├── backend/       # NestJS 11 + Prisma 7 + Socket.IO
│   └── src/            # auth, menu, orders, payments, tables, staff, forecast, group-order, ...
├── ai-service/    # FastAPI + Google Gemini + scikit-learn
└── .github/workflows/  # CI/CD: backend → Azure App Service
```

## 🤖 AI service endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/generate-tags` | Generate tags for a menu item from its description |
| `POST` | `/recommend` | Personalised dish recommendations |
| `POST` | `/upsell` | Pairing suggestions for the current cart |
| `POST` | `/forecast/predict` | Daily sales forecast |
| `POST` | `/item-forecast/predict` | Per-item demand forecast |
| `GET` | `/health` | Service health check |

## 🚀 Getting started

### Prerequisites
- Node.js 20+
- Python 3.11+
- A PostgreSQL database (for example, Supabase)
- A Google Gemini API key

### 1. Backend (NestJS)
```bash
cd backend
npm install
# create backend/.env with DATABASE_URL, DIRECT_URL, AI_SERVICE_URL, FRONTEND_URL, SMTP_* ...
npx prisma generate
npx prisma migrate deploy
npm run start:dev          # http://localhost:3001
```

### 2. AI service (FastAPI)
```bash
cd ai-service
python -m venv .venv
.venv\Scripts\activate     # Windows  (macOS/Linux: source .venv/bin/activate)
pip install -r requirements.txt
# create ai-service/.env with GEMINI_API_KEY=...
uvicorn main:app --reload --port 8000
```

### 3. Frontend (Next.js)
```bash
cd frontend
npm install
# create frontend/.env.local with NEXT_PUBLIC_BACKEND_URL, NEXT_PUBLIC_WS_URL, NEXT_PUBLIC_APP_URL
npm run dev                # http://localhost:3000
```

## ☁️ Deployment

| Part | Platform |
|---|---|
| Frontend | Vercel |
| Backend API | Azure App Service (GitHub Actions, on push to `backend/**`) |
| AI service | Azure App Service |
| Database | Supabase PostgreSQL |

## 👥 Team

This is a group project by:

<table>
  <tr>
    <td align="center" width="160">
      <a href="https://github.com/Sulana-UX"><img src="https://github.com/Sulana-UX.png" width="90" style="border-radius:50%" alt="Sulana Uduwana"/><br/><b>Sulana Uduwana</b></a><br/>
      <sub>@Sulana-UX</sub>
    </td>
    <td align="center" width="160">
      <a href="https://github.com/Indeewari04"><img src="https://github.com/Indeewari04.png" width="90" style="border-radius:50%" alt="Indeewari Thennakoon"/><br/><b>Indeewari Thennakoon</b></a><br/>
      <sub>@Indeewari04</sub>
    </td>
  </tr>
</table>

---

<div align="center">

Made with ❤️ for **Aura Luxury Dining**

</div>
