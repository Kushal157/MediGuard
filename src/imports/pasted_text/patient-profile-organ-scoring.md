Stage 3: Patient Profile, Comorbidities & Organ Lab ScoringThis stage collects patient context, calculates organ clearance metrics, and classifies baseline physiological vulnerability.1. Technical Implementation BlueprintA. Pharmacokinetic Scoring & Staging LogicRenal clearance is calculated using the CKD-EPI (2021 Creatinine) equation to avoid ethnic bias:$$\text{eGFR} = 142 \times \min\left(\frac{S_{\text{cr}}}{\kappa}, 1\right)^\alpha \times \max\left(\frac{S_{\text{cr}}}{\kappa}, 1\right)^{-1.200} \times 0.9938^{\text{Age}} \times [1.012 \text{ if female}]$$Where:$\kappa = 0.7$ (females), $0.9$ (males)$\alpha = -0.241$ (females), $-0.302$ (males)$S_{\text{cr}}$ = Serum Creatinine ($\text{mg/dL}$)Hepatic Risk Stratification: Child-Pugh Score based on Total Bilirubin, Serum Albumin, INR, Ascites, and Encephalopathy (Class A, B, or C).B. Pydantic Data Schema (FastAPI Backend)Pythonfrom enum import Enum
from typing import List, Optional
from pydantic import BaseModel, Field


class BiologicalSex(str, Enum):
  MALE = "male"
  FEMALE = "female"
  OTHER = "other"


class RenalStatus(str, Enum):
  NORMAL = "normal"  # eGFR >= 90
  MILD_CKD = "mild"  # eGFR 60-89
  MODERATE_CKD = "moderate"  # eGFR 30-59
  SEVERE_CKD = "severe"  # eGFR 15-29
  ESRD = "esrd"  # eGFR < 15


class HepaticStatus(str, Enum):
  NORMAL = "normal"
  CHILD_PUGH_A = "mild_impairment"
  CHILD_PUGH_B = "moderate_impairment"
  CHILD_PUGH_C = "severe_impairment"
  UNKNOWN = "unknown"


class PatientProfileCreate(BaseModel):
  patient_id: str = Field(..., example="PAT-IND-2026-0941")
  abha_id: Optional[str] = Field(None, example="91-2345-6789-0123")
  age: int = Field(..., ge=0, le=125, example=62)
  sex: BiologicalSex
  weight_kg: float = Field(..., ge=2.0, le=300.0, example=68.5)
  height_cm: float = Field(..., ge=30.0, le=250.0, example=170.0)
  serum_creatinine: Optional[float] = Field(None, example=1.8)  # mg/dL
  calculated_egfr: Optional[float] = Field(None, example=38.4)  # mL/min/1.73m2
  renal_impairment: RenalStatus = RenalStatus.MODERATE_CKD
  hepatic_impairment: HepaticStatus = HepaticStatus.NORMAL
  pregnancy_status: bool = False
  lactation_status: bool = False
  known_allergies: List[str] = Field(
      default_factory=list, example=["Penicillin", "Sulfa drugs"]
  )
  comorbidities: List[str] = Field(
      default_factory=list,
      example=[
          "Type 2 Diabetes Mellitus",
          "Hypertension",
          "Chronic Kidney Disease Stage 3b",
      ],
  )
C. API ContractEndpoint: POST /api/v1/patientsHeaders: Authorization: Bearer <JWT>, Content-Type: application/jsonResponse: 201 Created with computed BMI, body surface area (BSA), and CKD staging summary.2. Figma AI / UI Prompt for Stage 3PlaintextRole & Goal: Generate a pixel-perfect, highly responsive Clinical Patient Profile & Organ Function Intake Screen (1440x900px) for the "MediGuard" Doctor Portal.

1. Layout & Header:
- Top breadcrumbs: "Dashboard > Patient Directory > New Patient Assessment (PAT-IND-2026-0941)"
- Page Header: "Patient Context & Physiological Vitals" with subtitle: "Input baseline renal, hepatic, and metabolic factors to dynamically calibrate medication interaction thresholds."
- Top Right Controls: [Save Draft], [Auto-Fetch from ABHA ID (Button with green check badge)].

2. Left Column (7 cols) - Clinical Context Form:
- Section 1: Demographics
  * Inputs: Patient ID, ABHA Health ID, Full Name, Age (62), Biological Sex (Segmented selector: Male / Female / Other), Weight (68.5 kg), Height (170 cm), Auto-computed BMI badge (23.7 kg/m² - Normal).
- Section 2: Comorbidities & Pre-existing Conditions
  * Multi-select tag input with auto-complete: [Type 2 Diabetes ×] [Hypertension ×] [CKD Stage 3b ×] [+ Add Condition].
- Section 3: Allergies & Sensitivities
  * Warning red-accented tag input: [Penicillin (Severe Anaphylaxis) ×] [Sulfonamides ×] [+ Add Allergy].
- Section 4: Special Status Toggles
  * Switch: Pregnancy Status (Disabled for Male), Lactation (Disabled), Smoker/Alcohol flag.

3. Right Column (5 cols) - Organ Clearance & Vulnerability Calculator:
- Widget 1: Renal Function Engine (CKD-EPI 2021)
  * Serum Creatinine Input: "1.8 mg/dL"
  * Large visual gauge / progress bar showing Calculated eGFR: "38.4 mL/min/1.73m²"
  * Pill Badge: [🟠 CKD Stage 3b - Moderate to Severe Impairment]
  * Micro-insight note: "Renally cleared drugs (e.g., Metformin, Enoxaparin) require automatic dose/interaction risk amplification."
- Widget 2: Hepatic Impairment Classifier
  * Dropdown selector: "Child-Pugh Score / Clinical Assessment" -> Selected: "Class A (Mild / Normal clearance)"
  * Quick lab fields: Total Bilirubin (0.9 mg/dL), ALT/AST (24/28 U/L), Albumin (4.1 g/dL).
- Widget 3: Contextual Vulnerability Summary Card
  * Amber tinted card summarizing risk multipliers:
    * Age Factor: >60 Years (1.2x Risk Multiplier)
    * Renal Clearance: Impaired (1.8x Toxicity Multiplier)
    * Organ Burden Index: Moderate-High (Elevated susceptibility to ADRs)

4. Footer Actions:
- Left: "MediGuard is a decision-support prototype. Verify clinical labs prior to finalizing therapy."
- Right: [Cancel Button (Neutral)], [Proceed to Medication Entry -> (Primary Indigo Button)].

Visual Style: High clinical contrast, crisp inputs with subtle focus rings (#3B82F6), clear