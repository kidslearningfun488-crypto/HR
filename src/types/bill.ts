export type TemplateCategory =
  | 'gst-tax'
  | 'retail-pos'
  | 'proforma'
  | 'freelance'
  | 'pharmacy'
  | 'restaurant'
  | 'challan'
  | 'rent-receipt';

export type PaperSize = 'A4' | 'A5' | 'THERMAL_80';

export type HeaderLayout = 'classic-split' | 'bold-band' | 'editorial-minimal' | 'tally-ledger' | 'thermal-compact';

export type FontPairing = 'modern-jakarta' | 'editorial-serif' | 'ledger-mono' | 'studio-bricolage';

export type TableDensity = 'compact' | 'comfortable' | 'spacious';

export interface PartyInfo {
  name: string;
  tagline?: string;
  gstin: string;
  pan: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  phone: string;
  email: string;
}

export interface BillItem {
  id: string;
  name: string;
  description: string;
  hsnSac: string;
  qty: number;
  unit: string;
  rate: number;
  discountPct: number;
  gstRate: number;
  cessPct: number;
}

export interface BankDetails {
  accountName: string;
  bankName: string;
  accountNumber: string;
  ifsc: string;
  branch: string;
  upiId: string;
}

export interface BillData {
  documentTitle: string;
  copyLabel: string;
  invoiceNumber: string;
  invoiceDate: string;
  dueDate: string;
  poNumber: string;
  eWayBillNo: string;
  placeOfSupply: string;
  reverseCharge: boolean;
  taxInclusive: boolean;
  roundOffEnabled: boolean;
  shippingCharge: number;
  additionalDiscount: number;
  amountPaid: number;
  seller: PartyInfo;
  buyer: PartyInfo;
  items: BillItem[];
  bank: BankDetails;
  notes: string;
  terms: string;
  signatoryName: string;
  signatoryTitle: string;
  logoDataUrl: string;
  signatureDataUrl: string;
  stampText: string;
}

export interface DesignConfig {
  templateId: string;
  paperSize: PaperSize;
  headerLayout: HeaderLayout;
  fontPairing: FontPairing;
  accentColor: string;
  surfaceTint: string;
  borderRadius: 'none' | 'subtle' | 'rounded';
  tableDensity: TableDensity;
  tableStriped: boolean;
  showGridBorders: boolean;
  showHsnColumn: boolean;
  showDiscountColumn: boolean;
  showTaxSplitColumns: boolean;
  showHsnSummary: boolean;
  showUpiQr: boolean;
  showAmountInWords: boolean;
  showBankDetails: boolean;
  showSignatureBlock: boolean;
  showDigitalStamp: boolean;
  watermarkText: string;
  fontScale: number;
}

export interface ComputedItem extends BillItem {
  grossAmount: number;
  discountAmount: number;
  taxableValue: number;
  cgstRate: number;
  sgstRate: number;
  igstRate: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  cessAmount: number;
  totalTax: number;
  lineTotal: number;
}

export interface HsnSummaryRow {
  hsnSac: string;
  taxableValue: number;
  cgstRate: number;
  cgstAmount: number;
  sgstRate: number;
  sgstAmount: number;
  igstRate: number;
  igstAmount: number;
  cessAmount: number;
  totalTax: number;
}

export interface BillTotals {
  isInterState: boolean;
  sellerStateCode: string;
  supplyStateCode: string;
  computedItems: ComputedItem[];
  hsnSummary: HsnSummaryRow[];
  grossSubTotal: number;
  itemDiscountTotal: number;
  taxableTotal: number;
  cgstTotal: number;
  sgstTotal: number;
  igstTotal: number;
  cessTotal: number;
  taxTotal: number;
  beforeRoundTotal: number;
  roundOff: number;
  grandTotal: number;
  balanceDue: number;
  amountInWords: string;
}

export interface TemplatePreset {
  id: string;
  name: string;
  category: TemplateCategory;
  subtitle: string;
  defaultData: BillData;
  defaultDesign: DesignConfig;
}

export interface SavedDraft {
  id: string;
  name: string;
  updatedAt: string;
  data: BillData;
  design: DesignConfig;
}
