import React from 'react';
import { RotateCcw } from 'lucide-react';
import type { DesignConfig, FontPairing, HeaderLayout, PaperSize, TableDensity } from '../types/bill';

interface DesignStudioPanelProps {
  design: DesignConfig;
  onChange: (next: DesignConfig) => void;
  onResetDesign: () => void;
}

const ACCENT_SWATCHES = [
  { label: 'Navy Blue', hex: '#0F4C81', tint: '#F8FAFC' },
  { label: 'Slate Ink', hex: '#1E293B', tint: '#F1F5F9' },
  { label: 'Emerald', hex: '#166534', tint: '#F0FDF4' },
  { label: 'Teal', hex: '#0F766E', tint: '#F0FDFA' },
  { label: 'Terracotta', hex: '#9A3412', tint: '#FAF7F5' },
  { label: 'Royal Indigo', hex: '#3730A3', tint: '#EEF2FF' },
  { label: 'Burgundy', hex: '#881337', tint: '#FFF1F2' },
  { label: 'Carbon', hex: '#18181B', tint: '#F4F4F5' },
];

const HEADER_STYLES: { id: HeaderLayout; label: string }[] = [
  { id: 'bold-band', label: 'Bold Brand Band' },
  { id: 'classic-split', label: 'Classic Split' },
  { id: 'editorial-minimal', label: 'Editorial Minimal' },
  { id: 'tally-ledger', label: 'Tally / Vyapar Boxed' },
  { id: 'thermal-compact', label: '80mm Thermal Slip' },
];

const FONT_PAIRS: { id: FontPairing; label: string }[] = [
  { id: 'modern-jakarta', label: 'Plus Jakarta Sans' },
  { id: 'editorial-serif', label: 'Playfair + DM Sans' },
  { id: 'studio-bricolage', label: 'Bricolage + Jakarta' },
  { id: 'ledger-mono', label: 'JetBrains Mono Ledger' },
];

