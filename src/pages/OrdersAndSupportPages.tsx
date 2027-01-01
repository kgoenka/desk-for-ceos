import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { collection, deleteDoc, doc, onSnapshot, query, where } from 'firebase/firestore';
import { FileText, LogIn, Printer, Trash2 } from 'lucide-react';
import { db } from '../firebase';
import { useSite } from '../context/SiteContext';
import { useSetupStore } from '../store/useSetupStore';
import { formatInr } from '../data/vantageTypes';
import { SeoHead } from '../components/SeoHead';

export const OrdersPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, authReady, signIn, brand } = useSite();
  const { loadSavedSetup } = useSetupStore();

  const [orders, setOrders] = useState<Array<Record<string, any>>>([]);
  const [builds, setBuilds] = useState<Array<Record<string, any>>>([]);
  const [printingOrder, setPrintingOrder] = useState<Record<string, any> | null>(null);

  useEffect(() => {
    if (!user) {
      setOrders([]);
      setBuilds([]);
      return;
    }
    const u1 = onSnapshot(
      query(collection(db, 'orders'), where('ownerId', '==', user.uid)),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a: any, b: any) => String(b.createdAt).localeCompare(String(a.createdAt)));
        setOrders(list);
      },
      () => {}
    );
    const u2 = onSnapshot(
      query(collection(db, 'workspace_builds'), where('ownerId', '==', user.uid)),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a: any, b: any) => String(b.createdAt).localeCompare(String(a.createdAt)));
        setBuilds(list);
      },
      () => {}
    );
    return () => {
      u1();
      u2();
    };
  }, [user]);

  const parsedInvoiceItems: Array<Record<string, any>> = (() => {
    if (!printingOrder?.itemsJson) return [];
    try {
      const arr = JSON.parse(printingOrder.itemsJson);
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  })();

  if (!authReady) return null;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <SeoHead titleOverride="Orders & GST Invoices | VANTAGE" />

      <div className="border-b border-[#E7E3DC] pb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs font-mono-spec text-[#8A5A36] uppercase tracking-widest">
            Customer Orders
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#141413] mt-1">
            Orders, Saved Configurations &amp; GST Invoices
          </h1>
        </div>
        {!user && (
          <button
            type="button"
            onClick={() => signIn().catch(() => {})}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#141413] text-white text-xs font-semibold cursor-pointer"
          >
            <LogIn className="w-4 h-4" /> Sign in with Google
          </button>
        )}
      </div>

      {printingOrder && (
        <div className="p-6 sm:p-8 rounded-3xl bg-white border border-[#D4CEC4] text-black space-y-6 shadow-xl">
          <div className="flex flex-wrap justify-between gap-4 border-b border-black/15 pb-4">
            <div>
              <div className="font-display text-2xl font-bold">{brand.brandName}</div>
              <div className="text-xs font-medium">{brand.legalEntity}</div>
              <div className="text-xs font-mono-spec mt-1">GSTIN: {brand.gstin}</div>
            </div>
            <div className="text-right text-xs font-mono-spec space-y-0.5">
              <div className="font-bold text-sm">TAX INVOICE (18% GST)</div>
              <div>Invoice: {printingOrder.zohoInvoiceNumber || printingOrder.orderRef}</div>
              <div>Order: {printingOrder.orderRef}</div>
              <div>Date: {new Date(printingOrder.createdAt).toLocaleDateString('en-IN')}</div>
            </div>
          </div>

          <div className="text-xs grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-3 rounded-xl bg-gray-50 border border-gray-200 space-y-0.5">
              <div className="text-gray-500 uppercase text-[10px] font-bold">Billed To</div>
              <div className="font-bold">{printingOrder.clientName}</div>
              {printingOrder.companyName && <div>{printingOrder.companyName}</div>}
              {printingOrder.gstin && <div className="font-mono-spec">GSTIN: {printingOrder.gstin}</div>}
            </div>
            <div className="p-3 rounded-xl bg-gray-50 border border-gray-200 space-y-0.5">
              <div className="text-gray-500 uppercase text-[10px] font-bold">Ship To</div>
              <div className="font-semibold">{printingOrder.deliveryCity}</div>
              <div>{printingOrder.shippingAddress}</div>
            </div>
          </div>

          {parsedInvoiceItems.length > 0 && (
            <div className="overflow-x-auto border border-gray-200 rounded-xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-gray-100 border-b border-gray-200 text-gray-600">
                    <th className="py-2.5 px-3">Item</th>
                    <th className="py-2.5 px-3 font-mono-spec">HSN</th>
                    <th className="py-2.5 px-3 text-right">Qty</th>
                    <th className="py-2.5 px-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {parsedInvoiceItems.map((it, idx) => (
                    <tr key={`${it.sku || idx}`}>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold">{it.name}</div>
                        <div className="text-[11px] text-gray-500">{it.variantLabel}</div>
                      </td>
                      <td className="py-2.5 px-3 font-mono-spec">{it.hsn || '940330'}</td>
                      <td className="py-2.5 px-3 text-right">{it.quantity || 1}</td>
                      <td className="py-2.5 px-3 text-right font-semibold">
                        {formatInr((it.unitPriceInr || 0) * (it.quantity || 1))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="text-right text-sm font-bold border-t border-black/15 pt-3">
            Grand Total (Incl. 18% GST): {formatInr(printingOrder.totalInclGstInr || 0)}
          </div>

          <div className="no-print flex gap-2">
            <button type="button" onClick={() => window.print()} className="px-4 py-2 rounded-full bg-black text-white text-xs font-semibold cursor-pointer">
              <Printer className="w-3.5 h-3.5 inline mr-1" /> Print / Save PDF
            </button>
            <button type="button" onClick={() => setPrintingOrder(null)} className="px-4 py-2 rounded-full border border-black/25 text-xs cursor-pointer">
              Close
            </button>
          </div>
        </div>
      )}

      {user ? (
        <div className="space-y-8">
          <section className="space-y-4">
            <h2 className="font-display text-xl font-bold text-[#141413]">Your Orders ({orders.length})</h2>
            {orders.length === 0 ? (
              <div className="p-6 rounded-2xl surface-card flex flex-wrap items-center justify-between gap-4 text-xs text-[#57534E]">
                <span>No orders placed yet.</span>
                <Link to="/configure" className="px-4 py-2 rounded-full bg-[#141413] text-white font-semibold">
                  Customize Your Desk →
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {orders.map((ord) => (
                  <div key={ord.id} className="p-5 rounded-2xl surface-card flex flex-wrap items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="text-xs font-mono-spec text-[#8A5A36]">
                        {ord.orderRef} · {ord.deliveryCity} · {new Date(ord.createdAt).toLocaleDateString('en-IN')}
                      </div>
                      <div className="font-display text-xl font-bold text-[#141413]">
                        {formatInr(ord.totalInclGstInr)} <span className="text-xs font-normal text-[#78716C]">(Incl. GST)</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPrintingOrder(ord)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#141413] text-white text-xs font-semibold cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" /> GST Invoice
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {builds.length > 0 && (
            <section className="space-y-4">
              <h2 className="font-display text-xl font-bold text-[#141413]">Saved Configurations ({builds.length})</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {builds.map((b) => (
                  <div key={b.id} className="p-5 rounded-2xl surface-card flex items-start justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="text-xs font-mono-spec text-[#8A5A36]">{formatInr(b.subtotalInr)} Excl. GST</div>
                      <div className="font-display text-base font-bold text-[#141413]">{b.title}</div>
                      <div className="text-xs text-[#57534E]">{b.summary}</div>
                      <button
                        type="button"
                        onClick={() => {
                          try {
                            loadSavedSetup(JSON.parse(b.configJson));
                          } catch {}
                          navigate('/configure');
                        }}
                        className="mt-1 inline-block text-xs font-semibold text-[#141413] underline cursor-pointer"
                      >
                        Load into Customizer →
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteDoc(doc(db, 'workspace_builds', b.id))}
                      aria-label="Delete saved build"
                      className="p-2 text-[#A8A29E] hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      ) : (
        <div className="p-8 rounded-3xl surface-card text-center space-y-2">
          <div className="text-sm font-semibold text-[#141413]">Sign in to view your orders and GST invoices</div>
          <p className="text-xs text-[#78716C]">Use Google Sign-In above to access your order history.</p>
        </div>
      )}
    </div>
  );
};
