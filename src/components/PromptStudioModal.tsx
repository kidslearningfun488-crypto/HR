import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Loader2, Wand2, X } from 'lucide-react';
import type { BillData } from '../types/bill';
import {
  compileGoogleAIStudioPrompt,
  DEFAULT_PROMPT_CONFIG,
  type PromptBuilderConfig,
} from '../data/masterPrompt';

interface PromptStudioModalProps {
  isOpen: boolean;
  initialTab?: 'ai-draft' | 'master-prompt';
  activeTemplateId: string;
  currentBill: BillData;
  onClose: () => void;
  onApplyGeneratedBill: (nextBill: BillData) => void;
}

const EXAMPLE_PROMPTS = [
  'GST tax invoice from an IT consultancy in Bengaluru to a retail brand in Mumbai for UI/UX Design (₹85,000, SAC 998314) and Frontend React build (₹1,20,000, SAC 998313) at 18% GST.',
  'Wholesale electrical goods tax invoice in Pune for 25 LED Street Lights @ ₹3,200 each (HSN 94054090, 12% GST, 5% discount) plus ₹1,200 freight.',
  'Retail pharmacy cash memo in Delhi for 2 strips Dolo 650 (₹34 each) and 1 Omron BP Monitor (₹2,150, 12% GST) paid via UPI.',
];

export const PromptStudioModal: React.FC<PromptStudioModalProps> = ({
  isOpen,
  initialTab = 'ai-draft',
  activeTemplateId,
  currentBill,
  onClose,
  onApplyGeneratedBill,
}) => {
  const [tab, setTab] = useState<'ai-draft' | 'master-prompt'>(initialTab);
  const [promptInput, setPromptInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setTab(initialTab);
    }
  }, [initialTab, isOpen]);

  const [promptConfig, setPromptConfig] = useState<PromptBuilderConfig>(DEFAULT_PROMPT_CONFIG);
  const [copied, setCopied] = useState(false);

  const compiledPrompt = useMemo(() => compileGoogleAIStudioPrompt(promptConfig), [promptConfig]);

  if (!isOpen) return null;

  const handleGenerateBill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promptInput.trim()) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/generate-bill', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: promptInput, templateId: activeTemplateId }),
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.error || 'Could not draft bill from prompt.');
      }

      const g = payload.bill;
      const merged: BillData = {
        ...currentBill,
        documentTitle: g.documentTitle || currentBill.documentTitle,
        invoiceNumber: g.invoiceNumber || currentBill.invoiceNumber,
        invoiceDate: g.invoiceDate || currentBill.invoiceDate,
        dueDate: g.dueDate || currentBill.dueDate,
        placeOfSupply: g.placeOfSupply || g.buyer?.state || currentBill.placeOfSupply,
        reverseCharge: typeof g.reverseCharge === 'boolean' ? g.reverseCharge : currentBill.reverseCharge,
        seller: {
          ...currentBill.seller,
          ...(g.seller || {}),
        },
        buyer: {
          ...currentBill.buyer,
          ...(g.buyer || {}),
        },
        items:
          Array.isArray(g.items) && g.items.length > 0
            ? g.items.map((item: Record<string, unknown>, idx: number) => ({
                id: `ai-item-${Date.now()}-${idx}`,
                name: String(item.name || 'Item'),
                description: String(item.description || ''),
                hsnSac: String(item.hsnSac || ''),
                qty: Number(item.qty) || 1,
                unit: String(item.unit || 'Nos'),
                rate: Number(item.rate) || 0,
                discountPct: Number(item.discountPct) || 0,
                gstRate: Number(item.gstRate) ?? 18,
                cessPct: 0,
              }))
            : currentBill.items,
        bank: {
          ...currentBill.bank,
          bankName: g.bankName || currentBill.bank.bankName,
          accountNumber: g.accountNumber || currentBill.bank.accountNumber,
          ifsc: g.ifsc || currentBill.bank.ifsc,
          upiId: g.upiId || currentBill.bank.upiId,
        },
        notes: g.notes ?? currentBill.notes,
        terms: g.terms ?? currentBill.terms,
      };
      onApplyGeneratedBill(merged);
      onClose();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unexpected error generating bill.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(compiledPrompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="bg-white border border-slate-200 rounded-xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[88vh]">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 shrink-0">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setTab('ai-draft')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                tab === 'ai-draft' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              AI Bill Drafter
            </button>
            <button
              type="button"
              onClick={() => setTab('master-prompt')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                tab === 'master-prompt' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Google AI Studio Master Prompt
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md transition-colors"
            aria-label="Close prompt studio"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto studio-scroll flex-1">
          {tab === 'ai-draft' ? (
            <form onSubmit={handleGenerateBill} className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Describe your Indian bill or GST invoice</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Enter seller, buyer, items, amounts, or state details in plain English. Gemini fills GSTIN, HSN/SAC codes,
                  CGST/SGST/IGST splits, and Indian formatting directly onto your live template.
                </p>
              </div>

              <textarea
                rows={4}
                value={promptInput}
                onChange={(e) => setPromptInput(e.target.value)}
                placeholder="e.g. Create a GST tax invoice from Jaipur Marble Craft to a hotel in Delhi for 450 sq.ft Makrana Marble @ ₹680/sq.ft with 18% IGST..."
                className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-slate-500 leading-relaxed"
              />

              <div className="space-y-1.5">
                <div className="text-[11px] font-medium text-slate-500">Quick Indian Scenarios</div>
                <div className="flex flex-col gap-1.5">
                  {EXAMPLE_PROMPTS.map((ex, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setPromptInput(ex)}
                      className="text-left text-xs text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg px-3 py-2 transition-colors"
                    >
                      {ex}
                    </button>
                  ))}
                </div>
              </div>

              {errorMsg && (
                <div className="p-3 rounded-lg border border-rose-200 bg-rose-50 text-xs text-rose-700">{errorMsg}</div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading || !promptInput.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
                >
                  {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
                  {loading ? 'Drafting Invoice...' : 'Draft Bill onto Canvas'}
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Reusable Google AI Studio Master Prompt</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Customize the app name or target audience below and copy this complete specification prompt for Google AI Studio.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">App Name</label>
                  <input
                    type="text"
                    value={promptConfig.appName}
                    onChange={(e) => setPromptConfig({ ...promptConfig, appName: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Target Users</label>
                  <input
                    type="text"
                    value={promptConfig.targetUsers}
                    onChange={(e) => setPromptConfig({ ...promptConfig, targetUsers: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="relative">
                <pre className="p-3.5 bg-slate-950 text-slate-100 rounded-lg text-[11.5px] leading-relaxed whitespace-pre-wrap font-mono-jetbrains max-h-72 overflow-y-auto studio-scroll">
                  {compiledPrompt}
                </pre>
                <button
                  type="button"
                  onClick={handleCopyPrompt}
                  className="absolute top-2.5 right-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white text-slate-900 rounded-md shadow-sm hover:bg-slate-100 transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy Prompt'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
