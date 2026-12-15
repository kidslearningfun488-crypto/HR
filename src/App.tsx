import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import {
  FileText,
  FolderClock,
  LayoutTemplate,
  Palette,
  Printer,
  Wand2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { INDIAN_TEMPLATES } from './data/indianTemplates';
import type { BillData, DesignConfig, PaperSize, SavedDraft, TemplatePreset } from './types/bill';
import { computeBillTotals, formatINR } from './utils/indianFormat';
import { InvoicePreview } from './components/InvoicePreview';
import { ContentEditor } from './components/ContentEditor';
import { DesignStudioPanel } from './components/DesignStudioPanel';
import { TemplatesAndDraftsPanel } from './components/TemplatesAndDraftsPanel';

const SignaturePadModal = lazy(() =>
  import('./components/SignaturePadModal').then((m) => ({ default: m.SignaturePadModal })),
);
const PromptStudioModal = lazy(() =>
  import('./components/PromptStudioModal').then((m) => ({ default: m.PromptStudioModal })),
);

type WorkspaceTab = 'templates' | 'editor' | 'design' | 'drafts';

const DRAFTS_STORAGE_KEY = 'lekhabill_saved_drafts_v1';

const PAPER_WIDTH_PX: Record<PaperSize, number> = {
  A4: 794,
  A5: 559,
  THERMAL_80: 320,
};

function computeFitZoom(paperSize: PaperSize): number {
  if (typeof window === 'undefined') return 0.85;
  const w = window.innerWidth;
  const paperW = PAPER_WIDTH_PX[paperSize];
  const available = w < 1024 ? Math.max(260, w - 36) : Math.max(420, w - 540);
  const fit = Math.min(0.95, Math.max(0.38, Number((available / paperW).toFixed(2))));
  return w >= 1024 ? Math.min(0.85, fit) : fit;
}

export default function App() {
  const initialPreset = INDIAN_TEMPLATES[0];

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('templates');
  const [mobileView, setMobileView] = useState<'studio' | 'preview'>('studio');
  const [bill, setBill] = useState<BillData>(initialPreset.defaultData);
  const [design, setDesign] = useState<DesignConfig>(initialPreset.defaultDesign);
  const [zoom, setZoom] = useState<number>(() => computeFitZoom(initialPreset.defaultDesign.paperSize));
  const [signatureOpen, setSignatureOpen] = useState(false);
  const [promptModal, setPromptModal] = useState<{ open: boolean; tab: 'ai-draft' | 'master-prompt' }>({
    open: false,
    tab: 'ai-draft',
  });

  const handleFitZoom = useCallback(() => {
    setZoom(computeFitZoom(design.paperSize));
  }, [design.paperSize]);

  const [savedDrafts, setSavedDrafts] = useState<SavedDraft[]>(() => {
    try {
      const raw = localStorage.getItem(DRAFTS_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as SavedDraft[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(DRAFTS_STORAGE_KEY, JSON.stringify(savedDrafts));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedDrafts]);

  const totals = useMemo(() => computeBillTotals(bill), [bill]);

  const handleSelectTemplate = (preset: TemplatePreset) => {
    setBill(preset.defaultData);
    setDesign(preset.defaultDesign);
  };

  const handleResetDesign = () => {
    const matched = INDIAN_TEMPLATES.find((t) => t.id === design.templateId) || INDIAN_TEMPLATES[0];
    setDesign(matched.defaultDesign);
  };

  const handleSaveDraft = (name: string) => {
    const next: SavedDraft = {
      id: `draft-${Date.now()}`,
      name,
      updatedAt: new Date().toISOString(),
      data: bill,
      design,
    };
    setSavedDrafts((prev) => [next, ...prev]);
  };

  const handleLoadDraft = (draft: SavedDraft) => {
    setBill(draft.data);
    setDesign(draft.design);
  };

  const handleDeleteDraft = (id: string) => {
    setSavedDrafts((prev) => prev.filter((d) => d.id !== id));
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Bar Contract: Zone 1 (Wordmark) — Zone 2 (4 single-line links) — Zone 3 (1 Primary CTA) */}
      <header className="no-print h-14 px-6 bg-white border-b border-slate-200 flex items-center justify-between gap-8 shrink-0">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab('templates');
          }}
          className="font-display-bricolage text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          LekhaBill Studio
        </a>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <button
            type="button"
            onClick={() => setActiveTab('templates')}
            className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'templates' ? 'text-slate-900 underline underline-offset-4' : ''
            }`}
          >
            Templates
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('editor')}
            className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'editor' ? 'text-slate-900 underline underline-offset-4' : ''
            }`}
          >
            Edit Bill
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('design')}
            className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'design' ? 'text-slate-900 underline underline-offset-4' : ''
            }`}
          >
            Design Studio
          </button>
          <button
            type="button"
            onClick={() => setPromptModal({ open: true, tab: 'master-prompt' })}
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            Prompt Studio
          </button>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print / Save PDF</span>
          </button>
        </div>
      </header>

      {/* Mobile View Switcher */}
      <div className="no-print lg:hidden px-4 py-2 bg-white border-b border-slate-200 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg flex-1">
          <button
            type="button"
            onClick={() => setMobileView('studio')}
            className={`flex-1 py-1.5 text-xs font-medium rounded-md ${
              mobileView === 'studio' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            Editor &amp; Design
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileView('preview');
              setZoom(computeFitZoom(design.paperSize));
            }}
            className={`flex-1 py-1.5 text-xs font-medium rounded-md ${
              mobileView === 'preview' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            Live Sheet ({formatINR(totals.grandTotal)})
          </button>
        </div>
        <button
          type="button"
          onClick={() => setPromptModal({ open: true, tab: 'ai-draft' })}
          className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg shrink-0 whitespace-nowrap"
          aria-label="Open AI and Prompt Studio"
        >
          <Wand2 className="w-3.5 h-3.5" />
          <span>AI</span>
        </button>
      </div>

      {/* Main Studio Workspace */}
      <main className="flex-1 flex flex-col lg:flex-row lg:h-[calc(100vh-3.5rem)] overflow-hidden">
        {/* Left Inspector Sidebar */}
        <aside
          className={`no-print w-full lg:w-[430px] xl:w-[460px] bg-white border-r border-slate-200 flex flex-col shrink-0 ${
            mobileView === 'preview' ? 'hidden lg:flex' : 'flex'
          } h-[calc(100vh-7rem)] lg:h-full`}
        >
          {/* Studio Mode Tabs */}
          <div className="p-3 border-b border-slate-200 grid grid-cols-4 gap-1 bg-slate-50/70 shrink-0">
            {[
              { id: 'templates', label: 'Templates', icon: LayoutTemplate },
              { id: 'editor', label: 'Content', icon: FileText },
              { id: 'design', label: 'Design', icon: Palette },
              { id: 'drafts', label: 'Saved', icon: FolderClock },
            ].map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id as WorkspaceTab)}
                  className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Active Inspector Content */}
          <div className="p-4 flex-1 overflow-hidden flex flex-col">
            {(activeTab === 'templates' || activeTab === 'drafts') && (
              <TemplatesAndDraftsPanel
                mode={activeTab}
                activeTemplateId={design.templateId}
                savedDrafts={savedDrafts}
                currentBill={bill}
                currentDesign={design}
                onSelectTemplate={handleSelectTemplate}
                onSaveDraft={handleSaveDraft}
                onLoadDraft={handleLoadDraft}
                onDeleteDraft={handleDeleteDraft}
                onImportJson={(data, nextDesign) => {
                  setBill(data);
                  setDesign(nextDesign);
                }}
              />
            )}

            {activeTab === 'editor' && (
              <ContentEditor
                bill={bill}
                onChange={setBill}
                onOpenSignaturePad={() => setSignatureOpen(true)}
              />
            )}

            {activeTab === 'design' && (
              <DesignStudioPanel
                design={design}
                onChange={setDesign}
                onResetDesign={handleResetDesign}
              />
            )}
          </div>
        </aside>

        {/* Right Live Sheet Canvas */}
        <section
          className={`flex-1 flex flex-col bg-slate-100/90 overflow-hidden ${
            mobileView === 'studio' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {/* Canvas Summary & Zoom Bar */}
          <div className="no-print px-5 py-2.5 bg-white/90 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-4 text-xs text-slate-600 tabular-nums">
              <span>
                Supply:{' '}
                <strong className="text-slate-900 font-semibold">
                  {totals.isInterState ? 'Inter-State (IGST)' : 'Intra-State (CGST + SGST)'}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Taxable: <strong className="text-slate-900 font-semibold">{formatINR(totals.taxableTotal)}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                GST: <strong className="text-slate-900 font-semibold">{formatINR(totals.taxTotal)}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Total: <strong className="text-slate-900 font-bold">{formatINR(totals.grandTotal)}</strong>
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setPromptModal({ open: true, tab: 'ai-draft' })}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>AI Draft from Prompt</span>
              </button>

              <div className="flex items-center gap-1 bg-slate-100 rounded-lg p-0.5 tabular-nums">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.35, Number((z - 0.1).toFixed(2))))}
                  className="p-1.5 text-slate-600 hover:text-slate-900 rounded"
                  aria-label="Zoom out"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="text-xs font-medium text-slate-700 px-1.5 w-11 text-center">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(1.2, Number((z + 0.1).toFixed(2))))}
                  className="p-1.5 text-slate-600 hover:text-slate-900 rounded"
                  aria-label="Zoom in"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleFitZoom}
                  className="px-2 py-1 text-[11px] font-medium text-slate-600 hover:text-slate-900 rounded"
                  aria-label="Fit invoice to screen"
                >
                  Fit
                </button>
              </div>
            </div>
          </div>

          {/* Scrollable Paper Sheet Viewport */}
          <div className="print-canvas-wrapper flex-1 overflow-auto p-4 sm:p-6 md:p-10 studio-scroll">
            <InvoicePreview bill={bill} totals={totals} design={design} zoom={zoom} />
          </div>
        </section>
      </main>

      <Suspense fallback={null}>
        {signatureOpen && (
          <SignaturePadModal
            isOpen={signatureOpen}
            onClose={() => setSignatureOpen(false)}
            onSave={(dataUrl) => setBill((prev) => ({ ...prev, signatureDataUrl: dataUrl }))}
          />
        )}

        {promptModal.open && (
          <PromptStudioModal
            isOpen={promptModal.open}
            initialTab={promptModal.tab}
            activeTemplateId={design.templateId}
            currentBill={bill}
            onClose={() => setPromptModal((prev) => ({ ...prev, open: false }))}
            onApplyGeneratedBill={(nextBill) => {
              setBill(nextBill);
              setActiveTab('editor');
            }}
          />
        )}
      </Suspense>
    </div>
  );
}
