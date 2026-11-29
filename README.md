# Little K English — Interactive Preschool LMS

Full-stack multi-tenant preschool English LMS built with **Next.js (App Router)**, **Tailwind CSS**, **Prisma + SQLite**, and **Web Speech API** (TTS + Pronunciation Scoring).

## Features

- **3 Role-Separated Portals**:
  - **Student Portal (`/`)**: Gradient login screen → dynamic classroom route (`/<slug>`) → 4-mode interactive lessons (`Learn`, `Speak`, `Basic Practice`, `Extra Practice`).
  - **Teacher / Classroom Admin (`/admin`)**: Manage lessons, vocabulary words (with image upload), extra practice links, student accounts, and track class progress.
  - **Platform Super Admin (`/superadmin`)**: Create/manage multi-tenant school classrooms (`/<slug>`) and teacher/admin accounts.
- **Built-in Web Speech API**:
  - Text-to-Speech word pronunciation on Flashcards, Speaking, and Quiz hints.
  - Speech Recognition pronunciation evaluation with **1–5 star** ratings and `0–100%` scores.

## Demo Accounts (Pre-seeded)

| Role | Portal | Account / Email | Password |
|------|--------|-----------------|----------|
| Student (`little-bees`) | `/` | `demolittlek` | `123456` |
| Student (`sunny-kids`) | `/` | `sunny1` | `123456` |
| Teacher / Admin (`little-bees`) | `/admin` | `teacher@littlebees.edu` (or `teacher1`) | `admin123` |
| Platform Super Admin | `/superadmin` | `superadmin@littlek.edu` (or `superadmin`) | `super123` |

## Getting Started

```bash
npm install
npx prisma db push
npm run db:seed
npm run dev
```
