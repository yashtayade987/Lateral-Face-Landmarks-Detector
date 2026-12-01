# CephaMetrics AI™ | Facial Soft-Tissue Profile Analysis System

> **A Clinical Photogrammetry & Orthodontic Research Platform**  
> Based on baseline normative research:  
> *"Photographic Profile Analysis in Preschool Children of Thiruvananthapuram, Kerala"*  
> *International Journal of Clinical Pediatric Dentistry*, 2019;12(2):111–115.

---

## 🔬 Scientific Background & Clinical Rationale

In pediatric dentistry and interceptive orthodontics, evaluating facial soft-tissue profiles in early childhood (3 to 5 years) is essential for monitoring craniofacial growth patterns, identifying skeletal class tendencies (Class II / Class III), and formulating early interceptive guidance. Conventional cephalometric radiography exposes pediatric patients to ionizing radiation; standardized lateral facial profile photogrammetry offers a safe, reproducible, non-invasive alternative.

**CephaMetrics AI™** implements the exact 10 facial profile parameters and anatomical landmark loci defined in the landmark pediatric study by **Bhawna Gautam, Sheela Sreedharan, and Suchithra M. Seetha (2019)** at the Department of Pedodontics, Government Dental College, Thiruvananthapuram.

---

## 📐 The 10 Facial Profile Measurements

