import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import type { BillData, BillTotals, DesignConfig } from '../types/bill';
import { buildUpiUri, formatIndianDate, formatINR, getStateCode } from '../utils/indianFormat';

interface InvoicePreviewProps {
  bill: BillData;
  totals: BillTotals;
  design: DesignConfig;
  zoom: number;
}

const PAPER_DIMENSIONS: Record<DesignConfig['paperSize'], { widthPx: number; minHeightPx: number; padClass: string }> = {
  A4: { widthPx: 794, minHeightPx: 1123, padClass: 'p-8' },
  A5: { widthPx: 559, minHeightPx: 794, padClass: 'p-6' },
  THERMAL_80: { widthPx: 320, minHeightPx: 480, padClass: 'p-4' },
};

const FONT_CLASS: Record<DesignConfig['fontPairing'], string> = {
  'modern-jakarta': 'font-body-jakarta',
  'editorial-serif': 'font-body-dm',
  'ledger-mono': 'font-mono-jetbrains',
  'studio-bricolage': 'font-body-jakarta',
};

const HEADING_FONT_CLASS: Record<DesignConfig['fontPairing'], string> = {
  'modern-jakarta': 'font-body-jakarta',
  'editorial-serif': 'font-display-playfair',
  'ledger-mono': 'font-mono-jetbrains',
  'studio-bricolage': 'font-display-bricolage',
};

