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
            <div className="text-[11px] font-mono-spec uppercase tracking-widest text-[#9E7B42]">
              Sitapura Engineering Docket Opened
            </div>
            <h2 className="font-display text-4xl">Bespoke Commission Brief Registered</h2>
            <div className="inline-block px-4 py-2 bg-[var(--bg-canvas)] border hairline-border font-mono-spec text-sm">
              Reference: <strong>{submittedRef}</strong>
            </div>
            <p className="text-sm text-[var(--ink-secondary)] max-w-lg mx-auto">
              Our Jaipur Karkhana architects will prepare your millimeter-dimensioned 3D CAD proof
              and HSN 940330 / 940130 GST schedule within 48 business hours.
            </p>
            <button
              type="button"
              onClick={() => setSubmittedRef(null)}
              className="px-5 py-2.5 bg-[#181614] text-[#FAF8F3] text-xs font-mono-spec uppercase cursor-pointer"
            >
              Start Another Cabin Brief
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmitBrief} className="space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b hairline-border pb-4">
              <div>
                <div className="text-[11px] font-mono-spec uppercase tracking-widest text-[#9E7B42]">
                  30-Day Auto-Persisted Brief · Exclusively Desks, Instruments &amp; Seating
                </div>
                <h2 className="font-display text-3xl">4-Step Cabin &amp; Fleet Commission Wizard</h2>
              </div>
              <div className="flex gap-1.5">
                {([1, 2, 3, 4] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => updateBespokeDraft({ step: s })}
                    className={`px-3 py-1.5 text-xs font-mono-spec border cursor-pointer ${
                      bespokeDraft.step === s
                        ? 'bg-[#181614] text-[#FAF8F3] border-[#181614]'
                        : 'bg-[var(--bg-canvas)] hairline-border'
                    }`}
                  >
                    0{s}
                  </button>
                ))}
              </div>
            </div>

            {bespokeDraft.step === 1 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="block text-xs font-mono-spec uppercase">
                    01 · Commission Mandate Scope
                  </label>
                  <div className="grid grid-cols-1 gap-2">
                    {(
                      [
                        ['custom-desk', 'Single Bespoke Proportioned CEO Desk'],
                        ['executive-suite', 'Complete CEO Cabin (Desk + Instruments + Chair)'],
                        ['leadership-fleet', 'Leadership / Partner Fleet (3–50 Workstations)'],
                        ['accessory-loadout', 'Custom Embossed Blotter & Instrument Suite'],
                      ] as const
                    ).map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => updateBespokeDraft({ scope: val })}
                        className={`p-3 text-left text-xs border cursor-pointer ${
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
                    <label className="block text-xs font-mono-spec uppercase mb-1.5">
                      Desk Geometry Archetype
                    </label>
                    <select
                      value={bespokeDraft.preferredShape}
                      onChange={(e) =>
                        updateBespokeDraft({
                          preferredShape: e.target.value as typeof bespokeDraft.preferredShape,
                        })
                      }
                      className="w-full px-3 py-2.5 text-sm bg-[var(--bg-canvas)] border hairline-border"
                    >
                      <option value="linear-monolith">Linear Monolith Slab</option>
                      <option value="l-command-wing">Orthogonal L-Command Wing</option>
                      <option value="u-cockpit">Three-Zone U-Cockpit</option>
                      <option value="partner-double">Double-Sided Partner Desk</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-mono-spec uppercase mb-1.5">
                      Primary Hardwood / AFX Surface
                    </label>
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
                    <label className="block text-xs font-mono-spec uppercase mb-1.5">
                      Fleet Workstation Count
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={bespokeDraft.fleetQuantity}
                      onChange={(e) =>
                        updateBespokeDraft({ fleetQuantity: Math.max(1, Number(e.target.value)) })
                      }
                      className="w-full px-3 py-2 text-sm font-mono-spec bg-[var(--bg-canvas)] border hairline-border"
                    />
                  </div>
                </div>
              </div>
            )}

            {bespokeDraft.step === 2 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-xs font-mono-spec mb-1">
                      <span>Cabin Room Width</span>
                      <strong>{bespokeDraft.cabinWidthCm} cm</strong>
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
                    <div className="flex justify-between text-xs font-mono-spec mb-1">
                      <span>Cabin Room Depth</span>
                      <strong>{bespokeDraft.cabinDepthCm} cm</strong>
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
                      <label className="block text-xs font-mono-spec uppercase mb-1">
                        Displays Count
                      </label>
                      <select
                        value={bespokeDraft.monitorCount}
                        onChange={(e) =>
                          updateBespokeDraft({
                            monitorCount: Number(e.target.value) as 1 | 2 | 3 | 4,
                          })
                        }
                        className="w-full px-3 py-2 text-sm bg-[var(--bg-canvas)] border hairline-border"
                      >
                        <option value={1}>1 Display / Laptop</option>
                        <option value={2}>Dual Displays</option>
                        <option value={3}>Triple Array</option>
                        <option value={4}>Quad Quant Array</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-mono-spec uppercase mb-1">
                        Primary Screen Diagonal
                      </label>
                      <input
                        type="number"
                        min={14}
                        max={57}
                        value={bespokeDraft.monitorSizeInches}
                        onChange={(e) =>
                          updateBespokeDraft({ monitorSizeInches: Number(e.target.value) })
                        }
                        className="w-full px-3 py-2 text-sm font-mono-spec bg-[var(--bg-canvas)] border hairline-border"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-mono-spec uppercase mb-1">
                      Vidyut 230V + Dual 100W GaN Rotary Pucks
                    </label>
                    <select
                      value={bespokeDraft.powerModulesCount}
                      onChange={(e) =>
                        updateBespokeDraft({ powerModulesCount: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 text-sm bg-[var(--bg-canvas)] border hairline-border"
                    >
                      <option value={1}>1 Rotary Puck (2× 100W USB-C + 1× 230V)</option>
                      <option value={2}>2 Rotary Pucks (Left &amp; Right Wing)</option>
                      <option value={3}>3 Rotary Pucks + Briefing Turret Feed</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-mono-spec uppercase mb-1">
                      Simhasana Chair Pairing
                    </label>
                    <select
                      value={bespokeDraft.chairPairing}
                      onChange={(e) =>
                        updateBespokeDraft({ chairPairing: e.target.value as ChairId | 'none' })
                      }
                      className="w-full px-3 py-2 text-sm bg-[var(--bg-canvas)] border hairline-border"
                    >
                      <option value="apex">Simhasana Apex High-Back Command</option>
                      <option value="vayu">Simhasana Vayu Woven-Cane Task</option>
                      <option value="sabha">Simhasana Sabha Visitor Pair</option>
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
                    <span>Include Dual-Stage 2 × 800N Motorized Sit-Stand Actuation (65–125 cm)</span>
                  </label>
                </div>
              </div>
            )}

            {bespokeDraft.step === 3 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono-spec uppercase mb-1">
                    Full Name *
                  </label>
                  <input
                    required
                    value={bespokeDraft.clientName}
                    onChange={(e) => updateBespokeDraft({ clientName: e.target.value })}
                    placeholder="Vikramaditya Mehta"
                    className="w-full px-3 py-2 text-sm bg-[var(--bg-canvas)] border hairline-border"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono-spec uppercase mb-1">
                    Phone / WhatsApp *
                  </label>
                  <input
                    required
                    value={bespokeDraft.phone}
                    onChange={(e) => updateBespokeDraft({ phone: e.target.value })}
                    placeholder="+91 98XXXXXXXX"
                    className="w-full px-3 py-2 text-sm bg-[var(--bg-canvas)] border hairline-border"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono-spec uppercase mb-1">
                    Organization / Chambers
                  </label>
                  <input
                    value={bespokeDraft.companyName}
                    onChange={(e) => updateBespokeDraft({ companyName: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-[var(--bg-canvas)] border hairline-border"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono-spec uppercase mb-1">
                    Company GSTIN (Optional for 18% ITC)
                  </label>
                  <input
                    value={bespokeDraft.gstin}
                    maxLength={15}
                    onChange={(e) => updateBespokeDraft({ gstin: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 text-sm font-mono-spec uppercase bg-[var(--bg-canvas)] border hairline-border"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono-spec uppercase mb-1">
                    Installation Metro
                  </label>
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
                  <label className="block text-xs font-mono-spec uppercase mb-1">
                    Target Cabin Readiness
                  </label>
                  <select
                    value={bespokeDraft.timeline}
                    onChange={(e) =>
                      updateBespokeDraft({
                        timeline: e.target.value as typeof bespokeDraft.timeline,
                      })
                    }
                    className="w-full px-3 py-2 text-sm bg-[var(--bg-canvas)] border hairline-border"
                  >
                    <option value="standard-4w">Standard Karkhana Schedule (3–4 Weeks)</option>
                    <option value="priority-2w">Priority Slot (2 Weeks)</option>
                    <option value="architect-schedule">Aligned With Interior Handover</option>
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-mono-spec uppercase mb-1">
                    Architectural &amp; Crest Embossing Notes
                  </label>
                  <textarea
                    rows={3}
                    value={bespokeDraft.notes}
                    onChange={(e) => updateBespokeDraft({ notes: e.target.value })}
                    placeholder="Window glare direction, floor stone type, monogram embossing on Kanpur leather blotter..."
                    className="w-full px-3 py-2 text-sm bg-[var(--bg-canvas)] border hairline-border"
                  />
                </div>
              </div>
            )}

            {bespokeDraft.step === 4 && (
              <div className="space-y-5">
                <div className="p-5 bg-[var(--bg-canvas)] border hairline-border grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-mono-spec">
                  <div>
                    <div className="text-[var(--ink-tertiary)]">SCOPE</div>
                    <div className="font-semibold mt-0.5">
                      {bespokeDraft.scope} × {bespokeDraft.fleetQuantity}
                    </div>
                  </div>
                  <div>
                    <div className="text-[var(--ink-tertiary)]">CABIN</div>
                    <div className="font-semibold mt-0.5">
                      {bespokeDraft.cabinWidthCm} × {bespokeDraft.cabinDepthCm} cm
                    </div>
                  </div>
                  <div>
                    <div className="text-[var(--ink-tertiary)]">DISPLAYS</div>
                    <div className="font-semibold mt-0.5">
                      {bespokeDraft.monitorCount} × {bespokeDraft.monitorSizeInches}&quot;
                    </div>
                  </div>
                  <div>
                    <div className="text-[var(--ink-tertiary)]">DELIVERY</div>
                    <div className="font-semibold mt-0.5">{bespokeDraft.deliveryCity}</div>
                  </div>
                </div>

                {siteSettings.featureFlags.enableAiErgonomicAudit && (
                  <div className="p-5 bg-[#181614] text-[#FAF8F3] border border-[#9E7B42]/60 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="text-xs font-mono-spec uppercase tracking-wider text-[#C59B57] flex items-center gap-2">
                        <Cpu className="w-4 h-4" /> Karkhana Spatial &amp; Ergonomic Engineering Audit
                      </div>
                      <button
                        type="button"
                        disabled={auditing}
                        onClick={handleRunErgonomicAudit}
                        className="px-3.5 py-1.5 bg-[#9E7B42] text-white text-xs font-mono-spec uppercase inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {auditing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        {bespokeDraft.ergonomicAuditReport ? 'Re-Run Spatial Audit' : 'Run Ergonomic Audit'}
                      </button>
                    </div>
                    {bespokeDraft.ergonomicAuditReport ? (
                      <pre className="whitespace-pre-wrap font-sans text-xs text-[#E5DEC9] leading-relaxed">
                        {bespokeDraft.ergonomicAuditReport}
                      </pre>
                    ) : (
                      <p className="text-xs text-[#A9A195]">
                        Click &ldquo;Run Ergonomic Audit&rdquo; to verify viewing distance vs{' '}
                        {bespokeDraft.monitorSizeInches}&quot; display size, cabin circulation
                        clearance, BIS 230V/GaN drop count, and chair armrest-under-bevel geometry.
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
                className="px-4 py-2 text-xs font-mono-spec border hairline-border disabled:opacity-40 cursor-pointer"
              >
                ← Previous
              </button>

              {bespokeDraft.step < 4 ? (
                <button
                  type="button"
                  onClick={() =>
                    updateBespokeDraft({
                      step: Math.min(4, bespokeDraft.step + 1) as 1 | 2 | 3 | 4,
                    })
                  }
                  className="px-5 py-2.5 bg-[#181614] text-[#FAF8F3] text-xs font-mono-spec uppercase cursor-pointer"
                >
                  Continue to Step 0{bespokeDraft.step + 1} →
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-3 bg-[#9E7B42] text-white text-xs font-mono-spec uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  {user ? 'Submit Commission Brief' : 'Sign In & Submit Commission Brief'}
                </button>
              )}
            </div>
          </form>
        )}
      </section>

      {/* Filterable Desk & Chair Engineering Pinboard */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-display text-3xl">Karkhana Desk &amp; Seating Detail Pinboard</h2>
          <div className="flex gap-1.5 text-xs font-mono-spec">
            {(
              [
                ['all', 'All Details'],
                ['joinery', 'Timber & Brass Joinery'],
                ['power', '230V / Qi2 / Cabling'],
                ['seating', 'Cane & Whisper Casters'],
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
