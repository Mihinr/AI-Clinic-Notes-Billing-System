# 🏥 AI Clinic Notes & Billing System

> An AI-powered, full-stack clinical management system for digitising doctor consultation notes, managing prescriptions and lab tests, and generating professional patient invoices — all from a single unified interface.

---

## 📋 Table of Contents

1. [Project Overview](#project-overview)
2. [Tech Stack](#tech-stack)
3. [System Architecture](#system-architecture)
4. [Database Design](#database-design)
5. [Complete Feature List](#complete-feature-list)
6. [Clinical Workflow (Step-by-Step)](#clinical-workflow-step-by-step)
7. [API Reference](#api-reference)
8. [Frontend Pages](#frontend-pages)
9. [AI Integration Deep Dive](#ai-integration-deep-dive)
10. [Error Handling & Validation](#error-handling--validation)
11. [Project Structure](#project-structure)
12. [Environment Variables](#environment-variables)
13. [Setup & Installation](#setup--installation)
14. [Known Limitations & Future Improvements](#known-limitations--future-improvements)

---

## Project Overview

The **AI Clinic Notes & Billing System** is a unified, full-stack application that replaces the need for manual data entry in a medical clinic. A doctor can speak or type their consultation notes in plain English — the system uses **OpenAI GPT-4o** to intelligently extract structured drug prescriptions, lab test orders, and clinical findings. 

It then verifies this data against a **master drug and lab-test price catalog**, reconciles any mismatches, calculates the patient's bill, and generates a professional, printable/exportable **PDF invoice** — all from one screen.

### Core Design Philosophy
- **Never block the clinician.** The workflow always allows the doctor to save a record, even if items are unmatched or AI parsing fails.
- **AI assists, humans verify.** All AI-extracted data must be reviewed and reconciled by the doctor before saving.
- **Separation of concerns.** The backend follows a strict `Handler → Service → Repository` layered architecture.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 18, Vite, Tailwind CSS, Lucide React Icons |
| **Backend** | Go 1.22, Gin-Gonic HTTP Framework |
| **Database** | PostgreSQL 15 |
| **AI — Text Parsing** | OpenAI GPT-4o-mini (Chat Completions API) |
| **AI — Voice Input** | OpenAI Whisper API (Audio Transcriptions) |
| **AI — Clinical CDS** | OpenAI GPT-4o-mini (Clinical Decision Support) |
| **PDF Export** | `html2canvas` + `jsPDF` (client-side) |
| **HTTP Client** | Axios |
| **DB Driver** | `pgx/v5` (PostgreSQL driver for Go) |
| **Config** | `godotenv` (`.env` file loader) |

---

## System Architecture

The project is split into two independent applications that communicate via a REST API.

```
┌─────────────────────────────────────────────┐
│                  FRONTEND                    │
│       React (Vite) — Port 5173              │
│                                             │
│  Pages: Clinical Console, Visit Details,    │
│  Billing Invoice, Patient Register,         │
│  Visits List, Master Management             │
└────────────────────┬────────────────────────┘
                     │  REST API (Axios)
                     ▼
┌─────────────────────────────────────────────┐
│                  BACKEND                     │
│         Go / Gin-Gonic — Port 8080          │
│                                             │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  │
│  │ Handlers │→ │ Services │→ │  Repos   │  │
│  └──────────┘  └──────────┘  └──────────┘  │
│                     │                       │
│              ┌──────┴──────┐                │
│              │  AI Layer   │                │
│              │ (openai.go) │                │
│              └─────────────┘                │
└────────────────────┬────────────────────────┘
                     │  pgx/v5
                     ▼
┌─────────────────────────────────────────────┐
│              PostgreSQL Database             │
└─────────────────────────────────────────────┘
```

### Backend Layered Architecture

```
cmd/server/main.go          ← Entry point, DI wiring, route registration
internal/
  ai/
    openai.go               ← All OpenAI API calls (Parse, Whisper, Suggestions)
  handlers/                 ← HTTP layer: parse request, validate, call service
  services/                 ← Business logic: orchestration, calculations
  repositories/             ← Database layer: raw SQL queries via pgx
  models/                   ← Data structures (structs + JSON tags)
  utils/
    cors.go                 ← CORS middleware config
    logger.go               ← Request logging
migrations/
  001_create_tables.sql     ← Full schema (run once)
  002_seed_data.sql         ← Sample drugs, tests, patients (run once)
```

---

## Database Design

The schema is fully normalised to **3NF** (Third Normal Form).

### Entity Relationship Diagram

```
drug_master ──── drug_variants
                     │
patients ──── visits ┼──── prescriptions (→ drug_variants)
                     ├──── lab_tests
                     ├──── notes
                     └──── billing
                     
lab_test_master (independent price catalog for lab tests)
```

### Table Descriptions

| Table | Purpose |
| :--- | :--- |
| `drug_master` | The official list of drug names (e.g., "Paracetamol") |
| `drug_variants` | Each drug's available strengths and unit prices (e.g., "500mg — $0.50") |
| `lab_test_master` | Official catalog of available lab tests with prices |
| `patients` | Registered patient demographic data |
| `visits` | Each clinic encounter, linked to a patient. Stores consultation fee |
| `prescriptions` | Each prescribed drug for a visit, linked to a `drug_variant` |
| `lab_tests` | Each ordered lab test for a visit |
| `notes` | Free-text clinical finding notes for a visit |
| `billing` | The calculated financial summary for a visit |

### Key Design Decisions
- **`drug_master` + `drug_variants` separation**: A single drug like "Amoxicillin" has many strengths (250mg, 500mg) at different prices. Splitting them into two tables (master + variants) avoids data duplication and correctly models the real-world pharmacy catalog.
- **`drug_variant_id` in `prescriptions`**: Prescriptions link directly to a specific variant (not just the drug), ensuring the exact price and strength are always recorded.
- **`billing` as a snapshot**: The billing table stores the *calculated totals* at the time of saving. This is a deliberate "snapshot" pattern — if prices change later, old invoices are unaffected.

---

## Complete Feature List

### 🤖 AI Features
| Feature | Description |
| :--- | :--- |
| **AI Clinical Text Parser** | Paste or dictate clinical notes; GPT-4o extracts structured drugs, lab tests, and notes in JSON |
| **Meaningful Data Detection** | AI identifies if input is non-medical (e.g., "hello") and signals a fallback to manual mode |
| **Voice-to-Note (Whisper)** | Microphone button records doctor's speech; OpenAI Whisper transcribes it into the notes box |
| **Clinical Decision Support (CDS)** | After parsing, a second AI call suggests supplementary drugs, tests, and patient advice with rationale |
| **Add Advice to Notes** | Each CDS advice point has a one-click "Integrate" button to append it to the clinical notes field |
| **Add Suggested Drugs/Tests** | CDS-suggested items can be added to the current prescription/lab-test list with one click |

### 💊 Clinical Console (ParseNotesPage)
| Feature | Description |
| :--- | :--- |
| **Unified Input Screen** | Single screen for patient identity, consultation fee, and clinical notes |
| **AI Extraction** | Parses notes into a structured verification panel showing drugs, tests, and clinical summary |
| **Drug Autocomplete** | Debounced (300ms) real-time search of the master drug catalog as you type |
| **Lab Test Autocomplete** | Same debounced search for the laboratory test catalog |
| **Drug Reconciliation** | Unmatched drugs show a "Reconcile" button; doctor searches and selects the correct variant and price |
| **Lab Test Reconciliation** | Same reconciliation flow for lab tests, showing test price from master catalog |
| **Variant Selection** | Once a drug is matched, all available strengths/prices are shown for selection |
| **Manual Drug Entry** | "+ Add Item" button lets doctors add drugs without AI, with full autocomplete support |
| **Manual Test Entry** | "+ Add Item" for lab tests with the same search and reconcile workflow |
| **Editable Fields** | All extracted fields (drug name, dosage, frequency, duration, notes) are editable inline |
| **Clinical Audit Alert** | Yellow warning banner if unreconciled items exist — explains $0.00 billing impact |
| **Synchronize Record** | Saves the visit, prescriptions, lab tests, and notes to the database in one action |

### 🔐 Validation & Error Handling
| Feature | Description |
| :--- | :--- |
| **Client-Side Form Validation** | Checks fee range (0–$10,000), drug duration (1–365 days), and patient selection before any network call |
| **Validation Error Banner** | Bullet-point list of every specific issue displayed before save |
| **Server-Side Validation** | Go handler rejects negative fees, missing patient IDs, and fees over $100,000 |
| **Network Timeout Guard** | 15-second `AbortController` timeout on the synchronise call; shows "Request timed out" message |
| **AI Fallback Mode** | If AI returns no meaningful data, a warning banner appears and manual entry mode is enabled |
| **Null-Safe AI Parsing** | Frontend always defaults to `drugs: [], lab_tests: []` even if AI omits fields |

### 🧾 Billing & Invoice
| Feature | Description |
| :--- | :--- |
| **Auto-calculated Bill** | `GetOrCreateBill` self-heals prices: if a prescription was saved at $0, it re-queries the master catalog |
| **Unmatched Item Filtering** | Only items with `price > 0` (i.e., reconciled items) appear on the final invoice |
| **Professional Invoice UI** | Dark header, patient details, line-item table with classification columns |
| **Grand Total Calculation** | Consultation fee + drug totals + test totals |
| **PDF Export** | `html2canvas` + `jsPDF` renders the invoice DOM node to a downloadable A4 PDF |
| **Browser Print** | Native browser print dialog available for quick physical copies |

### 👤 Patient & Visit Management
| Feature | Description |
| :--- | :--- |
| **Patient Registration** | Register new patients with name, age, gender, and phone number |
| **Visits List** | Dashboard showing all clinical visits across all patients with date and patient name |
| **Visit Details Page** | View the clinical summary, prescriptions, lab tests, and notes for any past visit |
| **Link to Billing** | Each visit detail page has a direct "Generate Invoice" button |

### 📦 Master Data Management
| Feature | Description |
| :--- | :--- |
| **Drug Management** | Add new drugs and their strength/price variants to the system |
| **Lab Test Management** | Add, view, and update lab test names and prices in the catalog |
| **Autocomplete Backend** | `/master/autocomplete?q=` endpoint uses `ILIKE` for fast partial-match search |

---

## Clinical Workflow (Step-by-Step)

This is the primary workflow a doctor follows for every patient visit.

```
STEP 1 ── Register/Select Patient
          └─ Go to "Register Patient" if new
          └─ Select from dropdown in Clinical Console if existing

STEP 2 ── Set Consultation Fee
          └─ Default $50.00, editable
          └─ Validated: must be 0–$10,000

STEP 3 ── Enter Clinical Notes
          Option A: Type notes manually in the text area
          Option B: Click the 🎤 Microphone button
                    └─ Speak naturally ("Patient has fever, prescribe Paracetamol 500mg")
                    └─ Whisper API transcribes → text appears in notes box

STEP 4 ── Click "Extract Intelligence"
          └─ GPT-4o reads the notes
          └─ Returns structured JSON:
             { drugs: [...], lab_tests: [...], notes: "...", meaningful_data: true/false }
          └─ If meaningful_data = false → Warning banner shown, switch to manual mode

STEP 5 ── Verify & Reconcile (Verification Panel appears)
          For each drug:
            └─ If matched in master catalog → Shows strength + price ✅
            └─ If NOT matched → Shows "Reconcile" button
                └─ Doctor types in search box → Autocomplete returns matches
                └─ Doctor selects drug → Variants (strengths/prices) shown
                └─ Doctor selects variant → Drug is finalized ✅
          For each lab test:
            └─ Same reconciliation flow
          
          Doctor can also:
            └─ Edit dosage, frequency, duration inline
            └─ Delete any item
            └─ Add new drugs/tests manually with "+ Add Item"

STEP 6 ── Review AI Clinical Decision Support Panel
          └─ Second GPT-4o call runs after parsing
          └─ Shows: Suggested supplementary drugs (with reasons)
                    Suggested diagnostic tests (with reasons)
                    Patient care advice
          └─ Doctor can click ➕ to add any suggestion to the prescription
          └─ Doctor can click ➕ on advice to append it to clinical notes

STEP 7 ── Review Warnings (if any)
          └─ "Clinical Audit Alert" (amber): Unreconciled items will be $0.00 on invoice
          └─ "Validation Issues" (red): Form errors must be fixed before saving

STEP 8 ── Click "Synchronize Record"
          └─ Client-side validation runs (fee, duration, patient selection)
          └─ If valid: POST /visits/ → creates visit
          └─ POST /save-analysis → saves prescriptions, lab tests, notes
          └─ 15-second timeout guard is active
          └─ On success → navigates to Visit Details page

STEP 9 ── View Visit Details
          └─ Shows all clinical data for the visit
          └─ "Generate Invoice" button → navigates to Billing Page

STEP 10 ─ Generate Invoice
          └─ GET /billing/visit/:id → auto-calculates or fetches bill
          └─ Only reconciled items (price > 0) appear as line items
          └─ Shows: Consultation fee, drugs, lab tests, grand total
          └─ "Export PDF" → downloads A4 invoice PDF
          └─ "Print" → browser print dialog
```

---

## API Reference

All endpoints are prefixed with `http://localhost:8080`.

### Patients
| Method | Path | Description |
| :--- | :--- | :--- |
| `POST` | `/patients/` | Register a new patient |
| `GET` | `/patients/` | Get all patients |
| `GET` | `/patients/:id` | Get a single patient by ID |

### Visits
| Method | Path | Description |
| :--- | :--- | :--- |
| `POST` | `/visits/` | Create a new visit (validated: fee, patient_id) |
| `GET` | `/visits/` | Get all visits |
| `GET` | `/visits/:id` | Get a single visit |
| `GET` | `/visits/patient/:patient_id` | Get all visits for a patient |

### Billing
| Method | Path | Description |
| :--- | :--- | :--- |
| `POST` | `/billing/` | Manually create a bill |
| `GET` | `/billing/visit/:visit_id` | Get or auto-calculate a bill for a visit |

### Prescriptions & Lab Tests
| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/prescriptions/visit/:visit_id` | Get all prescriptions for a visit |
| `POST` | `/lab-tests/` | Add lab tests |
| `GET` | `/lab-tests/visit/:visit_id` | Get all lab tests for a visit |
| `GET` | `/lab-tests/available` | Get available master lab tests |

### AI & Parsing
| Method | Path | Body | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/parse-input` | `{ "text": "..." }` | Parse clinical notes with GPT-4o |
| `POST` | `/save-analysis` | `{ visit_id, drugs, lab_tests, notes }` | Save all parsed data |
| `POST` | `/transcribe` | `multipart/form-data: file` | Transcribe audio via Whisper |
| `POST` | `/ai-suggestions` | ParseResponse JSON | Get clinical CDS suggestions |

### Master Catalog
| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/master/autocomplete?q=search` | Real-time ILIKE search of drugs and tests |
| `GET` | `/master/drugs` | Get all master drugs |
| `POST` | `/master/drugs` | Add a new drug |
| `POST` | `/master/variants` | Add a drug variant (strength + price) |
| `GET` | `/master/tests` | Get all lab tests |
| `POST` | `/master/tests` | Add a new lab test |
| `PUT` | `/master/tests/:id` | Update a lab test price |

---

## Frontend Pages

| Page | Route | Description |
| :--- | :--- | :--- |
| `ParseNotesPage` | `/` | The primary Clinical Console — AI parsing, verification, synchronise |
| `RegisterPatientPage` | `/register` | Register a new patient |
| `VisitsListPage` | `/visits` | Dashboard of all visits |
| `VisitDetailsPage` | `/visit/:visitId` | Full clinical record for a visit |
| `BillingPage` | `/billing/:visitId` | Professional invoice with PDF export |
| `MasterManagementPage` | `/master` | Manage drug and lab test catalogs |

---

## AI Integration Deep Dive

### 1. Clinical Text Parser (`ParseMedicalText`)
- **Model**: `gpt-4o-mini`
- **Input**: Raw clinical note text
- **Prompt strategy**: Explicit JSON format specification in the system prompt, with rules for dosage formatting, strength extraction, and the `meaningful_data` flag
- **Output**: `{ drugs[], lab_tests[], notes, meaningful_data }`
- **Fallback**: If `meaningful_data = false`, the frontend activates manual entry mode

### 2. Voice Transcription (`TranscribeAudio`)
- **Model**: `whisper-1`
- **Input**: Audio blob (WebM format from browser MediaRecorder API)
- **Transport**: `multipart/form-data` to `/transcribe`
- **Output**: Transcribed text, appended to the notes text area

### 3. Clinical Decision Support (`GetClinicalSuggestions`)
- **Model**: `gpt-4o-mini`
- **Input**: The currently parsed visit data (drugs, tests, notes)
- **Prompt strategy**: Role-played as "senior clinical consultant", instructed to return max 2–3 items per category to avoid overwhelming the doctor
- **Output**: `{ suggested_drugs[], suggested_tests[], advice[] }`
- **Frontend**: Displayed in a separate "AI Clinical Decision Support" panel; each item has a ➕ add button

### JSON Safety
All AI responses are passed through `cleanJSON()` which strips markdown fences (` ```json `) before `json.Unmarshal`, preventing common AI formatting failures.

---

## Error Handling & Validation

### Client-Side (`validateForm` in ParseNotesPage)
Runs on every "Synchronize" click before any network call:
- ❌ No patient selected
- ❌ Consultation fee is negative or NaN
- ❌ Consultation fee exceeds $10,000
- ❌ Any drug has `duration_days < 1` or `> 365`

Errors are displayed as a bullet-point list in a red banner above the save button.

### Server-Side (`CreateVisitHandler`)
Even if the frontend is bypassed (e.g., via direct API call):
- ❌ `patient_id <= 0` → `400 Bad Request`
- ❌ `consultation_fee < 0` → `400 Bad Request`
- ❌ `consultation_fee > 100,000` → `400 Bad Request`

### Network Resilience
- `AbortController` timeout: 15 seconds on the synchronise operation
- If triggered: spinner is cleared, `savingTimedOut` state is set, error message shown
- `AbortError` is caught separately from general API errors to avoid duplicate error messages

### AI Null Safety
- All AI response arrays default to `[]` if absent: `data.drugs || []`
- `meaningful_data` defaults to `true` if not returned (backward compatible)

---

## Project Structure

```
AI-Clinic-System/
├── Backend/
│   ├── cmd/server/
│   │   └── main.go                  ← Entry point & dependency injection
│   ├── internal/
│   │   ├── ai/
│   │   │   └── openai.go            ← All OpenAI API functions
│   │   ├── handlers/
│   │   │   ├── ai_handler.go        ← /ai-suggestions, /transcribe handlers
│   │   │   ├── billing_handler.go
│   │   │   ├── lab_test_handler.go
│   │   │   ├── master_handler.go    ← /master/autocomplete handler
│   │   │   ├── parse_handler.go     ← /parse-input, /save-analysis handlers
│   │   │   ├── patient_handler.go
│   │   │   ├── prescription_handler.go
│   │   │   └── visit_handler.go     ← Includes server-side validation
│   │   ├── models/
│   │   │   ├── billing.go
│   │   │   ├── master.go            ← AutocompleteResponse model
│   │   │   ├── note.go
│   │   │   ├── parse.go             ← ParseResponse with meaningful_data flag
│   │   │   ├── patient.go
│   │   │   ├── prescription.go
│   │   │   └── visit.go
│   │   ├── repositories/
│   │   │   ├── db.go                ← PostgreSQL connection pool
│   │   │   ├── billing_repository.go
│   │   │   ├── lab_test_repository.go
│   │   │   ├── master_repository.go ← SearchMaster (ILIKE autocomplete)
│   │   │   ├── patient_repository.go
│   │   │   ├── prescription_repository.go
│   │   │   └── visit_repository.go
│   │   ├── services/
│   │   │   ├── ai_service.go
│   │   │   ├── billing_service.go   ← Self-healing price reconciliation
│   │   │   ├── lab_test_service.go
│   │   │   ├── master_service.go
│   │   │   ├── parse_service.go
│   │   │   ├── patient_service.go
│   │   │   ├── prescription_service.go
│   │   │   └── visit_service.go
│   │   └── utils/
│   │       ├── cors.go
│   │       └── logger.go
│   ├── migrations/
│   │   ├── 001_create_tables.sql
│   │   └── 002_seed_data.sql
│   ├── .env                         ← (create this — not committed)
│   └── go.mod
│
└── Frontend/
    ├── src/
    │   ├── pages/
    │   │   ├── ParseNotesPage.jsx   ← Main Clinical Console (~800 lines)
    │   │   ├── BillingPage.jsx      ← Invoice with PDF export
    │   │   ├── VisitDetailsPage.jsx
    │   │   ├── VisitsListPage.jsx
    │   │   ├── RegisterPatientPage.jsx
    │   │   └── MasterManagementPage.jsx
    │   ├── services/
    │   │   └── api.js               ← All Axios API call functions
    │   ├── App.jsx                  ← React Router routes
    │   ├── main.jsx
    │   └── index.css                ← Global Tailwind + custom styles
    ├── index.html
    ├── tailwind.config.js
    └── package.json
```

---

## Environment Variables

Create a `.env` file in the `Backend/` directory:

```env
# PostgreSQL connection string
DATABASE_URL=postgres://username:password@localhost:5432/clinic_db

# OpenAI API key (required for AI features)
OPENAI_API_KEY=sk-...

# Optional: server port (defaults to 8080)
PORT=8080
```

---

## Setup & Installation

### Prerequisites
- Go 1.22+
- Node.js 18+
- PostgreSQL 15+
- An OpenAI API key with access to `gpt-4o-mini` and `whisper-1`

### 1. Database Setup
```sql
-- Connect to PostgreSQL and create the database
CREATE DATABASE clinic_db;
```
```bash
# Run migrations
psql -U your_user -d clinic_db -f Backend/migrations/001_create_tables.sql
psql -U your_user -d clinic_db -f Backend/migrations/002_seed_data.sql
```

### 2. Backend Setup
```bash
cd Backend

# Create your environment file
cp .env.example .env
# Edit .env with your DATABASE_URL and OPENAI_API_KEY

# Install Go dependencies
go mod tidy

# Run the backend server
go run cmd/server/main.go
# Server starts on http://localhost:8080
```

### 3. Frontend Setup
```bash
cd Frontend

# Install Node dependencies
npm install

# Start the Vite development server
npm run dev
# Frontend starts on http://localhost:5173
```

### 4. Open in Browser
Navigate to **http://localhost:5173** and you're ready to go.

---

## Known Limitations & Future Improvements

| Area | Current Status | Proposed Improvement |
| :--- | :--- | :--- |
| **Authentication** | None — open access | JWT-based login, role-based access (Doctor / Admin) |
| **AI Privacy** | Raw notes sent to OpenAI | Anonymise patient identifiers before sending to 3rd party |
| **AI Reliability** | Single-pass, no retry | Exponential backoff retry logic on AI failures |
| **Search Performance** | `ILIKE` (linear scan) | PostgreSQL `pg_trgm` trigram GIN index for sub-millisecond search |
| **Transactions** | Multi-step saves not atomic | Wrap `save-analysis` in a single `BEGIN...COMMIT` SQL transaction |
| **State Persistence** | Lost on browser refresh | `localStorage` Auto-Save Draft on every keystroke |
| **Component Size** | `ParseNotesPage.jsx` ~800 lines | Split into `VerificationPanel`, `AIInsights`, `IdentitySection` components |
| **Test Coverage** | Zero | Unit tests (Go `testing` package), integration tests, React Testing Library |
| **Audit Logging** | None | Log every clinical action with timestamp and user ID |

---

## Acknowledgements

- **OpenAI** — GPT-4o-mini and Whisper APIs for AI intelligence
- **Gin-Gonic** — Fast and lightweight Go HTTP framework
- **Lucide React** — Beautiful, consistent icon library
- **html2canvas + jsPDF** — Client-side PDF generation without a server

---

*Built with ❤️ for the modern, AI-augmented clinical workflow.*
