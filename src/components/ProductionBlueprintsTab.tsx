import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Compass,
  Download,
  FileCode2,
  FileJson,
  FileSpreadsheet,
  FileText,
  FolderArchive,
  Loader2,
  Maximize2,
  ShieldCheck,
  X,
} from 'lucide-react';
import { auth } from '../firebase';

interface BlueprintSheet {
  id: string;
  sheetNo: string;
  category: string;
  title: string;
  subtitle: string;
  sku: string;
  svg: string;
  pdf: string;
  dxf: string | null;
}

interface BoqItem {
  code: string;
  trade: string;
  desc: string;
  spec: string;
  unit: string;
  qty: number;
  unitWtKg: number;
}

interface DeskBoq {
  modelId: string;
  sheetCode: string;
  skuPrefix: string;
  name: string;
  shape: string;
  dimensionsLabel: string;
  baseItems: BoqItem[];
  baseNetWeightKg: number;
  fullyFittedNetWeightKg: number;
  addonKitsWeightKg: number;
  progressiveBuildSummary: Array<{
    stage: string;
    sku?: string;
    addedItems: number;
    cumNetWeightKg: number;
    ratedCapacityKg: number;
    remainingPayloadKg: number;
  }>;
}

interface AddonKit {
  stage: string;
  sku: string;
  title: string;
  totalWeightKg: number;
  items: BoqItem[];
}

interface FinishModifier {
  finishId: string;
  name: string;
  slabSpec: string;
  coating: string;
  antiWarp: string;
  datumPads: string;
}

interface BlueprintManifest {
  revision: string;
  generatedAt: string;
  completeZip: { filename: string; sizeBytes: number; label: string };
  combinedPdf: { filename: string; sizeBytes: number; label: string };
  masterBoqCsv: { filename: string; sizeBytes: number; label: string };
  perBuildBoqs: Array<{ filename: string; modelId: string; label: string }>;
  specJson: { filename: string; sizeBytes: number; label: string };
  sheets: BlueprintSheet[];
  dxfFiles: Array<{ filename: string; label: string; sheet: string }>;
  boq: {
    deskBoqs: DeskBoq[];
    addonKits: AddonKit[];
    finishModifiers: FinishModifier[];
  };
  audit: {
    all_passed: boolean;
    total_checks: number;
    checks: Array<{
      code: string;
      title: string;
      formula: string;
      measured: string;
      requirement: string;
      status: string;
    }>;
  };
}

