export interface SampleScenario {
  id: string;
  label: string;
  badge: string;
  content: string;
}

export const SAMPLE_SCENARIOS: SampleScenario[] = [
  {
    id: "medical-intake",
    label: "Clinic Intake (High PII)",
    badge: "Privacy Shield Demo",
    content: `PATIENT INTAKE & TRIAGE NOTE
Date: November 22, 2026
Patient Name: Sarah Jenkins | DOB: 04/18/1984 | MRN: #MRN-884920
Phone: +1 (415) 890-4412 | Email: sarah.jenkins84@example.com
Address: 742 Evergreen Terrace, Apt 4B, San Francisco, CA 94107
Insurance: BlueShield PPO Policy #BSP-9920144

Chief Complaint:
Patient reports 4 days of persistent migraine with visual aura and mild photophobia after starting new hypertension medication (Lisinopril 10mg daily). Blood pressure recorded at triage: 148/94 mmHg. No fever or neck stiffness.

Plan:
1. Hold Lisinopril 10mg and schedule tele-consult with Dr. Marcus Vance within 24 hours.
2. Order baseline metabolic panel and repeat BP log twice daily.
3. Advise immediate ER visit if sudden weakness or speech slurring occurs.`,
  },
  {
    id: "saas-contract",
    label: "Enterprise MSA Clause",
    badge: "Cloud Escalation Demo",
    content: `MASTER SERVICES AGREEMENT — DATA & LIABILITY ADDENDUM
Counterparty: Apex Logistics Corp (EIN: 94-3829104)
Primary Contact: David Chen, VP Legal (dchen@apexlogistics.io | +1-312-555-0199)
Effective Date: December 1, 2026 | Contract Value: $145,000/year

Section 8.2 Indemnification & Data Residency:
Vendor shall process all telemetry exclusively within US-West regions. Notwithstanding anything to the contrary, Vendor's aggregate liability for data breaches caused by sub-processors shall be uncapped, and Vendor waives all consequential damages caps under Section 11. Auto-renewal occurs unless written notice is delivered 120 days prior to expiration.`,
  },
  {
    id: "field-incident",
    label: "Offline Field Audit",
    badge: "Zero-Network Demo",
    content: `SUBSTATION FIELD INSPECTION #SUB-19
Inspector: Tariq Mahmood (Badge #ENG-409)
Location: Grid Sector 7G — Transformer Bank B
Status: CRITICAL THERMAL ANOMALY

Observations:
- Infrared scan on Phase B bushing shows 94°C (28°C above baseline).
- Minor mineral oil weeping detected at lower radiator flange gasket.
- Serial #TX-2021-88412B last serviced 19 months ago.
- Cellular connectivity unavailable inside concrete vault.

Immediate Actions Required:
1. Reduce load on Bank B by 20% immediately.
2. Dispatch oil-sampling crew and replacement nitrile gasket kit before 06:00 tomorrow.`,
  },
];