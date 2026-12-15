import type { BillData, BillTotals, ComputedItem, HsnSummaryRow } from '../types/bill';

export interface IndianStateInfo {
  code: string;
  name: string;
}

export const INDIAN_STATES: IndianStateInfo[] = [
  { code: '01', name: 'Jammu and Kashmir' },
  { code: '02', name: 'Himachal Pradesh' },
  { code: '03', name: 'Punjab' },
  { code: '04', name: 'Chandigarh' },
  { code: '05', name: 'Uttarakhand' },
  { code: '06', name: 'Haryana' },
  { code: '07', name: 'Delhi' },
  { code: '08', name: 'Rajasthan' },
  { code: '09', name: 'Uttar Pradesh' },
  { code: '10', name: 'Bihar' },
  { code: '11', name: 'Sikkim' },
  { code: '12', name: 'Arunachal Pradesh' },
  { code: '13', name: 'Nagaland' },
  { code: '14', name: 'Manipur' },
  { code: '15', name: 'Mizoram' },
  { code: '16', name: 'Tripura' },
  { code: '17', name: 'Meghalaya' },
  { code: '18', name: 'Assam' },
  { code: '19', name: 'West Bengal' },
  { code: '20', name: 'Jharkhand' },
  { code: '21', name: 'Odisha' },
  { code: '22', name: 'Chhattisgarh' },
  { code: '23', name: 'Madhya Pradesh' },
  { code: '24', name: 'Gujarat' },
  { code: '26', name: 'Dadra and Nagar Haveli and Daman and Diu' },
  { code: '27', name: 'Maharashtra' },
  { code: '29', name: 'Karnataka' },
  { code: '30', name: 'Goa' },
  { code: '31', name: 'Lakshadweep' },
  { code: '32', name: 'Kerala' },
  { code: '33', name: 'Tamil Nadu' },
  { code: '34', name: 'Puducherry' },
  { code: '35', name: 'Andaman and Nicobar Islands' },
  { code: '36', name: 'Telangana' },
  { code: '37', name: 'Andhra Pradesh' },
  { code: '38', name: 'Ladakh' },
];

export function formatINR(amount: number, showSymbol = true): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(safe));
  const prefix = safe < 0 ? '-' : '';
  return showSymbol ? `${prefix}₹${formatted}` : `${prefix}${formatted}`;
}

export function formatIndianDate(isoDate: string): string {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const [y, m, d] = parts;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const mIdx = Number(m) - 1;
  if (mIdx < 0 || mIdx > 11) return isoDate;
  return `${d} ${months[mIdx]} ${y}`;
}

export function getStateCode(stateName: string, gstin?: string): string {
  if (gstin && gstin.trim().length >= 2 && /^\d{2}/.test(gstin.trim())) {
    return gstin.trim().slice(0, 2);
  }
  const normalized = stateName.trim().toLowerCase();
  const found = INDIAN_STATES.find((s) => s.name.toLowerCase() === normalized);
  return found ? found.code : '';
}

export function validateGSTIN(gstin: string): { valid: boolean; reason?: string } {
  const clean = gstin.trim().toUpperCase();
  if (!clean) return { valid: true };
  const pattern = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
  if (!pattern.test(clean)) {
    return { valid: false, reason: 'GSTIN must be 15 characters (e.g. 27AABCU9603R1ZM)' };
  }
  return { valid: true };
}

const ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];

const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function twoDigitsToWords(n: number): string {
  if (n === 0) return '';
  if (n < 20) return ONES[n];
  const ten = Math.floor(n / 10);
  const one = n % 10;
  return one ? `${TENS[ten]} ${ONES[one]}` : TENS[ten];
}

function threeDigitsToWords(n: number): string {
  const hundred = Math.floor(n / 100);
  const rest = n % 100;
  if (hundred && rest) return `${ONES[hundred]} Hundred ${twoDigitsToWords(rest)}`;
  if (hundred) return `${ONES[hundred]} Hundred`;
  return twoDigitsToWords(rest);
}

export function amountToIndianWords(amount: number): string {
  const safe = Math.max(0, Number.isFinite(amount) ? amount : 0);
  const rupees = Math.floor(safe);
  const paise = Math.round((safe - rupees) * 100);

  if (rupees === 0 && paise === 0) {
    return 'Indian Rupees Zero Only';
  }

  let n = rupees;
  const crore = Math.floor(n / 10000000);
  n %= 10000000;
  const lakh = Math.floor(n / 100000);
  n %= 100000;
  const thousand = Math.floor(n / 1000);
  n %= 1000;
  const rest = n;

  const segments: string[] = [];
  if (crore > 0) segments.push(`${threeDigitsToWords(crore)} Crore`);
  if (lakh > 0) segments.push(`${twoDigitsToWords(lakh)} Lakh`);
  if (thousand > 0) segments.push(`${twoDigitsToWords(thousand)} Thousand`);
  if (rest > 0) segments.push(threeDigitsToWords(rest));

  const rupeeText = segments.length > 0 ? `Indian Rupees ${segments.join(' ')}` : 'Indian Rupees Zero';
  if (paise > 0) {
    return `${rupeeText} and ${twoDigitsToWords(paise)} Paise Only`;
  }
  return `${rupeeText} Only`;
}

