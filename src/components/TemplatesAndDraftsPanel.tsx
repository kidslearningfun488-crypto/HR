import React, { useState } from 'react';
import { Check, Download, FileUp, FolderOpen, Plus, Trash2 } from 'lucide-react';
import type { BillData, DesignConfig, SavedDraft, TemplateCategory, TemplatePreset } from '../types/bill';
import { INDIAN_TEMPLATES } from '../data/indianTemplates';
import { computeBillTotals, formatINR } from '../utils/indianFormat';

interface TemplatesAndDraftsPanelProps {
  mode: 'templates' | 'drafts';
  activeTemplateId: string;
  savedDrafts: SavedDraft[];
  currentBill: BillData;
  currentDesign: DesignConfig;
  onSelectTemplate: (preset: TemplatePreset) => void;
  onSaveDraft: (name: string) => void;
  onLoadDraft: (draft: SavedDraft) => void;
  onDeleteDraft: (id: string) => void;
  onImportJson: (bill: BillData, design: DesignConfig) => void;
}

const FILTER_GROUPS: { id: 'all' | TemplateCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'gst-tax', label: 'GST B2B' },
  { id: 'retail-pos', label: 'Retail' },
  { id: 'freelance', label: 'Studio' },
  { id: 'proforma', label: 'Estimate' },
  { id: 'pharmacy', label: 'Pharma' },
  { id: 'restaurant', label: 'Café 80mm' },
  { id: 'challan', label: 'Challan' },
  { id: 'rent-receipt', label: 'HRA Rent' },
];

export const TemplatesAndDraftsPanel: React.FC<TemplatesAndDraftsPanelProps> = ({
  mode,
  activeTemplateId,
  savedDrafts,
  currentBill,
  currentDesign,
  onSelectTemplate,
  onSaveDraft,
  onLoadDraft,
  onDeleteDraft,
  onImportJson,
}) => {
  const [filter, setFilter] = useState<'all' | TemplateCategory>('all');
  const [draftName, setDraftName] = useState('');
  const [importError, setImportError] = useState<string | null>(null);

  if (mode === 'templates') {
    const filtered =
      filter === 'all' ? INDIAN_TEMPLATES : INDIAN_TEMPLATES.filter((t) => t.category === filter);

    return (
      <div className="flex flex-col h-full">
        <div className="flex flex-wrap gap-1 mb-3 shrink-0">
          {FILTER_GROUPS.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setFilter(g.id)}
              className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
                filter === g.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:text-slate-900'
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>

        <div className="space-y-2.5 overflow-y-auto pr-1 studio-scroll flex-1 pb-4">
          {filtered.map((preset) => {
            const active = preset.id === activeTemplateId;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectTemplate(preset)}
                className={`w-full text-left p-3.5 rounded-lg border transition-colors ${
                  active
                    ? 'border-slate-900 bg-slate-50'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-slate-900">{preset.name}</div>
                    <div className="text-[11px] text-slate-500 mt-1">{preset.subtitle}</div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className="w-3.5 h-3.5 rounded-sm border border-black/10"
                      style={{ backgroundColor: preset.defaultDesign.accentColor }}
                    />
                    {active && <Check className="w-4 h-4 text-slate-900" />}
                  </div>
                </div>
                <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                  <span>{preset.defaultDesign.paperSize === 'THERMAL_80' ? '80mm Thermal' : preset.defaultDesign.paperSize}</span>
                  <span>{preset.defaultData.documentTitle}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // Saved Drafts + JSON Export/Import
  const handleCreateDraft = (e: React.FormEvent) => {
    e.preventDefault();
    const label = draftName.trim() || `${currentBill.documentTitle} - ${currentBill.invoiceNumber}`;
    onSaveDraft(label);
    setDraftName('');
  };

  const handleExportJson = () => {
    const payload = JSON.stringify({ data: currentBill, design: currentDesign }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(currentBill.invoiceNumber || 'invoice').replace(/[^a-zA-Z0-9_-]/g, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed?.data?.seller || !parsed?.design?.paperSize) {
          throw new Error('Invalid LekhaBill template JSON file.');
        }
        onImportJson(parsed.data, parsed.design);
      } catch (err: unknown) {
        setImportError(err instanceof Error ? err.message : 'Failed to import JSON.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="flex flex-col h-full space-y-4">
      <form onSubmit={handleCreateDraft} className="space-y-2 shrink-0">
        <label className="block text-xs font-medium text-slate-700">Save Current Bill &amp; Design Preset</label>
        <div className="flex gap-2">
          <input
            type="text"
            value={draftName}
            onChange={(e) => setDraftName(e.target.value)}
            placeholder="Preset name (e.g. Acme Monthly GST)"
            className="flex-1 px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Save
          </button>
        </div>
      </form>

      <div className="grid grid-cols-2 gap-2 shrink-0">
        <button
          type="button"
          onClick={handleExportJson}
          className="inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg"
        >
          <Download className="w-3.5 h-3.5" />
          Export JSON
        </button>
        <label className="inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer">
          <FileUp className="w-3.5 h-3.5" />
          Import JSON
          <input type="file" accept="application/json" onChange={handleImportFile} className="hidden" />
        </label>
      </div>
      {importError && <div className="text-xs text-rose-600">{importError}</div>}

      <div className="border-t border-slate-200 pt-3 flex-1 overflow-y-auto studio-scroll space-y-2">
        <div className="text-xs font-semibold text-slate-800">Saved Browser Drafts ({savedDrafts.length})</div>
        {savedDrafts.length === 0 ? (
          <div className="p-4 border border-dashed border-slate-200 rounded-lg text-center text-xs text-slate-500">
            No saved drafts yet. Save your customized template or bill above to reuse it anytime.
          </div>
        ) : (
          savedDrafts.map((draft) => {
            const draftTotals = computeBillTotals(draft.data);
            return (
              <div
                key={draft.id}
                className="p-3 border border-slate-200 rounded-lg bg-white flex items-center justify-between gap-2"
              >
                <button
                  type="button"
                  onClick={() => onLoadDraft(draft)}
                  className="text-left flex-1 min-w-0"
                >
                  <div className="text-xs font-semibold text-slate-900 truncate">{draft.name}</div>
                  <div className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                    {draft.data.invoiceNumber} · {formatINR(draftTotals.grandTotal)}
                  </div>
                </button>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onLoadDraft(draft)}
                    className="p-1.5 text-slate-600 hover:text-slate-900 rounded"
                    aria-label="Open draft"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteDraft(draft.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 rounded"
                    aria-label="Delete draft"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
