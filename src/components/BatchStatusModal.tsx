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
        className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#FAF8F3] border border-[#9E7B42]/50 hover:border-[#9E7B42] text-xs text-[var(--ink-primary)] transition cursor-pointer"
      >
        <span className="w-2 h-2 rounded-full bg-[#137333]" />
        <span>{activeLabel}</span>
        <span className="text-[#9E7B42] font-medium underline ml-1">Reserve Slot</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md bg-[var(--bg-elevated)] border hairline-border p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b hairline-border pb-3">
              <div>
                <div className="text-xs font-medium text-[#9E7B42]">{activeLabel}</div>
                <h3 className="font-display text-2xl mt-0.5">
                  {cms.batchStatus.ModalTitle || 'Reserve Your Build Slot or Request Callback'}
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
                <div className="font-display text-2xl">Request Received</div>
                <div className="text-xs px-3 py-1.5 bg-[var(--bg-canvas)] border hairline-border inline-block">
                  Reference: <strong>{confirmedCode}</strong>
                </div>
                <p className="text-xs text-[var(--ink-secondary)]">
                  Our Jaipur team will call you shortly regarding <strong>{productName}</strong>.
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
                    className={`p-2.5 border text-left font-medium cursor-pointer ${
                      intent === 'reserve_batch'
                        ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                        : 'bg-[var(--bg-canvas)] hairline-border'
                    }`}
                  >
                    Reserve Current Batch
                  </button>
                  <button
                    type="button"
                    onClick={() => setIntent('notify_flitch')}
                    className={`p-2.5 border text-left font-medium cursor-pointer ${
                      intent === 'notify_flitch'
                        ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                        : 'bg-[var(--bg-canvas)] hairline-border'
                    }`}
                  >
                    Ask for a Callback
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1">Your Name *</label>
                  <input
                    required
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    className="w-full px-3 py-2 bg-[var(--bg-canvas)] border hairline-border"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-medium mb-1">Phone / WhatsApp *</label>
                    <input
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98XXXXXXXX"
                      className="w-full px-3 py-2 bg-[var(--bg-canvas)] border hairline-border"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Your City</label>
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
                  className="w-full py-2.5 bg-[#9E7B42] text-white text-xs font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  {busy ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <BellRing className="w-3.5 h-3.5" />
                  )}
                  {user ? 'Confirm Reservation' : 'Sign In & Confirm'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
};