export function computeBillTotals(bill: BillData): BillTotals {
  const sellerStateCode = getStateCode(bill.seller.state, bill.seller.gstin);
  const supplyState = bill.placeOfSupply || bill.buyer.state || bill.seller.state;
  const supplyStateCode = getStateCode(supplyState, bill.buyer.gstin);

  const isInterState =
    Boolean(sellerStateCode && supplyStateCode && sellerStateCode !== supplyStateCode) ||
    Boolean(
      !sellerStateCode &&
        !supplyStateCode &&
        bill.seller.state.trim().toLowerCase() !== supplyState.trim().toLowerCase(),
    );

  const computedItems: ComputedItem[] = bill.items.map((item) => {
    const qty = Math.max(0, Number(item.qty) || 0);
    const rate = Math.max(0, Number(item.rate) || 0);
    const discountPct = Math.min(100, Math.max(0, Number(item.discountPct) || 0));
    const gstRate = Math.max(0, Number(item.gstRate) || 0);
    const cessPct = Math.max(0, Number(item.cessPct) || 0);

    const grossAmount = qty * rate;
    const discountAmount = (grossAmount * discountPct) / 100;
    const afterDiscount = grossAmount - discountAmount;

    let taxableValue = afterDiscount;
    if (bill.taxInclusive && gstRate + cessPct > 0) {
      taxableValue = afterDiscount / (1 + (gstRate + cessPct) / 100);
    }

    const cgstRate = isInterState ? 0 : gstRate / 2;
    const sgstRate = isInterState ? 0 : gstRate / 2;
    const igstRate = isInterState ? gstRate : 0;

    const cgstAmount = (taxableValue * cgstRate) / 100;
    const sgstAmount = (taxableValue * sgstRate) / 100;
    const igstAmount = (taxableValue * igstRate) / 100;
    const cessAmount = (taxableValue * cessPct) / 100;
    const totalTax = cgstAmount + sgstAmount + igstAmount + cessAmount;
    const lineTotal = taxableValue + totalTax;

    return {
      ...item,
      grossAmount,
      discountAmount,
      taxableValue,
      cgstRate,
      sgstRate,
      igstRate,
      cgstAmount,
      sgstAmount,
      igstAmount,
      cessAmount,
      totalTax,
      lineTotal,
    };
  });

  const hsnMap = new Map<string, HsnSummaryRow>();
  for (const row of computedItems) {
    const key = `${row.hsnSac || 'N/A'}__${row.gstRate}`;
    const existing = hsnMap.get(key);
    if (existing) {
      existing.taxableValue += row.taxableValue;
      existing.cgstAmount += row.cgstAmount;
      existing.sgstAmount += row.sgstAmount;
      existing.igstAmount += row.igstAmount;
      existing.cessAmount += row.cessAmount;
      existing.totalTax += row.totalTax;
    } else {
      hsnMap.set(key, {
        hsnSac: row.hsnSac || '—',
        taxableValue: row.taxableValue,
        cgstRate: row.cgstRate,
        cgstAmount: row.cgstAmount,
        sgstRate: row.sgstRate,
        sgstAmount: row.sgstAmount,
        igstRate: row.igstRate,
        igstAmount: row.igstAmount,
        cessAmount: row.cessAmount,
        totalTax: row.totalTax,
      });
    }
  }

  const grossSubTotal = computedItems.reduce((acc, i) => acc + i.grossAmount, 0);
  const itemDiscountTotal = computedItems.reduce((acc, i) => acc + i.discountAmount, 0);
  const taxableTotal = computedItems.reduce((acc, i) => acc + i.taxableValue, 0);
  const cgstTotal = computedItems.reduce((acc, i) => acc + i.cgstAmount, 0);
  const sgstTotal = computedItems.reduce((acc, i) => acc + i.sgstAmount, 0);
  const igstTotal = computedItems.reduce((acc, i) => acc + i.igstAmount, 0);
  const cessTotal = computedItems.reduce((acc, i) => acc + i.cessAmount, 0);
  const taxTotal = cgstTotal + sgstTotal + igstTotal + cessTotal;

  const shipping = Math.max(0, Number(bill.shippingCharge) || 0);
  const extraDisc = Math.max(0, Number(bill.additionalDiscount) || 0);
  const beforeRoundTotal = Math.max(0, taxableTotal + taxTotal + shipping - extraDisc);
  const rounded = bill.roundOffEnabled ? Math.round(beforeRoundTotal) : beforeRoundTotal;
  const roundOff = rounded - beforeRoundTotal;
  const grandTotal = rounded;
  const paid = Math.max(0, Number(bill.amountPaid) || 0);
  const balanceDue = Math.max(0, grandTotal - paid);

  return {
    isInterState,
    sellerStateCode,
    supplyStateCode,
    computedItems,
    hsnSummary: Array.from(hsnMap.values()),
    grossSubTotal,
    itemDiscountTotal,
    taxableTotal,
    cgstTotal,
    sgstTotal,
    igstTotal,
    cessTotal,
    taxTotal,
    beforeRoundTotal,
    roundOff,
    grandTotal,
    balanceDue,
    amountInWords: amountToIndianWords(grandTotal),
  };
}

export function buildUpiUri(bill: BillData, amount: number): string {
  const pa = bill.bank.upiId.trim();
  if (!pa) return '';
  const pn = encodeURIComponent(bill.seller.name || 'Merchant');
  const tn = encodeURIComponent(`Invoice ${bill.invoiceNumber || ''}`.trim());
  const am = Math.max(0, amount).toFixed(2);
  return `upi://pay?pa=${encodeURIComponent(pa)}&pn=${pn}&am=${am}&cu=INR&tn=${tn}`;
}