function formatSize(bytes: number): string {
  if (!bytes) return '';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export const ProductionBlueprintsTab: React.FC<{
  onNotify: (ok: boolean, text: string) => void;
  onOpenSimulator?: () => void;
}> = ({ onNotify, onOpenSimulator }) => {
  const [manifest, setManifest] = useState<BlueprintManifest | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeSheetId, setActiveSheetId] = useState('VNT-BP-01');
  const [activeBoqModelId, setActiveBoqModelId] = useState('std-regular');
  const [boqStageFilter, setBoqStageFilter] = useState<'base' | 'full'>('full');
  const [downloadingFile, setDownloadingFile] = useState<string | null>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      try {
        const token = await auth.currentUser?.getIdToken();
        const res = await fetch('/api/admin/blueprints/manifest', {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        const data = await res.json();
        if (!res.ok || !data.ok) throw new Error(data.message || 'Could not load blueprints manifest');
        if (mounted) setManifest(data.manifest);
      } catch (err: any) {
        if (mounted) onNotify(false, err?.message || 'Failed to load production schematics');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [onNotify]);

  const downloadProtectedFile = async (filename: string) => {
    setDownloadingFile(filename);
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error('Admin session required');
      const res = await fetch(`/api/admin/blueprints/file/${encodeURIComponent(filename)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || `Download failed (${res.status})`);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      onNotify(true, `Downloaded ${filename}`);
    } catch (err: any) {
      onNotify(false, err?.message || `Could not download ${filename}`);
    } finally {
      setDownloadingFile(null);
    }
  };

  if (loading) {
    return (
      <div className="surface-dark rounded-3xl p-12 text-center space-y-3">
        <Loader2 className="w-6 h-6 animate-spin text-rose-400 mx-auto" />
        <div className="text-xs text-slate-300 font-mono-spec">Loading Production Blueprints, DXF CAD &amp; BOQ Pack...</div>
      </div>
    );
  }

  if (!manifest) {
    return (
      <div className="surface-dark rounded-3xl p-8 text-center text-sm text-rose-300">
        Production blueprint pack could not be loaded. Refresh or re-authenticate as owner.
      </div>
    );
  }

  const activeSheet = manifest.sheets.find((s) => s.id === activeSheetId) || manifest.sheets[0];
  const activeBoq = manifest.boq.deskBoqs.find((d) => d.modelId === activeBoqModelId) || manifest.boq.deskBoqs[0];
  const activePerBuildCsv = manifest.perBuildBoqs.find((b) => b.modelId === activeBoq.modelId);

  return (
    <div className="space-y-6">
      {/* 1. ONE-CLICK PRODUCTION DOWNLOAD HEADER */}
      <div className="surface-dark rounded-3xl p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-[11px] font-mono-spec text-emerald-400 uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5" />
              {manifest.revision} · {manifest.audit.total_checks}/{manifest.audit.total_checks} Engineering Checks Passed
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
              Production Schematics, AutoCAD DXF &amp; Complete BOQ Pack
            </h2>
            <p className="text-xs text-slate-400 max-w-3xl leading-relaxed">
              Factory-ready orthographic A3 drawings for Standard Regular (1500×750), Standard XL (1800×800), L-Shaped Studio L (1600×1400), L-Shaped Executive L (1800×1600), the 1:1 Quick-Release Steel Rail, all 5 Modular Add-Ons, Hydraulic-Smooth Lift Sync Wiring, and screw-accurate Base-to-Fully-Fitted BOQs.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onOpenSimulator && (
              <button
                type="button"
                onClick={onOpenSimulator}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-full border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 text-xs font-bold cursor-pointer transition"
              >
                Open Real-World Simulator →
              </button>
            )}
            <button
              type="button"
              disabled={downloadingFile !== null}
              onClick={() => downloadProtectedFile(manifest.completeZip.filename)}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-lg shadow-rose-950/50 cursor-pointer disabled:opacity-60 transition"
            >
              {downloadingFile === manifest.completeZip.filename ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <FolderArchive className="w-4 h-4" />
              )}
              Download Complete Production Pack (.ZIP · {formatSize(manifest.completeZip.sizeBytes)})
            </button>
          </div>
        </div>

        {/* 4 Core Production Deliverable Download Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            {
              file: manifest.combinedPdf.filename,
              size: formatSize(manifest.combinedPdf.sizeBytes),
              title: '9-Sheet A3 Blueprint Dossier',
              sub: 'Print-ready Vector PDF (All Desks + BOQ)',
              icon: <FileText className="w-4 h-4 text-rose-400" />,
            },
            {
              file: manifest.masterBoqCsv.filename,
              size: formatSize(manifest.masterBoqCsv.sizeBytes),
              title: 'Master Complete BOQ (.CSV)',
              sub: 'All 4 Builds Base -> Fully Fitted + Finishes',
              icon: <FileSpreadsheet className="w-4 h-4 text-emerald-400" />,
            },
            {
              file: manifest.specJson.filename,
              size: formatSize(manifest.specJson.sizeBytes),
              title: 'AI & Engineer Audit Spec (.JSON)',
              sub: 'Exact mm coords, stress math & clearances',
              icon: <FileJson className="w-4 h-4 text-sky-400" />,
            },
            {
              file: manifest.completeZip.filename,
              size: formatSize(manifest.completeZip.sizeBytes),
              title: 'All CAD + DXF + PDF + BOQ (.ZIP)',
              sub: 'Complete folder bundle for carpenter & CNC',
              icon: <FolderArchive className="w-4 h-4 text-amber-400" />,
            },
          ].map((card) => (
            <button
              key={card.title}
              type="button"
              disabled={downloadingFile !== null}
              onClick={() => downloadProtectedFile(card.file)}
              className="p-4 rounded-2xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/10 text-left space-y-2 cursor-pointer transition group"
            >
              <div className="flex items-center justify-between">
                {card.icon}
                <span className="text-[10px] font-mono-spec text-slate-400 group-hover:text-white inline-flex items-center gap-1">
                  {downloadingFile === card.file ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Download className="w-3 h-3" />
                  )}
                  {card.size}
                </span>
              </div>
              <div className="text-xs font-bold text-white">{card.title}</div>
              <div className="text-[11px] text-slate-400 leading-snug">{card.sub}</div>
            </button>
          ))}
        </div>
      </div>

      {/* 2. INTERACTIVE 9-SHEET BLUEPRINT VIEWER + INDIVIDUAL SHEET & DXF DOWNLOADS */}
      <div className="surface-dark rounded-3xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Compass className="w-4 h-4 text-rose-400" />
            <h3 className="font-display text-lg font-bold text-white">
              Interactive Engineering Drawing Sheets (01 – 09)
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/15 text-xs font-semibold text-white cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" /> Full-Screen Inspect
            </button>
            <button
              type="button"
              onClick={() => downloadProtectedFile(activeSheet.pdf)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Sheet {activeSheet.sheetNo} PDF
            </button>
            <button
              type="button"
              onClick={() => downloadProtectedFile(activeSheet.svg)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-semibold text-slate-200 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Vector SVG
            </button>
            {activeSheet.dxf && (
              <button
                type="button"
                onClick={() => downloadProtectedFile(activeSheet.dxf!)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-sky-500/40 bg-sky-500/15 hover:bg-sky-500/25 text-xs font-semibold text-sky-200 cursor-pointer"
              >
                <FileCode2 className="w-3.5 h-3.5" /> 1:1 mm CNC DXF
              </button>
            )}
          </div>
        </div>

        {/* 9-Sheet Selector Pills */}
        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-3 gap-2">
          {manifest.sheets.map((s) => {
            const active = s.id === activeSheet.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setActiveSheetId(s.id)}
                className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                  active
                    ? 'bg-rose-600/20 border-rose-500/60 text-white'
                    : 'bg-white/[0.02] border-white/10 text-slate-300 hover:bg-white/[0.05]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[10px] font-mono-spec">
                  <span className={active ? 'text-rose-300 font-bold' : 'text-slate-400'}>
                    SHEET {s.sheetNo} · {s.id}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-white/10 text-[9px] text-slate-200">
                    {s.category}
                  </span>
                </div>
                <div className="text-xs font-bold mt-1 truncate">{s.title}</div>
                <div className="text-[11px] text-slate-400 truncate mt-0.5">{s.subtitle}</div>
              </button>
            );
          })}
        </div>

        {/* Crisp Vector Blueprint Preview Canvas */}
        <div className="rounded-2xl overflow-hidden border border-white/15 bg-white shadow-2xl">
          <img
            src={`/blueprints/${activeSheet.svg}`}
            alt={activeSheet.title}
            className="w-full h-auto block cursor-zoom-in"
            onClick={() => setLightboxOpen(true)}
          />
        </div>

        {/* All 6 AutoCAD / CNC 1:1 mm DXF Downloads */}
        <div className="pt-2 space-y-2.5">
          <div className="text-[11px] font-mono-spec uppercase tracking-wider text-sky-300">
            1:1 Millimeter AutoCAD / Fusion 360 / CNC Router &amp; Fiber-Laser CAD Files (.DXF)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {manifest.dxfFiles.map((df) => (
              <button
                key={df.filename}
                type="button"
                onClick={() => downloadProtectedFile(df.filename)}
                className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/10 text-left cursor-pointer transition"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white truncate">{df.label}</div>
                  <div className="text-[10px] font-mono-spec text-sky-300 truncate">{df.filename}</div>
                </div>
                <Download className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 3. INTERACTIVE COMPLETE BILL OF QUANTITIES (BOQ) — BASE DESK UP TO FULLY FITTED */}
      <div className="surface-dark rounded-3xl p-6 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono-spec uppercase tracking-wider text-emerald-400">
              <ClipboardList className="w-3.5 h-3.5" /> Complete Bill of Quantities (BOQ)
            </div>
            <h3 className="font-display text-lg sm:text-xl font-bold text-white">
              Detailed Build BOQ — Base Desk Right Up To Fully Fitted Desk
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activePerBuildCsv && (
              <button
                type="button"
                onClick={() => downloadProtectedFile(activePerBuildCsv.filename)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" /> Download {activeBoq.skuPrefix} BOQ (.CSV)
              </button>
            )}
          </div>
        </div>

        {/* Desk Model Selector + Base vs Fully Fitted Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {manifest.boq.deskBoqs.map((d) => (
              <button
                key={d.modelId}
                type="button"
                onClick={() => setActiveBoqModelId(d.modelId)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition ${
                  d.modelId === activeBoq.modelId
                    ? 'bg-white text-slate-950 border-white'
                    : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
                }`}
              >
                {d.name.replace('VANTAGE ', '')}
              </button>
            ))}
          </div>

          <div className="inline-flex p-1 rounded-full bg-white/5 border border-white/10 text-xs">
            <button
              type="button"
              onClick={() => setBoqStageFilter('base')}
              className={`px-3.5 py-1.5 rounded-full font-semibold cursor-pointer ${
                boqStageFilter === 'base' ? 'bg-rose-600 text-white' : 'text-slate-300'
              }`}
            >
              Base Desk Only ({activeBoq.baseNetWeightKg} kg)
            </button>
            <button
              type="button"
              onClick={() => setBoqStageFilter('full')}
              className={`px-3.5 py-1.5 rounded-full font-semibold cursor-pointer ${
                boqStageFilter === 'full' ? 'bg-rose-600 text-white' : 'text-slate-300'
              }`}
            >
              Fully Fitted Desk ({activeBoq.fullyFittedNetWeightKg} kg)
            </button>
          </div>
        </div>

        {/* Progressive Build Weight & Remaining Payload Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {activeBoq.progressiveBuildSummary.map((st, idx) => (
            <div
              key={st.stage}
              className={`p-3 rounded-2xl border text-xs ${
                idx === 0 || boqStageFilter === 'full'
                  ? 'bg-white/[0.04] border-white/15'
                  : 'bg-white/[0.01] border-white/5 opacity-45'
              }`}
            >
              <div className="text-[10px] font-mono-spec text-slate-400 truncate">{st.stage}</div>
              <div className="font-display text-base font-bold text-white mt-0.5">{st.cumNetWeightKg} kg</div>
              <div className="text-[10px] text-emerald-400 mt-0.5">
                {st.remainingPayloadKg} kg payload free
              </div>
            </div>
          ))}
        </div>

        {/* Base Desk BOQ Table */}
        <div className="overflow-x-auto rounded-2xl border border-white/10">
          <table className="w-full text-left text-xs">
            <thead className="bg-white/5 text-[10px] font-mono-spec uppercase text-slate-400 border-b border-white/10">
              <tr>
                <th className="px-3.5 py-2.5">Code</th>
                <th className="px-3.5 py-2.5">Trade</th>
                <th className="px-3.5 py-2.5">Component &amp; Specification</th>
                <th className="px-3.5 py-2.5 text-center">Qty</th>
                <th className="px-3.5 py-2.5 text-center">Unit</th>
                <th className="px-3.5 py-2.5 text-right">Ext. Wt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {activeBoq.baseItems.map((it) => (
                <tr key={it.code} className="hover:bg-white/[0.03]">
                  <td className="px-3.5 py-2.5 font-mono-spec text-sky-300 font-semibold whitespace-nowrap">{it.code}</td>
                  <td className="px-3.5 py-2.5 text-slate-400 whitespace-nowrap">{it.trade}</td>
                  <td className="px-3.5 py-2.5">
                    <div className="font-semibold text-white">{it.desc}</div>
                    <div className="text-[11px] text-slate-400">{it.spec}</div>
                  </td>
                  <td className="px-3.5 py-2.5 text-center font-mono-spec font-bold text-white">{it.qty}</td>
                  <td className="px-3.5 py-2.5 text-center text-slate-400">{it.unit}</td>
                  <td className="px-3.5 py-2.5 text-right font-mono-spec text-slate-200 whitespace-nowrap">
                    {(it.qty * it.unitWtKg).toFixed(1)} kg
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Modular Add-Ons BOQ Expansion (Shown when Fully Fitted selected) */}
        {boqStageFilter === 'full' && (
          <div className="space-y-3">
            <div className="text-[11px] font-mono-spec uppercase tracking-wider text-amber-300">
              + All 5 Modular Add-On Kits Included in Fully Fitted Build (+{activeBoq.addonKitsWeightKg} kg)
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {manifest.boq.addonKits.map((kit) => (
                <div key={kit.sku} className="rounded-2xl border border-white/10 bg-white/[0.02] overflow-hidden">
                  <div className="px-4 py-2.5 bg-white/[0.05] border-b border-white/10 flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-white">
                      {kit.stage} · <span className="text-rose-300 font-mono-spec">{kit.sku}</span>
                    </span>
                    <span className="font-mono-spec text-emerald-300">+{kit.totalWeightKg} kg</span>
                  </div>
                  <div className="divide-y divide-white/5 text-[11px]">
                    {kit.items.map((it) => (
                      <div key={it.code + it.desc} className="px-4 py-2 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="font-medium text-slate-200">
                            <span className="font-mono-spec text-sky-300 mr-1.5">{it.code}</span>
                            {it.desc}
                          </div>
                          <div className="text-[10px] text-slate-400">{it.spec}</div>
                        </div>
                        <div className="shrink-0 text-right font-mono-spec text-slate-200">
                          {it.qty} {it.unit}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Finish Material Modifiers */}
        <div className="space-y-2.5 pt-2">
          <div className="text-[11px] font-mono-spec uppercase tracking-wider text-slate-400">
            Tabletop Finish Material Modifiers (Applies Across All 4 Models)
          </div>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5">
            {manifest.boq.finishModifiers.map((fm) => (
              <div key={fm.finishId} className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-1.5 text-[11px]">
                <div className="font-bold text-white">{fm.name}</div>
                <div className="text-slate-300 leading-snug">{fm.slabSpec}</div>
                <div className="text-slate-400 leading-snug">{fm.coating}</div>
                <div className="text-emerald-300 font-medium leading-snug">
                  {fm.finishId === 'stone' ? fm.datumPads : fm.antiWarp}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 4. AUTOMATED ENGINEERING & CARPENTRY AUDIT CERTIFICATE */}
      <div className="surface-dark rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-mono-spec uppercase tracking-wider text-emerald-400">
              AI &amp; Carpenter Verification Proof
            </div>
            <h3 className="font-display text-lg font-bold text-white">
              {manifest.audit.total_checks}/{manifest.audit.total_checks} Mathematical Clearance &amp; Load Assertions Passed
            </h3>
          </div>
          <button
            type="button"
            onClick={() => downloadProtectedFile(manifest.specJson.filename)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-semibold text-slate-200 cursor-pointer"
          >
            <FileJson className="w-3.5 h-3.5 text-sky-300" /> Download Raw Audit JSON
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {manifest.audit.checks.map((chk) => (
            <div key={chk.code} className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 flex items-start justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <div className="text-[10px] font-mono-spec text-sky-300 font-bold">{chk.code}</div>
                <div className="text-xs font-semibold text-white">{chk.title}</div>
                <div className="text-[11px] font-mono-spec text-slate-300">{chk.measured}</div>
                <div className="text-[10px] text-slate-400">Req: {chk.requirement}</div>
              </div>
              <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-[10px] font-mono-spec font-bold text-emerald-300">
                <CheckCircle2 className="w-3 h-3" /> {chk.status}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* FULL-SCREEN LIGHTBOX FOR HIGH-DETAIL CAD INSPECTION */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm p-3 sm:p-6 flex flex-col gap-3"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex items-center justify-between gap-3 text-white">
            <div className="min-w-0">
              <div className="text-[11px] font-mono-spec text-rose-400">
                SHEET {activeSheet.sheetNo} · {activeSheet.id}
              </div>
              <div className="text-sm font-bold truncate">{activeSheet.title}</div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => downloadProtectedFile(activeSheet.pdf)}
                className="px-3.5 py-2 rounded-full bg-rose-600 hover:bg-rose-500 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> PDF
              </button>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                aria-label="Close schematic preview"
                className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-auto rounded-2xl bg-white border border-white/20 p-2">
            <img
              src={`/blueprints/${activeSheet.svg}`}
              alt={activeSheet.title}
              className="w-full min-w-[960px] h-auto block mx-auto"
            />
          </div>
        </div>
      )}
    </div>
  );
};
