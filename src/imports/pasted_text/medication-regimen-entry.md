Stage 4: Medication Regimen Entry, Bulk Input & OCR Prescription Scanner
This stage allows clinicians or pharmacists to add medications via structured form, bulk CSV/text paste, or camera-based prescription OCR.

1. Technical Implementation Blueprint
A. OCR & Text Processing Pipeline
[Prescription Image / Photo]
             ↓
[Tesseract OCR / AWS Textract / Cloud Vision API]
             ↓
[Raw Unstructured Bounding Boxes / Text Lines]
             ↓
[Regex & Named Entity Recognition (NER) Agent]
  - Extracts: Brand Name, Strength (mg/mcg), Form (Tab/Cap), Frequency (OD/BD/TID)
             ↓
[Medication Entry Payload Generator]
B. Pydantic Data Schema (FastAPI Backend)
Python
from enum import Enum
from typing import List, Optional
from pydantic import BaseModel, Field


class MedicationCategory(str, Enum):
  PRESCRIPTION = "prescription"
  OTC = "otc"
  HERBAL_AYURVEDIC = "herbal"
  VITAMIN_SUPPLEMENT = "supplement"


class AdministrationRoute(str, Enum):
  ORAL = "oral"
  INTRAVENOUS = "iv"
  TOPICAL = "topical"
  INHALATION = "inhalation"
  SUBLINGUAL = "sublingual"


class MedicationItem(BaseModel):
  raw_input_name: str = Field(..., example="Telma-H 40/12.5")
  normalized_brand_name: Optional[str] = Field(None, example="Telma-H")
  active_ingredients: List[str] = Field(
      default_factory=list, example=["Telmisartan", "Hydrochlorothiazide"]
  )
  strength: str = Field(..., example="40mg + 12.5mg")
  dose: str = Field(..., example="1 tablet")
  route: AdministrationRoute = AdministrationRoute.ORAL
  frequency: str = Field(..., example="Once daily (Morning)")
  duration_days: Optional[int] = Field(None, example=30)
  indication: Optional[str] = Field(None, example="Essential Hypertension")
  category: MedicationCategory = MedicationCategory.PRESCRIPTION
  is_prescribed_here: bool = True  # False if current OTC / outside hospital


class MedicationRegimenPayload(BaseModel):
  patient_id: str
  medications: List[MedicationItem] = Field(..., min_items=1)
C. API Contract
Endpoint 1 (OCR Extraction): POST /api/v1/medications/ocr-extract (Accepts multipart/form-data image file)

Endpoint 2 (Regimen Submission): POST /api/v1/medications/validate-regimen (Accepts JSON list of items)

2. Figma AI / UI Prompt for Stage 4
Plaintext
Role & Goal: Design the comprehensive Medication Regimen Entry & OCR Prescription Ingestion Interface (1440x900px) for the "MediGuard" Doctor Portal.

1. Layout & Header:
- Top breadcrumbs: "Dashboard > Patient PAT-IND-2026-0941 > Medication Regimen Entry"
- Page Title: "Complete Patient Medication Regimen"
- Subtitle: "Enter all concurrent prescription, OTC, vitamins, and traditional/herbal medicines for polypharmacy analysis."
- Top Mode Switcher (Tab Buttons):
  * [Tab 1: Structured Manual Entry - Active]
  * [Tab 2: Smart OCR Prescription Upload (Camera / File Icon)]
  * [Tab 3: Bulk Text / Rx Fast Paste]

2. Main Content Split View (8 cols / 4 cols):

- Left Column (8 cols) - Active Medication Regimen Builder:
  * Top Quick-Add Bar:
    - Search input: "Type Brand or Generic Name (e.g., Ecosprin, Losar, Ashwagandha)..."
    - Strength dropdown: "50 mg", Route: "Oral", Frequency: "OD (Once Daily)", Category: [Prescription ▾]
    - Primary Button: [+ Add to Regimen]
  * Active Medications Table (List of added drugs with drag-and-drop handles):
    - Item 1 (Rx): "Telma-H" | Active: Telmisartan 40mg + HCTZ 12.5mg | Oral | Once daily | Tag: [Prescription] | Actions: [Edit] [Delete]
    - Item 2 (Rx): "Metformin Hydrochloride" | 500 mg | Oral | Twice daily | Tag: [Prescription] | Actions: [Edit] [Delete]
    - Item 3 (Rx): "Ecosprin" | Active: Aspirin 75 mg | Oral | Once daily | Tag: [Prescription] | Actions: [Edit] [Delete]
    - Item 4 (OTC): "Combiflam" | Active: Ibuprofen 400mg + Paracetamol 325mg | SOS | Tag: [OTC Analgesic] | Actions: [Edit] [Delete]
    - Item 5 (Herbal): "Ashwagandha Churna" | Active: Withania somnifera 500mg | Oral | Bedtime | Tag: [Ayurvedic / Herbal] | Actions: [Edit] [Delete]
  * Regimen Metrics Footer:
    - "Total Active Agents: 5 Medicines (3 Rx, 1 OTC, 1 Herbal)" -> High Polypharmacy Threshold Badge.

- Right Column (4 cols) - Dual Ingestion & OCR Scanner Card:
  * Top Card: "Instant Prescription OCR & Digitizer"
    - Dashed drag-and-drop file upload zone: [Upload Prescription Image / PDF]
    - Mini preview of scanned prescription with highlighted OCR bounding boxes over medicine names.
    - Status pill: "✓ 4 Medicines Extracted from Image"
    - Action button: [Review & Append Extracted Drugs (Outline Blue)]
  * Bottom Card: "LASA & Formulation Instant Pre-Check"
    - Green check indicator: "3 of 5 active generic salts verified in CDSCO / RxNorm registry."
    - Amber warning notice: "Combiflam (Ibuprofen) detected alongside Aspirin. Potential duplicate NSAID / GI risk flagged for next stage."

3. Bottom Floating Action Bar:
- Left: "Ready to run multi-drug interaction and personalized risk screening."
- Right: [Back to Patient Profile], [Run Interaction & Polypharmacy Engine -> (Primary Large Navy Button)].