export const InvoicePreview: React.FC<InvoicePreviewProps> = ({ bill, totals, design, zoom }) => {
  const dims = PAPER_DIMENSIONS[design.paperSize];
  const isThermal = design.paperSize === 'THERMAL_80' || design.headerLayout === 'thermal-compact';
  const radiusClass =
    design.borderRadius === 'none' ? 'rounded-none' : design.borderRadius === 'rounded' ? 'rounded-xl' : 'rounded-md';

  const densityRowPad =
    design.tableDensity === 'compact'
      ? 'py-1.5 px-2'
      : design.tableDensity === 'spacious'
        ? 'py-3 px-3'
        : 'py-2 px-2.5';

  const upiUri = buildUpiUri(bill, totals.balanceDue > 0 ? totals.balanceDue : totals.grandTotal);
  const sellerStateCode = getStateCode(bill.seller.state, bill.seller.gstin);
  const buyerStateCode = getStateCode(bill.buyer.state, bill.buyer.gstin);
  const supplyCode = totals.supplyStateCode;

  const borderStyle = design.showGridBorders ? 'border border-slate-300' : 'border-b border-slate-200';
  const baseFontPx = Math.round((isThermal ? 11 : 12.5) * design.fontScale);

  // Thermal Receipt Layout
  if (isThermal) {
    return (
      <div
        className="print-sheet-scaler mx-auto shrink-0"
        style={{
          width: `${Math.round(dims.widthPx * zoom)}px`,
          minHeight: `${Math.round(dims.minHeightPx * zoom)}px`,
        }}
      >
        <div
          className={`print-sheet bg-white text-slate-900 shadow-lg border border-slate-200 relative overflow-hidden ${FONT_CLASS[design.fontPairing]} ${dims.padClass}`}
          style={{
            width: `${dims.widthPx}px`,
            minHeight: `${dims.minHeightPx}px`,
            fontSize: `${baseFontPx}px`,
            transform: `scale(${zoom})`,
            transformOrigin: 'top left',
          }}
        >
        <div className="text-center border-b border-dashed border-slate-400 pb-3 mb-3">
          {bill.logoDataUrl && (
            <img
              src={bill.logoDataUrl}
              alt={bill.seller.name}
              referrerPolicy="no-referrer"
              className="h-10 mx-auto mb-2 object-contain"
            />
          )}
          <div className={`font-bold text-base tracking-tight ${HEADING_FONT_CLASS[design.fontPairing]}`}>
            {bill.seller.name}
          </div>
          {bill.seller.tagline && <div className="text-[10px] text-slate-600">{bill.seller.tagline}</div>}
          <div className="text-[10px] text-slate-600 mt-1 leading-snug">
            {[bill.seller.address, bill.seller.city, bill.seller.state, bill.seller.pincode].filter(Boolean).join(', ')}
          </div>
          {bill.seller.phone && <div className="text-[10px] text-slate-700">Ph: {bill.seller.phone}</div>}
          {bill.seller.gstin && <div className="text-[10px] font-semibold mt-0.5">GSTIN: {bill.seller.gstin}</div>}
          {bill.copyLabel && <div className="text-[10px] text-slate-600">{bill.copyLabel}</div>}
        </div>

        <div className="text-center font-bold uppercase tracking-wider text-xs mb-2">{bill.documentTitle}</div>

        <div className="flex justify-between text-[10px] border-b border-dashed border-slate-400 pb-2 mb-2 tabular-nums">
          <div>
            <div>Bill: {bill.invoiceNumber}</div>
            {bill.poNumber && <div>Ref: {bill.poNumber}</div>}
          </div>
          <div className="text-right">
            <div>Date: {formatIndianDate(bill.invoiceDate)}</div>
            {bill.buyer.name && <div className="truncate max-w-[130px]">{bill.buyer.name}</div>}
          </div>
        </div>

        <table className="w-full text-[10.5px] mb-2">
          <thead>
            <tr className="border-b border-dashed border-slate-400 text-left">
              <th className="py-1 font-semibold">Item</th>
              <th className="py-1 text-right font-semibold">Qty</th>
              <th className="py-1 text-right font-semibold">Rate</th>
              <th className="py-1 text-right font-semibold">Amt</th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {totals.computedItems.map((item) => (
              <tr key={item.id} className="border-b border-dotted border-slate-200">
                <td className="py-1 pr-1">
                  <div className="font-medium leading-tight">{item.name}</div>
                  {item.gstRate > 0 && <div className="text-[9px] text-slate-500">GST {item.gstRate}%</div>}
                </td>
                <td className="py-1 text-right align-top">{item.qty}</td>
                <td className="py-1 text-right align-top">{formatINR(item.rate, false)}</td>
                <td className="py-1 text-right align-top font-medium">{formatINR(item.lineTotal, false)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="border-t border-dashed border-slate-400 pt-2 space-y-1 text-[10.5px] tabular-nums">
          <div className="flex justify-between">
            <span>Taxable Value</span>
            <span>{formatINR(totals.taxableTotal)}</span>
          </div>
          {!totals.isInterState ? (
            <>
              <div className="flex justify-between text-slate-600">
                <span>CGST</span>
                <span>{formatINR(totals.cgstTotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>SGST</span>
                <span>{formatINR(totals.sgstTotal)}</span>
              </div>
            </>
          ) : (
            <div className="flex justify-between text-slate-600">
              <span>IGST</span>
              <span>{formatINR(totals.igstTotal)}</span>
            </div>
          )}
          {Math.abs(totals.roundOff) > 0.001 && (
            <div className="flex justify-between text-slate-600">
              <span>Round Off</span>
              <span>{totals.roundOff >= 0 ? `+${totals.roundOff.toFixed(2)}` : totals.roundOff.toFixed(2)}</span>
            </div>
          )}
          <div className="flex justify-between font-bold text-sm border-t border-b border-dashed border-slate-500 py-1.5 mt-1">
            <span>NET PAYABLE</span>
            <span>{formatINR(totals.grandTotal)}</span>
          </div>
        </div>

        {design.showUpiQr && upiUri && (
          <div className="mt-3 flex flex-col items-center border-b border-dashed border-slate-400 pb-3">
            <QRCodeSVG value={upiUri} size={86} level="M" />
            <div className="text-[9.5px] mt-1 font-medium">Scan to Pay via UPI</div>
            <div className="text-[9px] text-slate-500">{bill.bank.upiId}</div>
          </div>
        )}

        <div className="mt-3 text-center text-[9.5px] text-slate-600 space-y-1">
          {bill.notes && <div>{bill.notes}</div>}
          {bill.terms && <div className="text-[9px] text-slate-500">{bill.terms}</div>}
        </div>
        </div>
      </div>
    );
  }

  // Standard A4 / A5 Layout
  const isTally = design.headerLayout === 'tally-ledger';
  const isBoldBand = design.headerLayout === 'bold-band';
  const isEditorial = design.headerLayout === 'editorial-minimal';

  return (
    <div
      className="print-sheet-scaler mx-auto shrink-0"
      style={{
        width: `${Math.round(dims.widthPx * zoom)}px`,
        minHeight: `${Math.round(dims.minHeightPx * zoom)}px`,
      }}
    >
      <div
        className={`print-sheet bg-white text-slate-900 shadow-lg border border-slate-200 relative overflow-hidden flex flex-col justify-between ${FONT_CLASS[design.fontPairing]} ${dims.padClass}`}
        style={{
          width: `${dims.widthPx}px`,
          minHeight: `${dims.minHeightPx}px`,
          fontSize: `${baseFontPx}px`,
          transform: `scale(${zoom})`,
          transformOrigin: 'top left',
        }}
      >
      {/* Optional User-Configured Document Stamp Watermark */}
      {design.watermarkText.trim() && (
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 flex items-center justify-center z-0"
        >
          <span
            className="text-6xl font-bold tracking-[0.22em] uppercase opacity-[0.06] -rotate-24 border-4 px-6 py-2"
            style={{ color: design.accentColor, borderColor: design.accentColor }}
          >
            {design.watermarkText}
          </span>
        </div>
      )}

      <div className={`relative z-10 flex-1 flex flex-col ${isTally ? 'border border-slate-800' : ''}`}>
        {/* HEADER SECTION */}
        {isBoldBand && (
          <div
            className={`px-6 py-5 text-white flex items-start justify-between gap-6 ${radiusClass}`}
            style={{ backgroundColor: design.accentColor }}
          >
            <div className="flex items-start gap-4">
              {bill.logoDataUrl && (
                <div className="bg-white p-1.5 rounded-md shrink-0">
                  <img
                    src={bill.logoDataUrl}
                    alt={bill.seller.name}
                    referrerPolicy="no-referrer"
                    className="h-12 w-12 object-contain"
                  />
                </div>
              )}
              <div>
                <h1 className={`text-xl font-bold tracking-tight ${HEADING_FONT_CLASS[design.fontPairing]}`}>
                  {bill.seller.name || 'Your Business Name'}
                </h1>
                {bill.seller.tagline && <p className="text-xs text-white/80 mt-0.5">{bill.seller.tagline}</p>}
                <p className="text-[11px] text-white/85 mt-1.5 max-w-sm leading-relaxed">
                  {[bill.seller.address, bill.seller.city, bill.seller.state, bill.seller.pincode]
                    .filter(Boolean)
                    .join(', ')}
                </p>
                <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-[11px] text-white/90 mt-1 tabular-nums">
                  {bill.seller.gstin && <span>GSTIN: {bill.seller.gstin}</span>}
                  {bill.seller.pan && <span>PAN: {bill.seller.pan}</span>}
                  {bill.seller.phone && <span>Ph: {bill.seller.phone}</span>}
                </div>
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className={`text-2xl font-bold tracking-tight uppercase ${HEADING_FONT_CLASS[design.fontPairing]}`}>
                {bill.documentTitle || 'TAX INVOICE'}
              </div>
              {bill.copyLabel && <div className="text-[11px] text-white/80 mt-0.5">{bill.copyLabel}</div>}
              <div className="mt-3 text-xs font-medium tabular-nums">#{bill.invoiceNumber}</div>
            </div>
          </div>
        )}

        {design.headerLayout === 'classic-split' && (
          <div className="pb-4 border-b-2 flex items-start justify-between gap-6" style={{ borderColor: design.accentColor }}>
            <div className="flex items-start gap-3.5">
              {bill.logoDataUrl && (
                <img
                  src={bill.logoDataUrl}
                  alt={bill.seller.name}
                  referrerPolicy="no-referrer"
                  className="h-14 w-14 object-contain rounded border border-slate-200 p-1 shrink-0"
                />
              )}
              <div>
                <h1
                  className={`text-xl font-bold tracking-tight ${HEADING_FONT_CLASS[design.fontPairing]}`}
                  style={{ color: design.accentColor }}
                >
                  {bill.seller.name}
                </h1>
                {bill.seller.tagline && <div className="text-xs text-slate-600">{bill.seller.tagline}</div>}
                <div className="text-[11px] text-slate-600 mt-1 max-w-sm leading-snug">
                  {[bill.seller.address, bill.seller.city, bill.seller.state, bill.seller.pincode]
                    .filter(Boolean)
                    .join(', ')}
                </div>
                <div className="flex flex-wrap gap-x-3 text-[11px] text-slate-700 mt-1 tabular-nums">
                  {bill.seller.gstin && <span className="font-semibold">GSTIN: {bill.seller.gstin}</span>}
                  {bill.seller.pan && <span>PAN: {bill.seller.pan}</span>}
                  {bill.seller.phone && <span>{bill.seller.phone}</span>}
                </div>
              </div>
            </div>
            <div className="text-right shrink-0">
              <div
                className={`text-xl font-bold uppercase tracking-wide ${HEADING_FONT_CLASS[design.fontPairing]}`}
                style={{ color: design.accentColor }}
              >
                {bill.documentTitle}
              </div>
              {bill.copyLabel && <div className="text-[11px] text-slate-500 mt-0.5">{bill.copyLabel}</div>}
              <div className="mt-2 text-xs text-slate-700 tabular-nums">
                <div>
                  <span className="text-slate-500">No:</span> <span className="font-semibold">{bill.invoiceNumber}</span>
                </div>
                <div>
                  <span className="text-slate-500">Date:</span> {formatIndianDate(bill.invoiceDate)}
                </div>
              </div>
            </div>
          </div>
        )}

        {isEditorial && (
          <div className="pb-5 border-b border-slate-200 flex items-end justify-between gap-6">
            <div>
              {bill.logoDataUrl && (
                <img
                  src={bill.logoDataUrl}
                  alt={bill.seller.name}
                  referrerPolicy="no-referrer"
                  className="h-11 mb-3 object-contain"
                />
              )}
              <div className="text-[11px] uppercase tracking-[0.18em] font-semibold" style={{ color: design.accentColor }}>
                {bill.documentTitle}
              </div>
              <h1 className={`text-2xl font-bold mt-1 text-slate-900 ${HEADING_FONT_CLASS[design.fontPairing]}`}>
                {bill.seller.name}
              </h1>
              <div className="text-[11px] text-slate-600 mt-1">
                {[bill.seller.address, bill.seller.city, bill.seller.state, bill.seller.pincode].filter(Boolean).join(', ')}
              </div>
              <div className="text-[11px] text-slate-700 mt-0.5 tabular-nums">
                {[bill.seller.gstin && `GSTIN ${bill.seller.gstin}`, bill.seller.pan && `PAN ${bill.seller.pan}`, bill.seller.email]
                  .filter(Boolean)
                  .join(' · ')}
              </div>
            </div>
            <div className="text-right shrink-0 tabular-nums">
              {bill.copyLabel && <div className="text-[11px] text-slate-500 mb-1">{bill.copyLabel}</div>}
              <div className="text-lg font-semibold text-slate-900">{bill.invoiceNumber}</div>
              <div className="text-[11px] text-slate-500 mt-0.5">Issued {formatIndianDate(bill.invoiceDate)}</div>
              {bill.dueDate && <div className="text-[11px] text-slate-500">Due {formatIndianDate(bill.dueDate)}</div>}
            </div>
          </div>
        )}

        {isTally && (
          <div>
            <div className="border-b border-slate-800 px-3 py-1.5 flex items-center justify-between text-[11px] bg-slate-100">
              <span className="font-bold uppercase tracking-wider">{bill.documentTitle}</span>
              <span className="text-slate-600">{bill.copyLabel || 'Original for Recipient'}</span>
            </div>
            <div className="grid grid-cols-12 border-b border-slate-800">
              <div className="col-span-7 p-3 border-r border-slate-800">
                <div className="flex items-start gap-2.5">
                  {bill.logoDataUrl && (
                    <img
                      src={bill.logoDataUrl}
                      alt={bill.seller.name}
                      referrerPolicy="no-referrer"
                      className="h-11 w-11 object-contain border border-slate-300 p-0.5 shrink-0"
                    />
                  )}
                  <div>
                    <div className="font-bold text-sm text-slate-900">{bill.seller.name}</div>
                    <div className="text-[11px] text-slate-700 leading-snug mt-0.5">
                      {[bill.seller.address, bill.seller.city, bill.seller.state, bill.seller.pincode]
                        .filter(Boolean)
                        .join(', ')}
                    </div>
                    <div className="text-[11px] text-slate-800 mt-1 tabular-nums">
                      {bill.seller.gstin && <span className="font-semibold mr-3">GSTIN/UIN: {bill.seller.gstin}</span>}
                      {sellerStateCode && (
                        <span>
                          State: {bill.seller.state} ({sellerStateCode})
                        </span>
                      )}
                    </div>
                    <div className="text-[10.5px] text-slate-600 mt-0.5">
                      {[bill.seller.phone && `Ph: ${bill.seller.phone}`, bill.seller.email].filter(Boolean).join(' | ')}
                    </div>
                  </div>
                </div>
              </div>
              <div className="col-span-5 grid grid-cols-2 text-[11px] tabular-nums">
                <div className="p-2 border-r border-b border-slate-800">
                  <div className="text-[10px] text-slate-500">Invoice No.</div>
                  <div className="font-bold">{bill.invoiceNumber}</div>
                </div>
                <div className="p-2 border-b border-slate-800">
                  <div className="text-[10px] text-slate-500">Dated</div>
                  <div className="font-semibold">{formatIndianDate(bill.invoiceDate)}</div>
                </div>
                <div className="p-2 border-r border-b border-slate-800">
                  <div className="text-[10px] text-slate-500">Buyer&apos;s Order / PO</div>
                  <div className="font-medium">{bill.poNumber || '—'}</div>
                </div>
                <div className="p-2 border-b border-slate-800">
                  <div className="text-[10px] text-slate-500">Due Date</div>
                  <div className="font-medium">{bill.dueDate ? formatIndianDate(bill.dueDate) : '—'}</div>
                </div>
                <div className="p-2 border-r border-slate-800">
                  <div className="text-[10px] text-slate-500">Place of Supply</div>
                  <div className="font-medium">
                    {bill.placeOfSupply} {supplyCode ? `(${supplyCode})` : ''}
                  </div>
                </div>
                <div className="p-2">
                  <div className="text-[10px] text-slate-500">E-Way Bill / RCM</div>
                  <div className="font-medium">
                    {bill.eWayBillNo ? bill.eWayBillNo : bill.reverseCharge ? 'RCM: Yes' : 'RCM: No'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* BILL TO & METADATA STRIP (Non-Tally or Buyer block for Tally) */}
        {isTally ? (
          <div className="grid grid-cols-12 border-b border-slate-800">
            <div className="col-span-7 p-3 border-r border-slate-800">
              <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">Buyer (Bill To)</div>
              <div className="font-bold text-xs mt-0.5">{bill.buyer.name || '—'}</div>
              <div className="text-[11px] text-slate-700 leading-snug">
                {[bill.buyer.address, bill.buyer.city, bill.buyer.state, bill.buyer.pincode].filter(Boolean).join(', ')}
              </div>
              <div className="text-[11px] text-slate-800 mt-1 tabular-nums">
                {bill.buyer.gstin && <span className="font-semibold mr-3">GSTIN/UIN: {bill.buyer.gstin}</span>}
                {buyerStateCode && (
                  <span>
                    State: {bill.buyer.state} ({buyerStateCode})
                  </span>
                )}
              </div>
            </div>
            <div className="col-span-5 p-3 text-[11px]">
              <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">Supply Type</div>
              <div className="font-semibold mt-1">
                {totals.isInterState ? 'Inter-State Supply (IGST)' : 'Intra-State Supply (CGST + SGST)'}
              </div>
              {bill.buyer.phone && <div className="text-slate-600 mt-1">Contact: {bill.buyer.phone}</div>}
              {bill.buyer.email && <div className="text-slate-600">{bill.buyer.email}</div>}
            </div>
          </div>
        ) : (
          <div
            className={`mt-4 grid grid-cols-12 gap-4 p-3.5 border border-slate-200 ${radiusClass}`}
            style={{ backgroundColor: design.surfaceTint }}
          >
            <div className="col-span-7">
              <div className="text-[10px] uppercase tracking-wider font-semibold text-slate-500">Billed To</div>
              <div className="font-bold text-sm text-slate-900 mt-0.5">{bill.buyer.name || 'Client / Customer Name'}</div>
              <div className="text-[11px] text-slate-600 leading-relaxed mt-0.5">
                {[bill.buyer.address, bill.buyer.city, bill.buyer.state, bill.buyer.pincode].filter(Boolean).join(', ')}
              </div>
              <div className="flex flex-wrap gap-x-3 text-[11px] text-slate-700 mt-1 tabular-nums">
                {bill.buyer.gstin && <span className="font-semibold">GSTIN: {bill.buyer.gstin}</span>}
                {bill.buyer.pan && <span>PAN: {bill.buyer.pan}</span>}
                {bill.buyer.phone && <span>Ph: {bill.buyer.phone}</span>}
              </div>
            </div>
            <div className="col-span-5 text-[11px] space-y-1 tabular-nums border-l border-slate-200 pl-4">
              <div className="flex justify-between">
                <span className="text-slate-500">Invoice Date</span>
                <span className="font-semibold">{formatIndianDate(bill.invoiceDate)}</span>
              </div>
              {bill.dueDate && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Due Date</span>
                  <span className="font-medium">{formatIndianDate(bill.dueDate)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-500">Place of Supply</span>
                <span className="font-medium">
                  {bill.placeOfSupply} {supplyCode ? `(${supplyCode})` : ''}
                </span>
              </div>
              {bill.poNumber && (
                <div className="flex justify-between">
                  <span className="text-slate-500">PO / Ref No</span>
                  <span className="font-medium">{bill.poNumber}</span>
                </div>
              )}
              {bill.eWayBillNo && (
                <div className="flex justify-between">
                  <span className="text-slate-500">E-Way Bill</span>
                  <span className="font-medium">{bill.eWayBillNo}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-500">Reverse Charge</span>
                <span className="font-medium">{bill.reverseCharge ? 'Yes' : 'No'}</span>
              </div>
            </div>
          </div>
        )}

        {/* LINE ITEMS TABLE */}
        <div className={`${isTally ? '' : 'mt-4'} overflow-hidden ${isTally ? '' : radiusClass}`}>
          <table className="w-full border-collapse text-left">
            <thead>
              <tr
                className={`text-[10.5px] font-semibold uppercase tracking-wide ${
                  isTally ? 'bg-slate-100 text-slate-900 border-b border-slate-800' : 'text-white'
                }`}
                style={isTally ? undefined : { backgroundColor: design.accentColor }}
              >
                <th className={`${densityRowPad} w-8 text-center ${design.showGridBorders ? 'border-r border-slate-300/40' : ''}`}>
                  #
                </th>
                <th className={`${densityRowPad} ${design.showGridBorders ? 'border-r border-slate-300/40' : ''}`}>
                  Description of Goods / Services
                </th>
                {design.showHsnColumn && (
                  <th
                    className={`${densityRowPad} text-center w-20 ${design.showGridBorders ? 'border-r border-slate-300/40' : ''}`}
                  >
                    HSN/SAC
                  </th>
                )}
                <th className={`${densityRowPad} text-right w-16 ${design.showGridBorders ? 'border-r border-slate-300/40' : ''}`}>
                  Qty
                </th>
                <th className={`${densityRowPad} text-right w-22 ${design.showGridBorders ? 'border-r border-slate-300/40' : ''}`}>
                  Rate (₹)
                </th>
                {design.showDiscountColumn && (
                  <th
                    className={`${densityRowPad} text-right w-14 ${design.showGridBorders ? 'border-r border-slate-300/40' : ''}`}
                  >
                    Disc
                  </th>
                )}
                <th className={`${densityRowPad} text-right w-22 ${design.showGridBorders ? 'border-r border-slate-300/40' : ''}`}>
                  Taxable
                </th>
                {design.showTaxSplitColumns ? (
                  totals.isInterState ? (
                    <th
                      className={`${densityRowPad} text-right w-24 ${design.showGridBorders ? 'border-r border-slate-300/40' : ''}`}
                    >
                      IGST
                    </th>
                  ) : (
                    <>
                      <th
                        className={`${densityRowPad} text-right w-20 ${design.showGridBorders ? 'border-r border-slate-300/40' : ''}`}
                      >
                        CGST
                      </th>
                      <th
                        className={`${densityRowPad} text-right w-20 ${design.showGridBorders ? 'border-r border-slate-300/40' : ''}`}
                      >
                        SGST
                      </th>
                    </>
                  )
                ) : (
                  <th
                    className={`${densityRowPad} text-right w-16 ${design.showGridBorders ? 'border-r border-slate-300/40' : ''}`}
                  >
                    GST
                  </th>
                )}
                <th className={`${densityRowPad} text-right w-24`}>Amount (₹)</th>
              </tr>
            </thead>
            <tbody className="tabular-nums text-[11.5px]">
              {totals.computedItems.map((item, idx) => (
                <tr
                  key={item.id}
                  className={`${borderStyle} ${design.tableStriped && idx % 2 === 1 ? 'bg-slate-50/90' : 'bg-white'}`}
                >
                  <td
                    className={`${densityRowPad} text-center align-top text-slate-500 ${
                      design.showGridBorders ? 'border-r border-slate-300' : ''
                    }`}
                  >
                    {idx + 1}
                  </td>
                  <td className={`${densityRowPad} align-top ${design.showGridBorders ? 'border-r border-slate-300' : ''}`}>
                    <div className="font-semibold text-slate-900 leading-snug">{item.name || 'Item Name'}</div>
                    {item.description && <div className="text-[10.5px] text-slate-500 mt-0.5">{item.description}</div>}
                  </td>
                  {design.showHsnColumn && (
                    <td
                      className={`${densityRowPad} text-center align-top text-slate-700 ${
                        design.showGridBorders ? 'border-r border-slate-300' : ''
                      }`}
                    >
                      {item.hsnSac || '—'}
                    </td>
                  )}
                  <td
                    className={`${densityRowPad} text-right align-top ${
                      design.showGridBorders ? 'border-r border-slate-300' : ''
                    }`}
                  >
                    {item.qty} <span className="text-[10px] text-slate-500">{item.unit}</span>
                  </td>
                  <td
                    className={`${densityRowPad} text-right align-top ${
                      design.showGridBorders ? 'border-r border-slate-300' : ''
                    }`}
                  >
                    {formatINR(item.rate, false)}
                  </td>
                  {design.showDiscountColumn && (
                    <td
                      className={`${densityRowPad} text-right align-top text-slate-600 ${
                        design.showGridBorders ? 'border-r border-slate-300' : ''
                      }`}
                    >
                      {item.discountPct > 0 ? `${item.discountPct}%` : '—'}
                    </td>
                  )}
                  <td
                    className={`${densityRowPad} text-right align-top font-medium ${
                      design.showGridBorders ? 'border-r border-slate-300' : ''
                    }`}
                  >
                    {formatINR(item.taxableValue, false)}
                  </td>
                  {design.showTaxSplitColumns ? (
                    totals.isInterState ? (
                      <td
                        className={`${densityRowPad} text-right align-top text-slate-700 ${
                          design.showGridBorders ? 'border-r border-slate-300' : ''
                        }`}
                      >
                        <div>{formatINR(item.igstAmount, false)}</div>
                        <div className="text-[9.5px] text-slate-500">({item.igstRate}%)</div>
                      </td>
                    ) : (
                      <>
                        <td
                          className={`${densityRowPad} text-right align-top text-slate-700 ${
                            design.showGridBorders ? 'border-r border-slate-300' : ''
                          }`}
                        >
                          <div>{formatINR(item.cgstAmount, false)}</div>
                          <div className="text-[9.5px] text-slate-500">({item.cgstRate}%)</div>
                        </td>
                        <td
                          className={`${densityRowPad} text-right align-top text-slate-700 ${
                            design.showGridBorders ? 'border-r border-slate-300' : ''
                          }`}
                        >
                          <div>{formatINR(item.sgstAmount, false)}</div>
                          <div className="text-[9.5px] text-slate-500">({item.sgstRate}%)</div>
                        </td>
                      </>
                    )
                  ) : (
                    <td
                      className={`${densityRowPad} text-right align-top text-slate-700 ${
                        design.showGridBorders ? 'border-r border-slate-300' : ''
                      }`}
                    >
                      {item.gstRate}%
                    </td>
                  )}
                  <td className={`${densityRowPad} text-right align-top font-semibold text-slate-900`}>
                    {formatINR(item.lineTotal, false)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* TOTALS + AMOUNT IN WORDS + QR SUMMARY */}
        <div className={`grid grid-cols-12 gap-4 ${isTally ? 'border-t border-slate-800 p-3' : 'mt-4'}`}>
          <div className="col-span-7 flex flex-col justify-between gap-3">
            {design.showAmountInWords && (
              <div className={`p-2.5 border border-slate-200 ${radiusClass}`} style={{ backgroundColor: design.surfaceTint }}>
                <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
                  Amount Chargeable (in Words)
                </div>
                <div className="text-xs font-semibold text-slate-900 mt-0.5">{totals.amountInWords}</div>
              </div>
            )}

            {design.showHsnSummary && totals.hsnSummary.length > 0 && totals.taxTotal > 0 && (
              <div className="border border-slate-300 overflow-hidden">
                <table className="w-full text-[10px] tabular-nums border-collapse">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-300 text-slate-700">
                      <th className="py-1 px-2 text-left">HSN/SAC</th>
                      <th className="py-1 px-2 text-right">Taxable</th>
                      {totals.isInterState ? (
                        <th className="py-1 px-2 text-right">IGST</th>
                      ) : (
                        <>
                          <th className="py-1 px-2 text-right">CGST</th>
                          <th className="py-1 px-2 text-right">SGST</th>
                        </>
                      )}
                      <th className="py-1 px-2 text-right">Total Tax</th>
                    </tr>
                  </thead>
                  <tbody>
                    {totals.hsnSummary.map((h) => (
                      <tr key={`${h.hsnSac}-${h.cgstRate}-${h.igstRate}`} className="border-b border-slate-200 last:border-b-0">
                        <td className="py-1 px-2 font-medium">{h.hsnSac}</td>
                        <td className="py-1 px-2 text-right">{formatINR(h.taxableValue, false)}</td>
                        {totals.isInterState ? (
                          <td className="py-1 px-2 text-right">
                            {formatINR(h.igstAmount, false)} ({h.igstRate}%)
                          </td>
                        ) : (
                          <>
                            <td className="py-1 px-2 text-right">
                              {formatINR(h.cgstAmount, false)} ({h.cgstRate}%)
                            </td>
                            <td className="py-1 px-2 text-right">
                              {formatINR(h.sgstAmount, false)} ({h.sgstRate}%)
                            </td>
                          </>
                        )}
                        <td className="py-1 px-2 text-right font-semibold">{formatINR(h.totalTax, false)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="col-span-5">
            <div className={`border border-slate-200 p-3 space-y-1.5 text-xs tabular-nums ${radiusClass}`}>
              <div className="flex justify-between text-slate-600">
                <span>Taxable Subtotal</span>
                <span className="font-medium text-slate-900">{formatINR(totals.taxableTotal)}</span>
              </div>
              {totals.isInterState ? (
                <div className="flex justify-between text-slate-600">
                  <span>IGST</span>
                  <span>{formatINR(totals.igstTotal)}</span>
                </div>
              ) : (
                <>
                  <div className="flex justify-between text-slate-600">
                    <span>CGST</span>
                    <span>{formatINR(totals.cgstTotal)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>SGST</span>
                    <span>{formatINR(totals.sgstTotal)}</span>
                  </div>
                </>
              )}
              {totals.cessTotal > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>GST Cess</span>
                  <span>{formatINR(totals.cessTotal)}</span>
                </div>
              )}
              {bill.shippingCharge > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>Freight / Packaging</span>
                  <span>{formatINR(bill.shippingCharge)}</span>
                </div>
              )}
              {bill.additionalDiscount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Additional Discount</span>
                  <span>-{formatINR(bill.additionalDiscount)}</span>
                </div>
              )}
              {bill.roundOffEnabled && Math.abs(totals.roundOff) > 0.001 && (
                <div className="flex justify-between text-slate-500 text-[11px]">
                  <span>Round Off</span>
                  <span>{totals.roundOff >= 0 ? `+${totals.roundOff.toFixed(2)}` : totals.roundOff.toFixed(2)}</span>
                </div>
              )}

              <div
                className="flex justify-between items-center pt-2 mt-1 border-t-2 font-bold text-sm"
                style={{ borderColor: design.accentColor, color: design.accentColor }}
              >
                <span>Grand Total</span>
                <span>{formatINR(totals.grandTotal)}</span>
              </div>

              {bill.amountPaid > 0 && (
                <>
                  <div className="flex justify-between text-slate-600 text-[11px] pt-1">
                    <span>Amount Paid / Advance</span>
                    <span>-{formatINR(bill.amountPaid)}</span>
                  </div>
                  <div className="flex justify-between font-semibold text-slate-900 text-xs">
                    <span>Balance Due</span>
                    <span>{formatINR(totals.balanceDue)}</span>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* BANK + UPI QR + NOTES + SIGNATURE FOOTER */}
        <div
          className={`grid grid-cols-12 gap-4 items-end mt-auto pt-4 ${
            isTally ? 'border-t border-slate-800 p-3' : 'border-t border-slate-200 mt-6'
          }`}
        >
          <div className="col-span-7 space-y-2.5">
            {design.showBankDetails && (bill.bank.bankName || bill.bank.accountNumber || bill.bank.upiId) && (
              <div className="flex items-center gap-3.5">
                {design.showUpiQr && upiUri && (
                  <div className="p-1.5 bg-white border border-slate-300 rounded shrink-0 text-center">
                    <QRCodeSVG value={upiUri} size={68} level="M" />
                    <div className="text-[8.5px] font-semibold text-slate-600 mt-0.5">UPI PAY</div>
                  </div>
                )}
                <div className="text-[11px] text-slate-700 leading-snug tabular-nums">
                  <div className="font-bold text-slate-900 uppercase text-[10px] tracking-wider mb-0.5">
                    Company&apos;s Bank Details
                  </div>
                  {bill.bank.bankName && (
                    <div>
                      Bank: <span className="font-medium">{bill.bank.bankName}</span>
                      {bill.bank.branch ? `, ${bill.bank.branch}` : ''}
                    </div>
                  )}
                  {bill.bank.accountNumber && (
                    <div>
                      A/c No: <span className="font-semibold">{bill.bank.accountNumber}</span>
                    </div>
                  )}
                  {bill.bank.ifsc && (
                    <div>
                      IFSC Code: <span className="font-semibold">{bill.bank.ifsc}</span>
                    </div>
                  )}
                  {bill.bank.upiId && (
                    <div>
                      UPI ID: <span className="font-medium">{bill.bank.upiId}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {!design.showBankDetails && design.showUpiQr && upiUri && (
              <div className="flex items-center gap-3">
                <div className="p-1.5 bg-white border border-slate-300 rounded shrink-0">
                  <QRCodeSVG value={upiUri} size={64} level="M" />
                </div>
                <div className="text-[11px] text-slate-700">
                  <div className="font-semibold">Scan to Pay via UPI</div>
                  <div className="text-slate-500">{bill.bank.upiId}</div>
                </div>
              </div>
            )}

            {bill.notes && (
              <div className="text-[10.5px] text-slate-600">
                <span className="font-semibold text-slate-800">Notes: </span>
                {bill.notes}
              </div>
            )}

            {bill.terms && (
              <div className="text-[10px] text-slate-500 whitespace-pre-line leading-relaxed">
                <span className="font-semibold text-slate-700">Terms &amp; Declaration: </span>
                {bill.terms}
              </div>
            )}
          </div>

          {design.showSignatureBlock && (
            <div className="col-span-5 text-right flex flex-col items-end justify-end relative">
              <div className="text-[10.5px] font-semibold text-slate-800 mb-1">For {bill.seller.name}</div>
              <div className="h-16 flex items-center justify-end gap-2 relative w-full">
                {design.showDigitalStamp && bill.stampText.trim() && (
                  <div
                    className="w-16 h-16 rounded-full border-2 border-dashed flex items-center justify-center text-center p-1 -rotate-12 opacity-75 shrink-0"
                    style={{ borderColor: design.accentColor, color: design.accentColor }}
                  >
                    <span className="text-[7.5px] font-bold leading-tight uppercase tracking-tight">{bill.stampText}</span>
                  </div>
                )}
                {bill.signatureDataUrl ? (
                  <img
                    src={bill.signatureDataUrl}
                    alt="Authorised Signature"
                    referrerPolicy="no-referrer"
                    className="h-14 max-w-[140px] object-contain"
                  />
                ) : (
                  <div className="w-32 border-b border-slate-300 h-10" />
                )}
              </div>
              <div className="text-[11px] font-semibold text-slate-900 mt-1">{bill.signatoryName || 'Authorised Signatory'}</div>
              {bill.signatoryTitle && <div className="text-[10px] text-slate-500">{bill.signatoryTitle}</div>}
            </div>
          )}
        </div>
      </div>
    </div>
    </div>
  );
};
