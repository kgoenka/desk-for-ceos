import React, { useState } from 'react';
import { addDoc, collection } from 'firebase/firestore';
import { BellRing, CheckCircle2, Loader2, X } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useSite } from '../context/SiteContext';

export const BatchStatusModal: React.FC<{
  productName: string;
  batchLabelOverride?: string;
}> = ({ productName, batchLabelOverride }) => {
  const { cms, brand, user, signIn } = useSite();
  const [open, setOpen] = useState(false);
  const [clientName, setClientName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Mumbai');
  const [intent, setIntent] = useState<'reserve_batch' | 'notify_flitch'>('reserve_batch');
  const [busy, setBusy] = useState(false);
  const [confirmedCode, setConfirmedCode] = useState<string | null>(null);

  const activeLabel =
    batchLabelOverride ||
    cms.batchStatus.ActiveBatchLabel ||
    'Jaipur Batch #04 · Ready to Dispatch in 10 Days';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      let activeUser = user;
      if (!activeUser) {
        const res = await signIn();
        activeUser = res.user;
      }
      const refCode = `DFC-BATCH-${Math.floor(1000 + Math.random() * 9000)}`;
      const payload = {
        ownerId: activeUser.uid,
        ownerEmail: activeUser.email || '',
        referenceCode: refCode,
        scope: `${intent}:${productName}`.slice(0, 75),
        cabinWidthCm: 160,
        cabinDepthCm: 75,
        monitorCount: 2,
        powerSpec: activeLabel,
        fleetQuantity: 1,
        deliveryCity: city,
        timeline: intent === 'reserve_batch' ? 'active-batch' : 'next-batch-alert',
        clientName: clientName.trim() || activeUser.displayName || 'Executive Client',
        companyName: '',
        gstin: '',
        phone: phone.trim(),
        notes: `Batch slot request for ${productName}`,
        ergonomicAudit: '',
        status: 'batch_reservation',
        createdAt: new Date().toISOString(),
      };

      try {
        await addDoc(collection(db, 'bespoke_briefs'), payload);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'bespoke_briefs');
      }

      const token = await activeUser.getIdToken();
      await fetch('/api/enquiry', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      }).catch(() => {});

      setConfirmedCode(refCode);
    } catch {
      // Handled
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setConfirmedCode(null);
          setOpen(true);
        }}
        className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#FAF8F3] border border-[#9E7B42]/50 hover:border-[#9E7B42] text-[11px] font-mono-spec text-[var(--ink-primary)] transition cursor-pointer"
      >
        <span className="w-2 h-2 rounded-full bg-[#137333]" />
        <span>{activeLabel}</span>
        <span className="text-[#9E7B42] underline ml-1">Reserve / Notify</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md bg-[var(--bg-elevated)] border hairline-border p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b hairline-border pb-3">
              <div>
                <div className="text-[10px] font-mono-spec uppercase tracking-widest text-[#9E7B42]">
                  {activeLabel}
                </div>
                <h3 className="font-display text-2xl">
                  {cms.batchStatus.ModalTitle ||
                    'Reserve Karkhana Production Slot or Request Restock Alert'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1.5 border hairline-border cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {confirmedCode ? (
              <div className="py-6 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-[#137333] mx-auto" />
                <div className="font-display text-2xl">Karkhana Batch Docket Logged</div>
                <div className="font-mono-spec text-xs px-3 py-1.5 bg-[var(--bg-canvas)] border hairline-border inline-block">
                  Reference: <strong>{confirmedCode}</strong>
                </div>
                <p className="text-xs text-[var(--ink-secondary)]">
                  Our Sitapura production desk has reserved your priority callback for{' '}
                  <strong>{productName}</strong>.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
                <p className="text-[var(--ink-secondary)] leading-relaxed">
                  {cms.batchStatus.ModalSubtitle}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setIntent('reserve_batch')}
                    className={`p-2.5 border text-left font-mono-spec cursor-pointer ${
                      intent === 'reserve_batch'
                        ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                        : 'bg-[var(--bg-canvas)] hairline-border'
                    }`}
                  >
                    Lock Active Batch #04
                  </button>
                  <button
                    type="button"
                    onClick={() => setIntent('notify_flitch')}
                    className={`p-2.5 border text-left font-mono-spec cursor-pointer ${
                      intent === 'notify_flitch'
                        ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                        : 'bg-[var(--bg-canvas)] hairline-border'
                    }`}
                  >
                    Notify Next Timber Batch
                  </button>
                </div>

                <div>
                  <label className="block font-mono-spec uppercase text-[10px] mb-1">
                    Full Name *
                  </label>
                  <input
                    required
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    className="w-full px-3 py-2 bg-[var(--bg-canvas)] border hairline-border"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-mono-spec uppercase text-[10px] mb-1">
                      Phone / WhatsApp *
                    </label>
                    <input
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98XXXXXXXX"
                      className="w-full px-3 py-2 bg-[var(--bg-canvas)] border hairline-border"
                    />
                  </div>
                  <div>
                    <label className="block font-mono-spec uppercase text-[10px] mb-1">
                      Delivery Metro
                    </label>
                    <select
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full px-3 py-2 bg-[var(--bg-canvas)] border hairline-border"
                    >
                      {brand.deliveryMetros.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-2.5 bg-[#9E7B42] text-white font-mono-spec uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  {busy ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <BellRing className="w-3.5 h-3.5" />
                  )}
                  {user ? 'Confirm Batch Priority' : 'Sign In & Confirm Batch Priority'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
};