export const DesignStudioPanel: React.FC<DesignStudioPanelProps> = ({ design, onChange, onResetDesign }) => {
  const update = <K extends keyof DesignConfig>(key: K, value: DesignConfig[K]) => {
    onChange({ ...design, [key]: value });
  };

  return (
    <div className="space-y-5 overflow-y-auto pr-1 studio-scroll h-full pb-6">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-900">Visual Design Controls</span>
        <button
          type="button"
          onClick={onResetDesign}
          className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 transition-colors"
        >
          <RotateCcw className="w-3 h-3" />
          Reset Style
        </button>
      </div>

      {/* Paper Format */}
      <div>
        <label className="block text-xs font-medium text-slate-600 mb-1.5">Paper Size &amp; Format</label>
        <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-lg">
          {[
            { id: 'A4', label: 'A4 Sheet' },
            { id: 'A5', label: 'A5 Half' },
            { id: 'THERMAL_80', label: '80mm POS' },
          ].map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                const paper = p.id as PaperSize;
                onChange({
                  ...design,
                  paperSize: paper,
                  headerLayout: paper === 'THERMAL_80' ? 'thermal-compact' : design.headerLayout === 'thermal-compact' ? 'classic-split' : design.headerLayout,
                });
              }}
              className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                design.paperSize === p.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Header Architecture */}
      <div>
        <label className="block text-xs font-medium text-slate-600 mb-1.5">Layout Architecture</label>
        <div className="grid grid-cols-2 gap-1.5">
          {HEADER_STYLES.map((style) => (
            <button
              key={style.id}
              type="button"
              onClick={() =>
                onChange({
                  ...design,
                  headerLayout: style.id,
                  paperSize: style.id === 'thermal-compact' ? 'THERMAL_80' : design.paperSize === 'THERMAL_80' ? 'A4' : design.paperSize,
                })
              }
              className={`py-2 px-2.5 text-left text-xs rounded-lg border transition-colors ${
                design.headerLayout === style.id
                  ? 'border-slate-900 bg-slate-900 text-white font-medium'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
              }`}
            >
              {style.label}
            </button>
          ))}
        </div>
      </div>

      {/* Color & Accent */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-xs font-medium text-slate-600">Brand Accent &amp; Tint</label>
          <input
            type="color"
            value={design.accentColor}
            onChange={(e) => update('accentColor', e.target.value)}
            aria-label="Custom accent color"
            className="w-6 h-6 rounded cursor-pointer border border-slate-200 bg-transparent p-0"
          />
        </div>
        <div className="grid grid-cols-4 gap-2">
          {ACCENT_SWATCHES.map((swatch) => {
            const selected = design.accentColor.toLowerCase() === swatch.hex.toLowerCase();
            return (
              <button
                key={swatch.hex}
                type="button"
                onClick={() => onChange({ ...design, accentColor: swatch.hex, surfaceTint: swatch.tint })}
                className={`flex items-center gap-1.5 p-1.5 rounded-lg border text-[11px] transition-colors ${
                  selected ? 'border-slate-900 bg-slate-50 font-semibold' : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <span className="w-3.5 h-3.5 rounded-sm shrink-0" style={{ backgroundColor: swatch.hex }} />
                <span className="truncate text-slate-700">{swatch.label.split(' ')[0]}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Typography & Scale */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1.5">Typography</label>
          <select
            value={design.fontPairing}
            onChange={(e) => update('fontPairing', e.target.value as FontPairing)}
            className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
          >
            {FONT_PAIRS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1.5">
            Font Scale ({Math.round(design.fontScale * 100)}%)
          </label>
          <input
            type="range"
            min={0.85}
            max={1.15}
            step={0.01}
            value={design.fontScale}
            onChange={(e) => update('fontScale', Number(e.target.value))}
            className="w-full accent-slate-900 mt-2"
          />
        </div>
      </div>

      {/* Table Density & Corners */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1.5">Table Spacing</label>
          <select
            value={design.tableDensity}
            onChange={(e) => update('tableDensity', e.target.value as TableDensity)}
            className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
          >
            <option value="compact">Compact</option>
            <option value="comfortable">Comfortable</option>
            <option value="spacious">Spacious</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1.5">Corner Radius</label>
          <select
            value={design.borderRadius}
            onChange={(e) => update('borderRadius', e.target.value as DesignConfig['borderRadius'])}
            className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
          >
            <option value="none">Sharp (0px)</option>
            <option value="subtle">Subtle (6px)</option>
            <option value="rounded">Rounded (12px)</option>
          </select>
        </div>
      </div>

      {/* Document Watermark */}
      <div>
        <label className="block text-xs font-medium text-slate-600 mb-1">Sheet Watermark Stamp (optional)</label>
        <input
          type="text"
          value={design.watermarkText}
          onChange={(e) => update('watermarkText', e.target.value)}
          placeholder="e.g. PAID, ESTIMATE, DUPLICATE"
          className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
        />
      </div>

      {/* Granular Column & Block Toggles */}
      <div className="border-t border-slate-200 pt-3 space-y-2">
        <div className="text-xs font-semibold text-slate-800 mb-1">Columns &amp; Indian Compliance Blocks</div>
        {[
          { key: 'showGridBorders', label: 'Show Full Table Grid Borders' },
          { key: 'tableStriped', label: 'Zebra-Striped Item Rows' },
          { key: 'showHsnColumn', label: 'HSN / SAC Code Column' },
          { key: 'showDiscountColumn', label: 'Discount % Column' },
          { key: 'showTaxSplitColumns', label: 'CGST / SGST / IGST Split Columns' },
          { key: 'showHsnSummary', label: 'HSN-Wise Tax Summary Table' },
          { key: 'showAmountInWords', label: 'Amount in Words (Lakhs / Crores)' },
          { key: 'showUpiQr', label: 'Dynamic UPI Payment QR Code' },
          { key: 'showBankDetails', label: 'Bank Account & IFSC Block' },
          { key: 'showSignatureBlock', label: 'Authorised Signatory Block' },
          { key: 'showDigitalStamp', label: 'Circular Rubber Stamp Seal' },
        ].map((toggle) => (
          <label key={toggle.key} className="flex items-center justify-between text-xs text-slate-700 py-0.5 cursor-pointer">
            <span>{toggle.label}</span>
            <input
              type="checkbox"
              checked={Boolean(design[toggle.key as keyof DesignConfig])}
              onChange={(e) => update(toggle.key as keyof DesignConfig, e.target.checked as never)}
              className="rounded border-slate-300"
            />
          </label>
        ))}
      </div>
    </div>
  );
};