| # | Parameter | Type | Unit | Anatomical Loci | Norm (Mean ± SD) | Clinical Significance |
|---|---|---|---|---|---|---|
| **1** | **Profile Angle** | Angle | `°` | Glabella (G), Subnasale (Sn), Pogonion (Pog') | 168.4° ± 5.2° | Total soft-tissue facial convexity; differentiates Class II vs Class III tendencies. |
| **2** | **Nasolabial Angle** | Angle | `°` | Columella (Cm), Subnasale (Sn), Labrale Superius (Ls) | 104.2° ± 8.6° | Upper lip support and maxillary incisor inclination. |
| **3** | **Nasofrontal Angle** | Angle | `°` | Glabella (G), Nasion (N'), Pronasale (Prn) | 132.8° ± 6.4° | Forehead contour to nasal bridge transition. |
| **4** | **Nasofacial Angle** | Angle | `°` | Facial Plane (G–Pog') vs Nasal Dorsum (N'–Prn) | 32.5° ± 4.1° | Nasal prominence relative to total vertical facial plane. |
| **5** | **Nasomental Angle** | Angle | `°` | Nasion (N'), Pronasale (Prn), Pogonion (Pog') | 128.6° ± 5.8° | Nasal projection relative to anterior chin button. |
| **6** | **Mentocervical Angle** | Angle | `°` | Cervical/Throat (C), Menton (Me'), Pogonion (Pog') | 114.3° ± 7.2° | Lower face transition into submental neck-throat column. |
| **7** | **Maxillary Sulcus Contour** | Contour | `°` | Subnasale (Sn), Point A' Sulcus, Labrale Superius (Ls) | 138.4° ± 8.9° | Upper lip curl and alveolar arch prominence. |
| **8** | **Mandibular Sulcus Contour** | Contour | `°` | Labrale Inferius (Li), Point B' Sulcus, Pogonion (Pog') | 126.7° ± 9.3° | Mentolabial groove depth and mentalis muscle activity. |
| **9** | **Throat Length** | Linear | `mm` | Cervical Neck-Throat Point (C) to Menton (Me') | 42.1 ± 4.8 mm | Submental support and horizontal mandibular development. |
| **10** | **Upper & Lower Lip Projections** | Linear | `mm` | Ls & Li perpendicular to Sn–Pog' Reference Line | Upper: 3.8 ± 1.4 mm<br>Lower: 2.4 ± 1.2 mm | Bimaxillary protrusion/retrusion relative to aesthetic line. |

---

## 💻 Tech Stack & Architectural Design

- **Framework:** React 19 + TypeScript + Vite
- **Styling:** Tailwind CSS (Custom medical palette, light/dark themes, print media queries)
- **State Management:** Zustand (reactive store for analysis selection, landmark highlighting, pan/zoom)
- **Charts:** Recharts (Activity time-series, biometric comparison bar charts, and symmetry polygons)
- **Icons:** Lucide React
- **Forms & Validation:** React Hook Form
- **Reporting & Export:** jsPDF, html2canvas, and client-side CSV generator

---

## 📂 Project Structure

```text
src/
├── assets/                 # Vector silhouettes, medical sample profiles
├── components/
│   ├── common/             # Button, Badge, Card, Modal, Tooltip
│   ├── dashboard/          # KpiCard, RecentAnalysesTable, ActivityChart, MeasurementOverviewChart
│   ├── facial-analysis/    # ProfileCanvasViewer, ViewerToolbar, LandmarkLegend
│   ├── layout/             # AppLayout, Sidebar, Header
│   ├── measurements/       # MeasurementCard, MeasurementSummaryTable, MeasurementChart
│   ├── reports/            # ReportPreview, PDF & print export actions
│   └── upload/             # ImageUploader, PatientForm, QualityChecklist, AnalysisProgressModal
├── data/
│   ├── landmarksConfig.ts  # 13 anatomical landmarks with coordinates & metadata
│   ├── mockAnalyses.ts     # Pre-populated research cases with verified coordinates
│   ├── mockMeasurements.ts # Calculation algorithms and Z-score deviation logic
│   ├── mockPatients.ts     # Pediatric cohort records with parental consent
│   └── researchDataset.ts  # IJCPD 2019 baseline norms (Gautam et al.)
├── pages/
│   ├── Dashboard.tsx       # KPI overview & quick action shortcuts
│   ├── NewAnalysis.tsx     # Image upload, consent, simulated 5-stage AI pipeline
│   ├── AnalysisResults.tsx # Interactive viewer, 10 parameter cards, summary table
│   ├── AnalysisHistory.tsx # Filterable audit log of all photogrammetric cases
│   ├── PatientRecords.tsx  # Pediatric patient management & history
│   ├── MeasurementReference.tsx # Educational & scientific reference guide
│   ├── Reports.tsx         # Clinical report previewer & PDF download
│   └── Settings.tsx        # Theme toggle, dataset configuration, API staging
├── services/
│   ├── apiClient.ts        # Prepared abstraction for FastAPI/Laravel backend
│   ├── analysisService.ts  # Simulated analysis pipeline & localStorage persistence
│   ├── patientService.ts   # Patient CRUD service
│   └── reportService.ts    # Report packaging & CSV/PDF generators
└── store/
    ├── useAppStore.ts      # Pan/zoom, landmark highlighting, measurement selection
    └── useThemeStore.ts    # Light/Dark mode state
```

---

## 🚀 Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Run Development Server
```bash
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.

### 3. Production Build
```bash
npm run build
npm run preview
```

---

## 🔌 Future Backend & AI Integration (FastAPI / Laravel)

The service layer (`src/services/apiClient.ts`, `src/services/analysisService.ts`) is architected with clear boundaries to allow seamless replacement of mock data with live REST API endpoints:

- `POST /api/analyses` — Create analysis record
- `POST /api/analyses/{id}/upload` — Upload lateral photographic profile
- `POST /api/analyses/{id}/process` — Trigger Python OpenCV landmark inference
- `GET  /api/analyses/{id}` — Fetch detected landmarks & calculated metrics
- `GET  /api/analyses/{id}/measurements` — Fetch quantitative measurements
- `GET  /api/patients` & `POST /api/patients` — Patient records management
- `GET  /api/reports/{id}` — Fetch clinical report package

---

## ⚖️ Ethical & Clinical Notice

*This software is currently in frontend prototype staging. All landmark localizations and measurements rendered in demonstration mode are simulated test coordinates designed to validate clinical workflow, user interface interactivity, and reporting architecture. No real medical diagnoses or treatment decisions should be based on simulated output without full clinical correlation by a qualified specialist.*

