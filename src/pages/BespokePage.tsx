import React, { useState } from 'react';
import { addDoc, collection } from 'firebase/firestore';
import { CheckCircle2, Cpu, Loader2, Send } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useSite } from '../context/SiteContext';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import { DESK_SURFACE_MATERIALS, type ChairId, type MaterialId } from '../data/catalog';
import { SeoHead } from '../components/SeoHead';

export const BespokePage: React.FC = () => {
  const { cms, brand, catalog, siteSettings, user, signIn } = useSite();
  const { bespokeDraft, updateBespokeDraft, resetBespokeDraft } = useWorkspaceStore();

  const [auditing, setAuditing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [pinFilter, setPinFilter] = useState<'all' | 'joinery' | 'power' | 'seating'>('all');

  const handleRunErgonomicAudit = async () => {
    setAuditing(true);
    try {
      const res = await fetch('/api/brief-review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bespokeDraft),
      });
      const data = await res.json();
      if (data.auditReport) {
        updateBespokeDraft({ ergonomicAuditReport: data.auditReport });
      }
    } catch {
      updateBespokeDraft({
        ergonomicAuditReport:
          'Recommended Desk Footprint: 180 × 82 cm Sthapatya or 12-Tile Chatush L-Wing with 2 × Vidyut 100W GaN pucks and +24 mm Simhasana armrest-to-chamfer clearance.',
      });
    } finally {
      setAuditing(false);
    }
  };

  const handleSubmitBrief = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      let activeUser = user;
      if (!activeUser) {
        const res = await signIn();
        activeUser = res.user;
      }
      const refCode = `DFC-BRIEF-${Math.floor(1000 + Math.random() * 9000)}`;
      const payload = {
        ownerId: activeUser.uid,
        ownerEmail: activeUser.email || '',
        referenceCode: refCode,
        scope: bespokeDraft.scope,
        cabinWidthCm: bespokeDraft.cabinWidthCm,
        cabinDepthCm: bespokeDraft.cabinDepthCm,
        monitorCount: bespokeDraft.monitorCount,
        powerSpec: `${bespokeDraft.powerModulesCount}× Vidyut 230V/100W GaN · Sit-Stand: ${
          bespokeDraft.needsSitStand ? 'Yes' : 'Fixed 75 cm'
        }`,
        fleetQuantity: bespokeDraft.fleetQuantity,
        deliveryCity: bespokeDraft.deliveryCity,
        timeline: bespokeDraft.timeline,
        clientName: bespokeDraft.clientName || activeUser.displayName || 'Executive Client',
        companyName: bespokeDraft.companyName,
        gstin: bespokeDraft.gstin.toUpperCase(),
        phone: bespokeDraft.phone,
        notes: bespokeDraft.notes,
        ergonomicAudit: bespokeDraft.ergonomicAuditReport,
        status: 'new_brief',
        createdAt: new Date().toISOString(),
      };

      try {
        await addDoc(collection(db, 'bespoke_briefs'), payload);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'bespoke_briefs');
      }

      const idToken = await activeUser.getIdToken();
      await fetch('/api/enquiry', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify(payload),
      }).catch(() => {});

      setSubmittedRef(refCode);
      resetBespokeDraft();
    } catch {
      // Handled
    } finally {
      setSubmitting(false);
    }
  };

  const categorizedMacros = cms.macroDetails.filter((_, idx) => {
    if (pinFilter === 'all') return true;
    if (pinFilter === 'joinery') return [0, 1, 2, 7].includes(idx);
    if (pinFilter === 'power') return [3, 4, 5, 6, 8].includes(idx);
    return [9, 10].includes(idx);
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-16">
      <SeoHead />

      {/* Header */}
      <div className="max-w-3xl space-y-3 border-b hairline-border pb-8">
        <div className="text-[11px] font-mono-spec uppercase tracking-widest text-[#9E7B42]">
          {cms.bespoke.Eyebrow}
        </div>
        <h1 className="font-display text-4xl sm:text-6xl">{cms.bespoke.Title}</h1>
        <p className="text-sm sm:text-base text-[var(--ink-secondary)] leading-relaxed">
          {cms.bespoke.Subtitle}
        </p>
      </div>

      {/* 4-Step Process */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="p-6 bg-[var(--bg-elevated)] border hairline-border space-y-2">
            <div className="font-mono-spec text-xs text-[#9E7B42]">
              {cms.bespoke[`Step${n}Title`]}
            </div>
            <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
              {cms.bespoke[`Step${n}Body`]}
            </p>
          </div>
        ))}
      </div>

      {/* 30-Day Persisted 4-Step Desk Commission Wizard */}
      <section className="p-6 sm:p-10 bg-[var(--bg-elevated)] border hairline-border">
        {submittedRef ? (
          <div className="py-10 text-center space-y-4">
            <CheckCircle2 className="w-12 h-12 text-[#137333] mx-auto" />
            <div className="text-xs font-medium text-[#9E7B42]">Custom Request Received</div>
            <h2 className="font-display text-4xl">We&apos;ve Got Your Request</h2>
            <div className="inline-block px-4 py-2 bg-[var(--bg-canvas)] border hairline-border text-sm">
              Reference: <strong>{submittedRef}</strong>
            </div>
            <p className="text-sm text-[var(--ink-secondary)] max-w-lg mx-auto">
              Our Jaipur design team will send you a custom 3D layout, wood samples, and a clear GST
              quote within 48 hours.
            </p>
            <button
              type="button"
              onClick={() => setSubmittedRef(null)}
              className="px-5 py-2.5 bg-[#181614] text-[#FAF8F3] text-xs font-medium cursor-pointer"
            >
              Submit Another Request
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmitBrief} className="space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b hairline-border pb-4">
              <div>
                <div className="text-xs font-medium text-[#9E7B42]">
                  Step {bespokeDraft.step} of 4 · Saved automatically in your browser
                </div>
                <h2 className="font-display text-3xl">Tell Us About Your Office</h2>
              </div>
              <div className="flex gap-1.5">
                {(
                  [
                    [1, '1. Basics'],
                    [2, '2. Room'],
                    [3, '3. Contact'],
                    [4, '4. Send'],
                  ] as const
                ).map(([s, label]) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => updateBespokeDraft({ step: s })}
                    className={`px-3 py-1.5 text-xs border cursor-pointer ${
                      bespokeDraft.step === s
                        ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                        : 'bg-[var(--bg-canvas)] hairline-border'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {bespokeDraft.step === 1 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-[#9E7B42]">
                    What are you looking for?
                  </label>
                  <div className="grid grid-cols-1 gap-2">
                    {(
                      [
                        ['custom-desk', 'One Custom-Size Executive Desk'],
                        ['executive-suite', 'Complete CEO Cabin (Desk + Accessories + Chair)'],
                        ['leadership-fleet', 'Team / Office Order (3–50 Desks)'],
                        ['accessory-loadout', 'Custom Branded Desk Mats & Accessories'],
                      ] as const
                    ).map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => updateBespokeDraft({ scope: val })}
                        className={`p-3 text-left text-sm border cursor-pointer ${
                          bespokeDraft.scope === val
                            ? 'border-[#9E7B42] bg-[#FAF8F3] font-semibold'
                            : 'hairline-border bg-[var(--bg-canvas)]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium mb-1.5">Preferred Desk Shape</label>
                    <select
                      value={bespokeDraft.preferredShape}
                      onChange={(e) =>
                        updateBespokeDraft({
                          preferredShape: e.target.value as typeof bespokeDraft.preferredShape,
                        })
                      }
                      className="w-full px-3 py-2.5 text-sm bg-[var(--bg-canvas)] border hairline-border"
                    >
                      <option value="linear-monolith">Straight Desk</option>
                      <option value="l-command-wing">L-Shaped Corner Desk</option>
                      <option value="u-cockpit">U-Shaped Executive Desk</option>
                      <option value="partner-double">Wide 2-Person Partner Desk</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium mb-1.5">Preferred Wood or Finish</label>
                    <select
                      value={bespokeDraft.preferredMaterial}
                      onChange={(e) =>
                        updateBespokeDraft({ preferredMaterial: e.target.value as MaterialId })
                      }
                      className="w-full px-3 py-2.5 text-sm bg-[var(--bg-canvas)] border hairline-border"
                    >
                      {DESK_SURFACE_MATERIALS.map((mid) => (
                        <option key={mid} value={mid}>
                          {catalog.materials[mid]?.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium mb-1.5">How many desks?</label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={bespokeDraft.fleetQuantity}
                      onChange={(e) =>
                        updateBespokeDraft({ fleetQuantity: Math.max(1, Number(e.target.value)) })
                      }
                      className="w-full px-3 py-2 text-sm bg-[var(--bg-canvas)] border hairline-border"
                    />
                  </div>
                </div>
              </div>
            )}

            {bespokeDraft.step === 2 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span>Approximate Room Width</span>
                      <strong>
                        {(bespokeDraft.cabinWidthCm / 30.48).toFixed(1)} ft ({bespokeDraft.cabinWidthCm}{' '}
                        cm)
                      </strong>
                    </div>
                    <input
                      type="range"
                      min={220}
                      max={900}
                      step={10}
                      value={bespokeDraft.cabinWidthCm}
                      onChange={(e) =>
                        updateBespokeDraft({ cabinWidthCm: Number(e.target.value) })
                      }
                      className="w-full accent-[#9E7B42]"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span>Approximate Room Length</span>
                      <strong>
                        {(bespokeDraft.cabinDepthCm / 30.48).toFixed(1)} ft ({bespokeDraft.cabinDepthCm}{' '}
                        cm)
                      </strong>
                    </div>
                    <input
                      type="range"
                      min={220}
                      max={900}
                      step={10}
                      value={bespokeDraft.cabinDepthCm}
                      onChange={(e) =>
                        updateBespokeDraft({ cabinDepthCm: Number(e.target.value) })
                      }
                      className="w-full accent-[#9E7B42]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium mb-1">Number of Screens</label>
                      <select
                        value={bespokeDraft.monitorCount}
                        onChange={(e) =>
                          updateBespokeDraft({
                            monitorCount: Number(e.target.value) as 1 | 2 | 3 | 4,
                          })
                        }
                        className="w-full px-3 py-2 text-sm bg-[var(--bg-canvas)] border hairline-border"
                      >
                        <option value={1}>1 Screen / Laptop</option>
                        <option value={2}>2 Screens</option>
                        <option value={3}>3 Screens</option>
                        <option value={4}>4+ Screens</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">Screen Size (inches)</label>
                      <input
                        type="number"
                        min={14}
                        max={57}
                        value={bespokeDraft.monitorSizeInches}
                        onChange={(e) =>
                          updateBespokeDraft({ monitorSizeInches: Number(e.target.value) })
                        }
                        className="w-full px-3 py-2 text-sm bg-[var(--bg-canvas)] border hairline-border"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium mb-1">Built-In Power Hubs</label>
                    <select
                      value={bespokeDraft.powerModulesCount}
                      onChange={(e) =>
                        updateBespokeDraft({ powerModulesCount: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 text-sm bg-[var(--bg-canvas)] border hairline-border"
                    >
                      <option value={1}>1 Power Hub (3-pin + 2 fast USB-C)</option>
                      <option value={2}>2 Power Hubs (Left &amp; Right)</option>
                      <option value={3}>3 Power Hubs (Extra visitor power)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium mb-1">Add a Matching Chair?</label>
                    <select
                      value={bespokeDraft.chairPairing}
                      onChange={(e) =>
                        updateBespokeDraft({ chairPairing: e.target.value as ChairId | 'none' })
                      }
                      className="w-full px-3 py-2 text-sm bg-[var(--bg-canvas)] border hairline-border"
                    >
                      <option value="apex">Apex High-Back Leather Chair</option>
                      <option value="meru">Meru Breathable Spine-Support Chair</option>
                      <option value="vayu">Vayu Natural Woven Cane Chair</option>
                      <option value="sabha">Sabha Visitor Chairs</option>
                      <option value="none">Desk Only</option>
                    </select>
                  </div>

                  <label className="flex items-center gap-2.5 text-xs pt-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={bespokeDraft.needsSitStand}
                      onChange={(e) => updateBespokeDraft({ needsSitStand: e.target.checked })}
                      className="accent-[#9E7B42]"
                    />
                    <span>I want electric sit-stand height adjustment</span>
                  </label>
                </div>
              </div>
            )}

            {bespokeDraft.step === 3 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">Your Name *</label>
                  <input
                    required
                    value={bespokeDraft.clientName}
                    onChange={(e) => updateBespokeDraft({ clientName: e.target.value })}
                    placeholder="Vikramaditya Mehta"
                    className="w-full px-3 py-2 text-sm bg-[var(--bg-canvas)] border hairline-border"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Phone / WhatsApp *</label>
                  <input
                    required
                    value={bespokeDraft.phone}
                    onChange={(e) => updateBespokeDraft({ phone: e.target.value })}
                    placeholder="+91 98XXXXXXXX"
                    className="w-full px-3 py-2 text-sm bg-[var(--bg-canvas)] border hairline-border"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Company Name (Optional)</label>
                  <input
                    value={bespokeDraft.companyName}
                    onChange={(e) => updateBespokeDraft({ companyName: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-[var(--bg-canvas)] border hairline-border"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Company GSTIN (Optional)</label>
                  <input
                    value={bespokeDraft.gstin}
                    maxLength={15}
                    onChange={(e) => updateBespokeDraft({ gstin: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 text-sm uppercase bg-[var(--bg-canvas)] border hairline-border"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Delivery City</label>
                  <select
                    value={bespokeDraft.deliveryCity}
                    onChange={(e) => updateBespokeDraft({ deliveryCity: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-[var(--bg-canvas)] border hairline-border"
                  >
                    {brand.deliveryMetros.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">When do you need it?</label>
                  <select
                    value={bespokeDraft.timeline}
                    onChange={(e) =>
                      updateBespokeDraft({
                        timeline: e.target.value as typeof bespokeDraft.timeline,
                      })
                    }
                    className="w-full px-3 py-2 text-sm bg-[var(--bg-canvas)] border hairline-border"
                  >
                    <option value="standard-4w">Standard (3–4 Weeks)</option>
                    <option value="priority-2w">Urgent / Priority (2 Weeks)</option>
                    <option value="architect-schedule">Match my office renovation date</option>
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium mb-1">
                    Any special notes? (Optional)
                  </label>
                  <textarea
                    rows={3}
                    value={bespokeDraft.notes}
                    onChange={(e) => updateBespokeDraft({ notes: e.target.value })}
                    placeholder="E.g., initials embossed on leather mat, corner window placement, lift access..."
                    className="w-full px-3 py-2 text-sm bg-[var(--bg-canvas)] border hairline-border"
                  />
                </div>
              </div>
            )}

            {bespokeDraft.step === 4 && (
              <div className="space-y-5">
                <div className="p-5 bg-[var(--bg-canvas)] border hairline-border grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                  <div>
                    <div className="text-[var(--ink-tertiary)]">Desks</div>
                    <div className="font-semibold mt-0.5">{bespokeDraft.fleetQuantity}</div>
                  </div>
                  <div>
                    <div className="text-[var(--ink-tertiary)]">Room Size</div>
                    <div className="font-semibold mt-0.5">
                      {(bespokeDraft.cabinWidthCm / 30.48).toFixed(1)} ×{' '}
                      {(bespokeDraft.cabinDepthCm / 30.48).toFixed(1)} ft
                    </div>
                  </div>
                  <div>
                    <div className="text-[var(--ink-tertiary)]">Screens</div>
                    <div className="font-semibold mt-0.5">
                      {bespokeDraft.monitorCount} × {bespokeDraft.monitorSizeInches}&quot;
                    </div>
                  </div>
                  <div>
                    <div className="text-[var(--ink-tertiary)]">City</div>
                    <div className="font-semibold mt-0.5">{bespokeDraft.deliveryCity}</div>
                  </div>
                </div>

                {siteSettings.featureFlags.enableAiErgonomicAudit && (
                  <div className="p-5 bg-[#181614] text-[#FAF8F3] border border-[#9E7B42]/60 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="text-xs font-medium text-[#C59B57] flex items-center gap-2">
                        <Cpu className="w-4 h-4" /> Free Instant Size &amp; Comfort Recommendation
                      </div>
                      <button
                        type="button"
                        disabled={auditing}
                        onClick={handleRunErgonomicAudit}
                        className="px-3.5 py-1.5 bg-[#9E7B42] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {auditing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        {bespokeDraft.ergonomicAuditReport
                          ? 'Refresh Recommendation'
                          : 'Get Instant Recommendation'}
                      </button>
                    </div>
                    {bespokeDraft.ergonomicAuditReport ? (
                      <pre className="whitespace-pre-wrap font-sans text-xs text-[#E5DEC9] leading-relaxed">
                        {bespokeDraft.ergonomicAuditReport}
                      </pre>
                    ) : (
                      <p className="text-xs text-[#A9A195]">
                        Click the button above for an instant recommendation on the best desk size
                        and screen distance for your room.
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Wizard Navigation Footer */}
            <div className="flex items-center justify-between pt-4 border-t hairline-border">
              <button
                type="button"
                disabled={bespokeDraft.step === 1}
                onClick={() =>
                  updateBespokeDraft({
                    step: Math.max(1, bespokeDraft.step - 1) as 1 | 2 | 3 | 4,
                  })
                }
                className="px-4 py-2 text-xs border hairline-border disabled:opacity-40 cursor-pointer"
              >
                ← Back
              </button>

              {bespokeDraft.step < 4 ? (
                <button
                  type="button"
                  onClick={() =>
                    updateBespokeDraft({
                      step: Math.min(4, bespokeDraft.step + 1) as 1 | 2 | 3 | 4,
                    })
                  }
                  className="px-5 py-2.5 bg-[#181614] text-[#FAF8F3] text-xs font-medium cursor-pointer"
                >
                  Next Step →
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-3 bg-[#9E7B42] text-white text-xs font-medium inline-flex items-center gap-2 cursor-pointer"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  {user ? 'Send Custom Request' : 'Sign In & Send Request'}
                </button>
              )}
            </div>
          </form>
        )}
      </section>

      {/* Craft Highlights */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-display text-3xl">Thoughtful Details Built Into Every Desk</h2>
          <div className="flex flex-wrap gap-1.5 text-xs">
            {(
              [
                ['all', 'All Details'],
                ['joinery', 'Wood & Brass'],
                ['power', 'Power & Cables'],
                ['seating', 'Chairs & Wheels'],
              ] as const
            ).map(([fid, label]) => (
              <button
                key={fid}
                type="button"
                onClick={() => setPinFilter(fid)}
                className={`px-3 py-1.5 border cursor-pointer ${
                  pinFilter === fid
                    ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                    : 'bg-[var(--bg-elevated)] hairline-border'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {categorizedMacros.map((d, i) => (
            <div
              key={i}
              className="p-5 bg-[var(--bg-elevated)] border hairline-border space-y-2"
            >
              <div className="text-[11px] font-mono-spec text-[#9E7B42]">
                {d.Code} · {d.Material}
              </div>
              <h3 className="font-display text-2xl">{d.Title}</h3>
              <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">{d.Description}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
