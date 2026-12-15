export interface PromptBuilderConfig {
  appName: string;
  targetUsers: string;
  templateTypes: string[];
  indianCompliance: string[];
  designTools: string[];
  aiFeatures: string[];
}

export const DEFAULT_PROMPT_CONFIG: PromptBuilderConfig = {
  appName: 'LekhaBill Studio',
  targetUsers: 'Indian MSMEs, freelancers, retail shops, pharmacies, and CAs',
  templateTypes: [
    'GST Tax Invoice (B2B)',
    'Tally / Vyapar Classic Grid',
    'Freelancer & Agency Studio Bill',
    'Retail POS & Electronics Receipt (A5)',
    'Proforma Invoice / Estimate',
    'Medical / Pharmacy Cash Memo',
    'Delivery Challan (Rule 55)',
    '80mm Thermal Restaurant Slip',
    'HRA Rent Receipt',
  ],
  indianCompliance: [
    'INR (₹) currency with Indian Lakh/Crore comma grouping (en-IN)',
    'Automatic Amount in Words in Indian Rupees, Lakhs, Crores & Paise',
    '15-digit GSTIN validation & State Code auto-detection (all 36 States/UTs)',
    'Smart CGST + SGST (Intra-State) vs IGST (Inter-State) tax splitting',
    'HSN/SAC code column + HSN-wise Tax Summary breakup table',
    'Tax-Inclusive vs Tax-Exclusive toggle, Cess %, Round-Off & Reverse Charge',
    'Live dynamic UPI QR code (upi://pay) with exact payable total',
  ],
  designTools: [
    'Live WYSIWYG A4, A5, and 80mm Thermal paper canvas with zoom controls',
    '5 Header Layout presets (Bold Band, Classic Split, Editorial Minimal, Tally Grid, Thermal)',
    'Curated typography pairings, accent color swatches, surface tint & font scale slider',
    'Column visibility toggles (HSN/SAC, Discount %, Tax Split, HSN Summary, UPI QR)',
    'Logo uploader, digital signature pad (hand-draw on canvas), rubber stamp & watermark',
    'Vector Print / Export PDF (@media print), JSON export/import & LocalStorage draft manager',
  ],
  aiFeatures: [
    'Natural-language AI Bill Drafter powered by Gemini (@google/genai server-side)',
    'Generates Indian GSTINs, HSN/SAC codes, line items, and state codes from a 1-line prompt',
  ],
};

export function compileGoogleAIStudioPrompt(config: PromptBuilderConfig): string {
  return `Build a production-grade, pro-level Indian Bill & GST Invoice Generator + Visual Design Studio web application named "${config.appName}" tailored for ${config.targetUsers}.

1. PRE-BUILT INDIAN BILL TEMPLATES
Include one-click switchable templates with realistic Indian sample data:
${config.templateTypes.map((t) => `- ${t}`).join('\n')}

2. AUTHENTIC INDIAN BILLING & GST ENGINE
${config.indianCompliance.map((c) => `- ${c}`).join('\n')}

3. FULL PRO VISUAL DESIGN STUDIO TOOLBAR
${config.designTools.map((d) => `- ${d}`).join('\n')}

4. AI PROMPT-TO-BILL DRAFTER (GOOGLE AI STUDIO / GEMINI)
${config.aiFeatures.map((a) => `- ${a}`).join('\n')}

5. WORKSPACE UX & ARCHITECTURE
- Split studio layout: Left tabbed inspector (Templates, Content Editor, Pro Design Studio, Saved Drafts) + Right live scalable paper preview canvas.
- Instant recalculation with tabular numerals (tabular-nums) for crisp decimal alignment.
- Clean Print / Save as PDF output hiding all studio toolbars and printing only the invoice sheet with exact colors.`;
}
