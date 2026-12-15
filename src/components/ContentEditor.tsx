import React, { useState } from 'react';
import { Plus, Trash2, Upload, PenTool, Building2, UserCheck, ListOrdered, Landmark } from 'lucide-react';
import type { BillData, BillItem, PartyInfo } from '../types/bill';
import { INDIAN_STATES, validateGSTIN, getStateCode } from '../utils/indianFormat';

interface ContentEditorProps {
  bill: BillData;
  onChange: (next: BillData) => void;
  onOpenSignaturePad: () => void;
}

type EditorSection = 'meta' | 'parties' | 'items' | 'bank';

const GST_SLABS = [0, 3, 5, 12, 18, 28];

export const ContentEditor: React.FC<ContentEditorProps> = ({ bill, onChange, onOpenSignaturePad }) => {
  const [section, setSection] = useState<EditorSection>('items');

  const updateMeta = <K extends keyof BillData>(key: K, value: BillData[K]) => {
    onChange({ ...bill, [key]: value });
  };

  const updateParty = (which: 'seller' | 'buyer', key: keyof PartyInfo, value: string) => {
    const nextParty = { ...bill[which], [key]: value };
    if (key === 'gstin' && value.trim().length >= 2) {
      const code = getStateCode('', value);
      const matched = INDIAN_STATES.find((s) => s.code === code);
      if (matched) {
        nextParty.state = matched.name;
      }
      if (value.trim().length >= 12) {
        nextParty.pan = value.trim().toUpperCase().slice(2, 12);
      }
    }
    const nextBill: BillData = { ...bill, [which]: nextParty };
    if (which === 'buyer' && key === 'state' && value) {
      nextBill.placeOfSupply = value;
    }
    if (which === 'buyer' && key === 'gstin' && nextParty.state) {
      nextBill.placeOfSupply = nextParty.state;
    }
    onChange(nextBill);
  };

  const updateItem = (id: string, patch: Partial<BillItem>) => {
    onChange({
      ...bill,
      items: bill.items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    });
  };

  const addItem = () => {
    const newItem: BillItem = {
      id: `item-${Date.now()}`,
      name: '',
      description: '',
      hsnSac: '998314',
      qty: 1,
      unit: 'Nos',
      rate: 0,
      discountPct: 0,
      gstRate: 18,
      cessPct: 0,
    };
    onChange({ ...bill, items: [...bill.items, newItem] });
  };

  const removeItem = (id: string) => {
    if (bill.items.length <= 1) return;
    onChange({ ...bill, items: bill.items.filter((i) => i.id !== id) });
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateMeta('logoDataUrl', reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const sellerGstinCheck = validateGSTIN(bill.seller.gstin);
  const buyerGstinCheck = validateGSTIN(bill.buyer.gstin);

  return (
    <div className="flex flex-col h-full">
      {/* Sub-navigation tabs */}
      <div className="grid grid-cols-4 gap-1 p-1.5 bg-slate-100 rounded-lg mb-4 shrink-0">
        {[
          { id: 'items', label: 'Items', icon: ListOrdered },
          { id: 'parties', label: 'Parties', icon: Building2 },
          { id: 'meta', label: 'Invoice', icon: UserCheck },
          { id: 'bank', label: 'Bank & Sign', icon: Landmark },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = section === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSection(tab.id as EditorSection)}
              className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                active ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Scrollable Editor Body */}
      <div className="space-y-4 overflow-y-auto pr-1 studio-scroll flex-1">
        {section === 'meta' && (
          <div className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Document Title</label>
                <input
                  type="text"
                  value={bill.documentTitle}
                  onChange={(e) => updateMeta('documentTitle', e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-slate-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Copy / License Label</label>
                <input
                  type="text"
                  value={bill.copyLabel}
                  onChange={(e) => updateMeta('copyLabel', e.target.value)}
                  placeholder="Original for Recipient"
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-slate-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Invoice / Bill No.</label>
                <input
                  type="text"
                  value={bill.invoiceNumber}
                  onChange={(e) => updateMeta('invoiceNumber', e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white tabular-nums focus:outline-none focus:border-slate-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Place of Supply (State)</label>
                <select
                  value={bill.placeOfSupply}
                  onChange={(e) => updateMeta('placeOfSupply', e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-slate-400"
                >
                  <option value="">Same as Seller</option>
                  {INDIAN_STATES.map((s) => (
                    <option key={s.code} value={s.name}>
                      {s.code} - {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Invoice Date</label>
                <input
                  type="date"
                  value={bill.invoiceDate}
                  onChange={(e) => updateMeta('invoiceDate', e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white tabular-nums focus:outline-none focus:border-slate-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Due Date</label>
                <input
                  type="date"
                  value={bill.dueDate}
                  onChange={(e) => updateMeta('dueDate', e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white tabular-nums focus:outline-none focus:border-slate-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">PO / Reference No.</label>
                <input
                  type="text"
                  value={bill.poNumber}
                  onChange={(e) => updateMeta('poNumber', e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-slate-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">E-Way Bill No.</label>
                <input
                  type="text"
                  value={bill.eWayBillNo}
                  onChange={(e) => updateMeta('eWayBillNo', e.target.value)}
                  placeholder="Optional 12-digit EWB"
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white tabular-nums focus:outline-none focus:border-slate-400"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200 space-y-2.5">
              <label className="flex items-center justify-between text-xs text-slate-700 cursor-pointer">
                <span>Rates are GST Inclusive (MRP mode)</span>
                <input
                  type="checkbox"
                  checked={bill.taxInclusive}
                  onChange={(e) => updateMeta('taxInclusive', e.target.checked)}
                  className="rounded border-slate-300"
                />
              </label>
              <label className="flex items-center justify-between text-xs text-slate-700 cursor-pointer">
                <span>Reverse Charge Mechanism (RCM)</span>
                <input
                  type="checkbox"
                  checked={bill.reverseCharge}
                  onChange={(e) => updateMeta('reverseCharge', e.target.checked)}
                  className="rounded border-slate-300"
                />
              </label>
              <label className="flex items-center justify-between text-xs text-slate-700 cursor-pointer">
                <span>Auto Round-Off to Nearest ₹1</span>
                <input
                  type="checkbox"
                  checked={bill.roundOffEnabled}
                  onChange={(e) => updateMeta('roundOffEnabled', e.target.checked)}
                  className="rounded border-slate-300"
                />
              </label>
            </div>
          </div>
        )}

        {section === 'parties' && (
          <div className="space-y-5">
            {/* Seller Block */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold text-slate-900">Seller / Your Business</h4>
                <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{bill.logoDataUrl ? 'Change Logo' : 'Upload Logo'}</span>
                  <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                </label>
              </div>
              {bill.logoDataUrl && (
                <div className="flex items-center justify-between p-2 bg-slate-50 border border-slate-200 rounded-lg">
                  <img src={bill.logoDataUrl} alt="Logo" className="h-8 object-contain" />
                  <button
                    type="button"
                    onClick={() => updateMeta('logoDataUrl', '')}
                    className="text-xs text-rose-600 hover:underline"
                  >
                    Remove
                  </button>
                </div>
              )}
              <input
                type="text"
                placeholder="Business / Legal Name"
                value={bill.seller.name}
                onChange={(e) => updateParty('seller', 'name', e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              />
              <input
                type="text"
                placeholder="Tagline / Subtitle (optional)"
                value={bill.seller.tagline || ''}
                onChange={(e) => updateParty('seller', 'tagline', e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <input
                    type="text"
                    placeholder="Seller GSTIN (15 chars)"
                    value={bill.seller.gstin}
                    onChange={(e) => updateParty('seller', 'gstin', e.target.value.toUpperCase())}
                    className={`w-full px-3 py-2 text-xs border rounded-lg bg-white font-mono-jetbrains ${
                      sellerGstinCheck.valid ? 'border-slate-200' : 'border-amber-500'
                    }`}
                  />
                  {!sellerGstinCheck.valid && (
                    <p className="text-[11px] text-amber-700 mt-0.5">{sellerGstinCheck.reason}</p>
                  )}
                </div>
                <input
                  type="text"
                  placeholder="PAN (10 chars)"
                  value={bill.seller.pan}
                  onChange={(e) => updateParty('seller', 'pan', e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white font-mono-jetbrains"
                />
              </div>
              <input
                type="text"
                placeholder="Street Address"
                value={bill.seller.address}
                onChange={(e) => updateParty('seller', 'address', e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  placeholder="City"
                  value={bill.seller.city}
                  onChange={(e) => updateParty('seller', 'city', e.target.value)}
                  className="px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                />
                <select
                  value={bill.seller.state}
                  onChange={(e) => updateParty('seller', 'state', e.target.value)}
                  className="px-2 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                >
                  <option value="">State</option>
                  {INDIAN_STATES.map((s) => (
                    <option key={s.code} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="PIN"
                  value={bill.seller.pincode}
                  onChange={(e) => updateParty('seller', 'pincode', e.target.value)}
                  className="px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white tabular-nums"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Phone"
                  value={bill.seller.phone}
                  onChange={(e) => updateParty('seller', 'phone', e.target.value)}
                  className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                />
                <input
                  type="email"
                  placeholder="Email"
                  value={bill.seller.email}
                  onChange={(e) => updateParty('seller', 'email', e.target.value)}
                  className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                />
              </div>
            </div>

            <div className="border-t border-slate-200 pt-4 space-y-2.5">
              <h4 className="text-xs font-semibold text-slate-900">Buyer / Bill To</h4>
              <input
                type="text"
                placeholder="Client / Company Name"
                value={bill.buyer.name}
                onChange={(e) => updateParty('buyer', 'name', e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <input
                    type="text"
                    placeholder="Buyer GSTIN (optional)"
                    value={bill.buyer.gstin}
                    onChange={(e) => updateParty('buyer', 'gstin', e.target.value.toUpperCase())}
                    className={`w-full px-3 py-2 text-xs border rounded-lg bg-white font-mono-jetbrains ${
                      buyerGstinCheck.valid ? 'border-slate-200' : 'border-amber-500'
                    }`}
                  />
                  {!buyerGstinCheck.valid && (
                    <p className="text-[11px] text-amber-700 mt-0.5">{buyerGstinCheck.reason}</p>
                  )}
                </div>
                <input
                  type="text"
                  placeholder="Buyer PAN"
                  value={bill.buyer.pan}
                  onChange={(e) => updateParty('buyer', 'pan', e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white font-mono-jetbrains"
                />
              </div>
              <input
                type="text"
                placeholder="Address"
                value={bill.buyer.address}
                onChange={(e) => updateParty('buyer', 'address', e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  placeholder="City"
                  value={bill.buyer.city}
                  onChange={(e) => updateParty('buyer', 'city', e.target.value)}
                  className="px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                />
                <select
                  value={bill.buyer.state}
                  onChange={(e) => updateParty('buyer', 'state', e.target.value)}
                  className="px-2 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                >
                  <option value="">State</option>
                  {INDIAN_STATES.map((s) => (
                    <option key={s.code} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="PIN"
                  value={bill.buyer.pincode}
                  onChange={(e) => updateParty('buyer', 'pincode', e.target.value)}
                  className="px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white tabular-nums"
                />
              </div>
            </div>
          </div>
        )}

        {section === 'items' && (
          <div className="space-y-3">
            {bill.items.map((item, idx) => (
              <div key={item.id} className="p-3 border border-slate-200 rounded-lg bg-white space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-500">Item {idx + 1}</span>
                  {bill.items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="text-slate-400 hover:text-rose-600 p-1 rounded transition-colors"
                      aria-label={`Delete item ${idx + 1}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <input
                  type="text"
                  placeholder="Product or Service Name"
                  value={item.name}
                  onChange={(e) => updateItem(item.id, { name: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs font-medium border border-slate-200 rounded-md"
                />
                <input
                  type="text"
                  placeholder="Sub-description, Batch/Serial, or Spec"
                  value={item.description}
                  onChange={(e) => updateItem(item.id, { description: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs text-slate-600 border border-slate-200 rounded-md"
                />

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">HSN / SAC</label>
                    <input
                      type="text"
                      value={item.hsnSac}
                      onChange={(e) => updateItem(item.id, { hsnSac: e.target.value })}
                      className="w-full px-2 py-1.5 text-xs border border-slate-200 rounded-md tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">Qty</label>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={item.qty}
                      onChange={(e) => updateItem(item.id, { qty: Number(e.target.value) })}
                      className="w-full px-2 py-1.5 text-xs border border-slate-200 rounded-md tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">Unit</label>
                    <input
                      type="text"
                      value={item.unit}
                      onChange={(e) => updateItem(item.id, { unit: e.target.value })}
                      className="w-full px-2 py-1.5 text-xs border border-slate-200 rounded-md"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">Rate (₹)</label>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={item.rate}
                      onChange={(e) => updateItem(item.id, { rate: Number(e.target.value) })}
                      className="w-full px-2 py-1.5 text-xs border border-slate-200 rounded-md tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">Disc %</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      step="any"
                      value={item.discountPct}
                      onChange={(e) => updateItem(item.id, { discountPct: Number(e.target.value) })}
                      className="w-full px-2 py-1.5 text-xs border border-slate-200 rounded-md tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-0.5">GST %</label>
                    <select
                      value={item.gstRate}
                      onChange={(e) => updateItem(item.id, { gstRate: Number(e.target.value) })}
                      className="w-full px-2 py-1.5 text-xs border border-slate-200 rounded-md tabular-nums bg-white"
                    >
                      {GST_SLABS.map((slab) => (
                        <option key={slab} value={slab}>
                          {slab}%
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={addItem}
              className="w-full py-2.5 px-3 border border-dashed border-slate-300 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-400 flex items-center justify-center gap-1.5 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add Line Item
            </button>

            <div className="pt-3 border-t border-slate-200 grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Freight / Packing (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={bill.shippingCharge}
                  onChange={(e) => updateMeta('shippingCharge', Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-md tabular-nums bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Extra Disc (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={bill.additionalDiscount}
                  onChange={(e) => updateMeta('additionalDiscount', Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-md tabular-nums bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Paid / Adv (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={bill.amountPaid}
                  onChange={(e) => updateMeta('amountPaid', Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-md tabular-nums bg-white"
                />
              </div>
            </div>
          </div>
        )}

        {section === 'bank' && (
          <div className="space-y-4">
            <div className="space-y-2.5">
              <h4 className="text-xs font-semibold text-slate-900">Indian Bank &amp; UPI QR</h4>
              <input
                type="text"
                placeholder="UPI ID (e.g. business@hdfcbank)"
                value={bill.bank.upiId}
                onChange={(e) => onChange({ ...bill, bank: { ...bill.bank, upiId: e.target.value } })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Bank Name"
                  value={bill.bank.bankName}
                  onChange={(e) => onChange({ ...bill, bank: { ...bill.bank, bankName: e.target.value } })}
                  className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                />
                <input
                  type="text"
                  placeholder="Branch"
                  value={bill.bank.branch}
                  onChange={(e) => onChange({ ...bill, bank: { ...bill.bank, branch: e.target.value } })}
                  className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Account Number"
                  value={bill.bank.accountNumber}
                  onChange={(e) => onChange({ ...bill, bank: { ...bill.bank, accountNumber: e.target.value } })}
                  className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white tabular-nums"
                />
                <input
                  type="text"
                  placeholder="IFSC Code"
                  value={bill.bank.ifsc}
                  onChange={(e) => onChange({ ...bill, bank: { ...bill.bank, ifsc: e.target.value.toUpperCase() } })}
                  className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white font-mono-jetbrains"
                />
              </div>
            </div>

            <div className="border-t border-slate-200 pt-3 space-y-2.5">
              <h4 className="text-xs font-semibold text-slate-900">Authorised Signatory &amp; Stamp</h4>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Signatory Name"
                  value={bill.signatoryName}
                  onChange={(e) => updateMeta('signatoryName', e.target.value)}
                  className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                />
                <input
                  type="text"
                  placeholder="Designation"
                  value={bill.signatoryTitle}
                  onChange={(e) => updateMeta('signatoryTitle', e.target.value)}
                  className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                />
              </div>
              <input
                type="text"
                placeholder="Rubber Stamp Text (e.g. COMPANY SEAL)"
                value={bill.stampText}
                onChange={(e) => updateMeta('stampText', e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onOpenSignaturePad}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  <PenTool className="w-3.5 h-3.5" />
                  {bill.signatureDataUrl ? 'Redraw Signature' : 'Draw Digital Signature'}
                </button>
                {bill.signatureDataUrl && (
                  <button
                    type="button"
                    onClick={() => updateMeta('signatureDataUrl', '')}
                    className="py-2 px-3 text-xs text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            <div className="border-t border-slate-200 pt-3 space-y-2.5">
              <h4 className="text-xs font-semibold text-slate-900">Notes &amp; Terms</h4>
              <textarea
                rows={2}
                placeholder="Dispatch notes, UPI ref, or remarks..."
                value={bill.notes}
                onChange={(e) => updateMeta('notes', e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              />
              <textarea
                rows={3}
                placeholder="Terms and Conditions..."
                value={bill.terms}
                onChange={(e) => updateMeta('terms', e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
