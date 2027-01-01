import React, { useEffect, useMemo, useRef, useState } from 'react';
import { doc, setDoc } from 'firebase/firestore';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Download,
  FileText,
  Lightbulb,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Sparkles,
  UserCheck,
  Wrench,
} from 'lucide-react';
import { db } from '../firebase';
import { useSite } from '../context/SiteContext';
import {
  CANONICAL_SCHEMATIC,
  CPU_PROFILES,
  DESK_SPECS,
  evaluateSchematicSimulation,
  MONITOR_PROFILES,
  PRESET_SCENARIOS,
  PRODUCTION_DEPLOYMENT_LEARNINGS,
  type BodyBuild,
  type ChairArmrestMode,
  type CpuCaseProfileId,
  type DrawerSlot,
  type Handedness,
  type MonitorSetupId,
  type PostureMode,
  type SimDeskModelId,
  type SimFinding,
  type SimulationResult,
  type SimulationState,
  type UndersideBaySlot,
} from '../simulator/schematicsSimulatorEngine';

export const RealWorldSchematicsSimulatorTab: React.FC<{
  onNotify: (ok: boolean, text: string) => void;
  onJumpToBlueprints?: () => void;
}> = ({ onNotify, onJumpToBlueprints }) => {
  const { customizationConfig } = useSite();

  const [activeScenarioId, setActiveScenarioId] = useState<string>('persona-developer');
  const [simState, setSimState] = useState<SimulationState>(PRESET_SCENARIOS[0].state);
  const [animatingLift, setAnimatingLift] = useState(false);
  const [syncingRules, setSyncingRules] = useState(false);
  const animDirRef = useRef<1 | -1>(1);

  const result = useMemo(() => evaluateSchematicSimulation(simState), [simState]);

  // Smooth Sit-to-Stand live cycle animation
  useEffect(() => {
    if (!animatingLift) return;
    const timer = window.setInterval(() => {
      setSimState((prev) => {
        const minH = prev.schematic.firmwareMinStopMm;
        const maxH = 1185;
        let nextH = prev.schematic.deskHeightMm + animDirRef.current * 14;
        if (nextH >= maxH) {
          nextH = maxH;
          animDirRef.current = -1;
        } else if (nextH <= minH) {
          nextH = minH;
          animDirRef.current = 1;
        }
        const nextPosture: PostureMode = nextH >= 930 ? 'standing' : 'seated';
        return {
          ...prev,
          schematic: { ...prev.schematic, deskHeightMm: nextH },
          human: { ...prev.human, posture: nextPosture },
        };
      });
    }, 65);
    return () => window.clearInterval(timer);
  }, [animatingLift]);

  const loadScenario = (id: string) => {
    const found = PRESET_SCENARIOS.find((s) => s.id === id);
    if (!found) return;
    setAnimatingLift(false);
    setActiveScenarioId(id);
    setSimState(JSON.parse(JSON.stringify(found.state)));
  };

  const applyFindingFix = (finding: SimFinding) => {
    if (!finding.autoFix) return;
    setSimState((prev) => ({
      schematic: { ...prev.schematic, ...(finding.autoFix?.schematic || {}) },
      human: { ...prev.human, ...(finding.autoFix?.human || {}) },
      addons: { ...prev.addons, ...(finding.autoFix?.addons || {}) },
    }));
    onNotify(true, `Applied schematic optimization: ${finding.autoFixLabel || finding.title}`);
  };

  const handleAutoOptimizeAll = () => {
    setAnimatingLift(false);
    setSimState((prev) => {
      const desk = DESK_SPECS[prev.schematic.deskModelId];
      const nextAddons = { ...prev.addons };
      if (nextAddons.cpuCase === 'super-tower') nextAddons.cpuCase = 'full-tower';
      if (nextAddons.cpuSlot === 'center' || nextAddons.cpuSlot === 'floor-disconnected' || nextAddons.cpuSlot === 'return-corner') {
        nextAddons.cpuSlot = desk.isLShape ? 'return-end' : 'right';
      }
      if (nextAddons.fileSlot === 'center' || nextAddons.fileSlot === 'return-corner') {
        nextAddons.fileSlot = 'left';
      }
      if (!desk.isLShape && nextAddons.fileSlot === nextAddons.cpuSlot && nextAddons.fileSlot !== 'off') {
        nextAddons.fileSlot = 'left';
        nextAddons.cpuSlot = 'right';
      }
      nextAddons.secondFileSlot = 'off';
      if (nextAddons.drawerSlot === 'right-shift' || nextAddons.drawerSlot === 'left-shift') {
        nextAddons.drawerSlot = 'center';
      }
      nextAddons.monitorClampOverTray = false;
      if (nextAddons.monitorSetup === 'desk-stand-34' && desk.mainDepthMm <= 750) {
        nextAddons.monitorSetup = 'single-arm';
      }

      const H = prev.human.statureCm * 10;
      const idealSit = Math.round(0.238 * H + 16) + Math.round(0.145 * H) + 22;
      const idealStand = Math.round(0.625 * H + 16);
      const nextPosture = prev.human.posture === 'installing-addon' ? 'seated' : prev.human.posture;
      const hasFullTower = nextAddons.cpuSlot !== 'off' && nextAddons.cpuCase === 'full-tower';
      const minStop = hasFullTower && prev.human.floorObstacleMm > 10 ? 685 : 650;
      const targetH = Math.max(
        minStop,
        Math.min(1250, nextPosture === 'standing' ? idealStand : idealSit)
      );

      return {
        schematic: {
          ...prev.schematic,
          frontRailSetbackMm: 75,
          railPitchMm: 365,
          railHeightMm: 35,
          legInsetMm: 135,
          cableTrayDepthMm: 115,
          drawerHeightMm: 52,
          keypadMounting: 'dual-prerout',
          firmwareMinStopMm: minStop,
          deskHeightMm: targetH,
        },
        human: {
          ...prev.human,
          posture: nextPosture,
          userXOffsetMm: 0,
          chairArmrest: prev.human.chairArmrest === 'high-fixed' ? 'adjustable' : prev.human.chairArmrest,
          leanLoadKg: Math.min(prev.human.leanLoadKg, 20),
        },
        addons: nextAddons,
      };
    });
    onNotify(true, 'Auto-optimized schematic dimensions, bay indexing & ergonomic height to 100% deployment readiness.');
  };

  const handleSyncGuardrailsToFirestore = async () => {
    setSyncingRules(true);
    try {
      let existingRules: Record<string, any> = {};
      try {
        existingRules = JSON.parse(customizationConfig.compatibilityRulesJson || '{}');
      } catch {}

      const updatedRules = {
        ...existingRules,
        simulatorVerifiedRevision: 'REV-1.0-SIM-VERIFIED',
        verifiedAt: new Date().toISOString(),
        universalRailPitchMm: result.depthBudget.rearRailCenterMm - result.depthBudget.frontRailCenterMm,
        frontRailSetbackMm: simState.schematic.frontRailSetbackMm,
        maxDrawerProfileHeightMm: 52,
        maxCpuTowerSpec: { maxHeightMm: 540, maxWidthMm: 240, maxWeightKg: 25, recommendedFirmwareMinStopWithRugMm: 680 },
        undersideSlotBudgetByDesk: {
          'desk-standard-regular': { maxDeepSideRacks: 2, centerBayReservedFor: 'addon-utility-drawer', minKneeBayWidthMm: 610 },
          'desk-standard-xl': { maxDeepSideRacks: 2, centerBayReservedFor: 'addon-utility-drawer', minKneeBayWidthMm: 910 },
          'desk-lshape': { maxDeepSideRacks: 3, innerCornerKeepOutMm: 220, dualWingUniversalPitchMm: 365 },
        },
        rearMonitorClampClearanceMinMm: 75,
        ambidextrousDualOledMortise: true,
      };

      await setDoc(
        doc(db, 'customization_config', 'desk_builder'),
        {
          id: 'desk_builder',
          stepsJson: customizationConfig.stepsJson,
          bundleDiscountsJson: customizationConfig.bundleDiscountsJson,
          compatibilityRulesJson: JSON.stringify(updatedRules, null, 2),
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
      onNotify(true, 'Synced simulator-verified compatibility guardrails & schematic constraints to live Firestore configurator!');
    } catch (err: any) {
      onNotify(false, err?.message || 'Could not sync compatibility rules to Firestore.');
    } finally {
      setSyncingRules(false);
    }
  };

  const handleExportSimulationReport = (format: 'json' | 'md') => {
    const stamp = new Date().toISOString().slice(0, 10);
    if (format === 'json') {
      const payload = {
        reportTitle: 'VANTAGE Real-World Human Biomechanics & Schematics Simulation Report',
        generatedAt: new Date().toISOString(),
        activeScenarioId,
        deploymentReady: result.scores.deploymentReady,
        scores: result.scores,
        tunedSchematicParameters: simState.schematic,
        simulatedHumanProfile: simState.human,
        equippedAddons: simState.addons,
        computedClearancesMm: result.clearances,
        computedDepthBudgetMm: result.depthBudget,
        structuralAnalysis: result.structural,
        findingsAndResolutions: result.findings,
        permanentProductionLearnings: PRODUCTION_DEPLOYMENT_LEARNINGS,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `VANTAGE-Schematics-Simulation-Report-${stamp}.json`;
      a.click();
      URL.revokeObjectURL(url);
      onNotify(true, 'Exported machine-verifiable Simulation & Tuned CAD Spec (.JSON).');
      return;
    }

    const md = [
      `# VANTAGE Real-World Human & Schematics Simulation Report`,
      `- **Date**: ${new Date().toISOString()}`,
      `- **Desk Model**: ${result.desk.name}`,
      `- **Deployment Readiness**: ${result.scores.deploymentReady ? 'READY FOR PRODUCTION' : 'REQUIRES SCHEMATIC ADJUSTMENT'} (Overall Score: ${result.scores.overall}/100)`,
      `- **Pillar Scores**: Safety ${result.scores.safety}/100 · Comfort ${result.scores.comfort}/100 · Ease of Access ${result.scores.easeOfAccess}/100 · Efficiency ${result.scores.efficiency}/100`,
      ``,
      `## 1. Tuned Schematic Dimensions`,
      `- Working Height: \`${result.effectiveHeightMm} mm\` (Firmware Min Soft-Stop: \`${simState.schematic.firmwareMinStopMm} mm\`)`,
      `- Front Rail Setback: \`${simState.schematic.frontRailSetbackMm} mm\``,
      `- Universal Twin-Rail Center Pitch: \`${simState.schematic.railPitchMm} mm\``,
      `- Modular Steel Rail Profile: \`45 W × ${simState.schematic.railHeightMm} H × 3.0 mm CRCA\``,
      `- Sliding Utility Drawer Profile Height: \`${simState.schematic.drawerHeightMm} mm\``,
      `- Leg Column Edge Inset: \`${simState.schematic.legInsetMm} mm\``,
      `- Concealed Cable Tray Depth: \`${simState.schematic.cableTrayDepthMm} mm\``,
      `- OLED Keypad CNC Routing: \`${simState.schematic.keypadMounting}\``,
      ``,
      `## 2. Simulated Human & Mechanical Clearances`,
      `- Human Profile: \`${simState.human.statureCm} cm\` (${simState.human.build}, ${simState.human.handedness}-handed, \`${simState.human.posture}\`)`,
      `- Seated Thigh-to-Underside Clearance: \`${result.clearances.thighToDrawerClearMm} mm\``,
      `- Clear Seated Knee Bay Width: \`${result.clearances.kneeBayWidthMm} mm\` (Required >= \`${result.anthropometry.requiredKneeWidthMm} mm\`)`,
      `- CPU Rack Min-Stop Floor Clearance: \`${result.clearances.cpuFloorClearAtMinStopMm === 999 ? 'N/A' : `${result.clearances.cpuFloorClearAtMinStopMm} mm`}\``,
      `- Rear Monitor C-Clamp Clear Overhang: \`${result.depthBudget.rearClampClearMm} mm\` (Required >= \`${result.depthBudget.requiredClampMm} mm\`)`,
      `- Eye-to-Screen Viewing Distance: \`${result.depthBudget.viewingDistanceMm} mm\``,
      `- Mid-Span Steel Rail Deflection: \`${result.structural.midSpanDeflectionMm} mm\` (BIFMA Limit \`${result.structural.bifmaDeflectionLimitMm} mm\`, Yield SF \`${result.structural.yieldSafetyFactor}×\`)`,
      ``,
      `## 3. Simulation Findings & Incompatibility Checks`,
      ...result.findings.map(
        (f) => `- **[${f.severity.toUpperCase()} · ${f.pillar}] ${f.title}**: ${f.detail}\n  - *Schematic Lesson*: ${f.schematicLesson}`
      ),
      ``,
      `## 4. Permanent Production Deployment Rules`,
      ...PRODUCTION_DEPLOYMENT_LEARNINGS.map((l) => `- **${l.code} (${l.area})**: ${l.rule}\n  - *Rationale*: ${l.why}`),
      ``,
    ].join('\n');

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `VANTAGE-Production-Readiness-Learnings-${stamp}.md`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(true, 'Exported Production Readiness & Schematic Learnings Dossier (.MD).');
  };

  const criticalCount = result.findings.filter((f) => f.severity === 'critical').length;
  const warningCount = result.findings.filter((f) => f.severity === 'warning').length;

  return (
    <div className="space-y-6">
      {/* ===================================================================== */}
      {/* 1. HEADER, DEPLOYMENT READINESS VERDICT & 4 ERGONOMIC PILLAR SCORES   */}
      {/* ===================================================================== */}
      <div className="surface-dark rounded-3xl p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              {result.scores.deploymentReady ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-[11px] font-mono-spec font-bold text-emerald-300">
                  <ShieldCheck className="w-3.5 h-3.5" /> SCHEMATIC DEPLOYMENT READY · {result.scores.overall}/100
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/20 border border-rose-500/50 text-[11px] font-mono-spec font-bold text-rose-300">
                  <ShieldAlert className="w-3.5 h-3.5" /> {criticalCount} CRITICAL / {warningCount} WARNINGS DETECTED · {result.scores.overall}/100
                </span>
              )}
              <span className="text-[11px] font-mono-spec text-slate-400">
                ISO 7250 Anthropometry · EN 527 Clearance · BIFMA X5.5 Beam Solver
              </span>
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
              Real-World Human &amp; Parametric Schematics Simulator
            </h2>
            <p className="text-xs text-slate-400 max-w-3xl leading-relaxed">
              Simulate 5th–99th percentile human bodies interacting with every desk shape, hydraulic height, and underside rail add-on. Expose physical collisions, clamp clashes, cable snags, and thigh/floor pinch points before cutting steel or timber.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAnimatingLift((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-bold cursor-pointer transition ${
                animatingLift
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-white/10 hover:bg-white/15 text-white border border-white/15'
              }`}
            >
              {animatingLift ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {animatingLift ? 'Stop Lift Cycle' : 'Animate Sit ↔ Stand'}
            </button>

            <button
              type="button"
              onClick={handleAutoOptimizeAll}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer transition shadow-lg shadow-emerald-950/50"
            >
              <Sparkles className="w-3.5 h-3.5" /> Auto-Optimize Schematic
            </button>

            <button
              type="button"
              onClick={() => handleExportSimulationReport('md')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-semibold text-slate-200 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-sky-300" /> Export Learnings (.MD)
            </button>

            <button
              type="button"
              onClick={() => handleExportSimulationReport('json')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-semibold text-slate-200 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-rose-300" /> Export Spec (.JSON)
            </button>
          </div>
        </div>

        {/* 4 Pillar Score Bars */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {(
            [
              ['Safety & Clearances', result.scores.safety, 'Floor gap, rail SF, C-clamp & anti-crash'],
              ['Ergonomic Comfort', result.scores.comfort, 'Elbow datum, thigh gap, knee width & gaze'],
              ['Ease of Access', result.scores.easeOfAccess, 'M8 knob reach, J-hook reach & keypad'],
              ['Workflow Efficiency', result.scores.efficiency, 'Zero cable pull, folio reach & surface area'],
            ] as Array<[string, number, string]>
          ).map(([label, score, sub]) => {
            const barCol =
              score >= 88 ? 'bg-emerald-400' : score >= 70 ? 'bg-amber-400' : 'bg-rose-500';
            const txtCol =
              score >= 88 ? 'text-emerald-300' : score >= 70 ? 'text-amber-300' : 'text-rose-300';
            return (
              <div key={label} className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-bold text-white">{label}</span>
                  <span className={`font-mono-spec text-base font-bold ${txtCol}`}>{score}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div className={`h-full rounded-full transition-all duration-300 ${barCol}`} style={{ width: `${score}%` }} />
                </div>
                <div className="text-[10px] text-slate-400">{sub}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ===================================================================== */}
      {/* 2. SCENARIO & INCOMPATIBILITY STRESS-TEST PRESET SELECTOR             */}
      {/* ===================================================================== */}
      <div className="surface-dark rounded-3xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-[11px] font-mono-spec uppercase tracking-wider text-slate-300">
            Select Real-World Usage Scenario or Incompatibility Stress-Test Lab
          </div>
          <span className="text-[11px] text-slate-400">
            Click any red Stress-Test Lab to watch real-world design flaws appear, then click <strong className="text-emerald-300">Auto-Optimize</strong> to heal them
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {PRESET_SCENARIOS.map((sc) => {
            const active = sc.id === activeScenarioId;
            const isStress = sc.category === 'stress-test';
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => loadScenario(sc.id)}
                className={`p-3 rounded-2xl border text-left transition cursor-pointer flex flex-col justify-between gap-1.5 ${
                  active
                    ? isStress
                      ? 'bg-rose-600/20 border-rose-500 text-white'
                      : 'bg-emerald-600/20 border-emerald-400 text-white'
                    : 'bg-white/[0.02] border-white/10 text-slate-300 hover:bg-white/[0.06]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[9px] font-mono-spec font-bold ${
                      isStress
                        ? 'bg-rose-500/25 text-rose-200 border border-rose-500/40'
                        : 'bg-emerald-500/20 text-emerald-200 border border-emerald-500/30'
                    }`}
                  >
                    {sc.badge}
                  </span>
                </div>
                <div className="text-xs font-bold text-white leading-snug">{sc.title}</div>
                <div className="text-[10px] text-slate-400 line-clamp-2 leading-relaxed">{sc.summary}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* ===================================================================== */}
      {/* 3. SYNCHRONIZED DUAL-VIEW CAD + HUMAN MANIKIN LIVE CANVAS             */}
      {/* ===================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* LEFT VIEW: LIVE SIDE BIOMECHANICAL & DEPTH CROSS-SECTION */}
        <div className="lg:col-span-6 surface-dark rounded-3xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-[10px] font-mono-spec uppercase tracking-wider text-sky-300">
                Live View A · Side Biomechanical &amp; Depth Section
              </div>
              <div className="text-xs font-bold text-white">
                {simState.human.statureCm} cm Human ({simState.human.posture}) · Desk @ {result.effectiveHeightMm} mm
              </div>
            </div>
            <div className="text-[10px] font-mono-spec text-slate-400">
              Ideal {simState.human.posture === 'standing' ? 'Stand' : 'Sit'}:{' '}
              <strong className="text-emerald-300">{result.anthropometry.activeIdealHeightMm} mm</strong>
            </div>
          </div>

          <SideBiomechanicalSvg state={simState} result={result} />

          {/* Live Readout Strip Below Side View */}
          <div className="grid grid-cols-4 gap-2 text-[11px]">
            <MetricPill
              label="Thigh Gap"
              value={simState.human.posture === 'seated' ? `${result.clearances.thighToDrawerClearMm} mm` : 'Standing'}
              ok={simState.human.posture !== 'seated' || result.clearances.thighToDrawerClearMm >= 20}
              crit={simState.human.posture === 'seated' && result.clearances.thighToDrawerClearMm <= 0}
            />
            <MetricPill
              label="CPU Floor Gap"
              value={result.clearances.cpuFloorClearCurrentMm === 999 ? 'No Rack' : `${result.clearances.cpuFloorClearCurrentMm} mm`}
              ok={result.clearances.cpuFloorClearCurrentMm === 999 || result.clearances.cpuFloorClearCurrentMm >= 25}
              crit={result.clearances.cpuFloorClearCurrentMm <= 0}
            />
            <MetricPill
              label="Rear C-Clamp"
              value={`${result.depthBudget.rearClampClearMm} mm`}
              ok={result.depthBudget.rearClampClearMm >= result.depthBudget.requiredClampMm && !simState.addons.monitorClampOverTray}
              crit={result.depthBudget.requiredClampMm > 0 && (result.depthBudget.rearClampClearMm < result.depthBudget.requiredClampMm || simState.addons.monitorClampOverTray)}
            />
            <MetricPill
              label="Gaze Dist."
              value={`${result.depthBudget.viewingDistanceMm} mm`}
              ok={result.depthBudget.viewingDistanceMm >= 540}
              crit={false}
            />
          </div>
        </div>

        {/* RIGHT VIEW: LIVE TOP-DOWN UNDERSIDE BAY, REACH & COLLISION MAP */}
        <div className="lg:col-span-6 surface-dark rounded-3xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-[10px] font-mono-spec uppercase tracking-wider text-amber-300">
                Live View B · Underside Rail Bays, Reach Arc &amp; Collisions
              </div>
              <div className="text-xs font-bold text-white">{result.desk.name}</div>
            </div>
            <div className="text-[10px] font-mono-spec text-slate-400">
              Rail Deflection: <strong className={result.structural.midSpanDeflectionMm <= result.structural.bifmaDeflectionLimitMm ? 'text-emerald-300' : 'text-rose-400'}>{result.structural.midSpanDeflectionMm} mm</strong> (SF {result.structural.yieldSafetyFactor}×)
            </div>
          </div>

          <TopDownBayAndReachSvg state={simState} result={result} />

          <div className="grid grid-cols-4 gap-2 text-[11px]">
            <MetricPill
              label="Knee Bay W"
              value={`${result.clearances.kneeBayWidthMm} mm`}
              ok={result.clearances.kneeBayWidthMm >= result.anthropometry.requiredKneeWidthMm}
              crit={result.clearances.kneeBayWidthMm < 500}
            />
            <MetricPill
              label="Bay Collisions"
              value={result.collidingPairs.length === 0 ? '0 Clashes' : `${result.collidingPairs.length} CLASH!`}
              ok={result.collidingPairs.length === 0}
              crit={result.collidingPairs.length > 0}
            />
            <MetricPill
              label="J-Hook Reach"
              value={`${result.depthBudget.rearHookReachMm} mm`}
              ok={result.depthBudget.rearHookReachMm <= result.anthropometry.comfortableUnderReachMm}
              crit={false}
            />
            <MetricPill
              label="Gross Load"
              value={`${result.structural.totalGrossLoadWithLeanKg}/${result.desk.ratedStaticKg} kg`}
              ok={result.structural.totalGrossLoadWithLeanKg <= result.desk.ratedStaticKg}
              crit={result.structural.totalGrossLoadWithLeanKg > result.desk.ratedStaticKg}
            />
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* 4. LIVE INCOMPATIBILITY & ERGONOMIC DIAGNOSTICS (WITH 1-CLICK FIX)    */}
      {/* ===================================================================== */}
      <div className="surface-dark rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-rose-400" />
            <h3 className="font-display text-lg font-bold text-white">
              Live Simulation Diagnostics &amp; Schematic Design Lessons ({result.findings.length})
            </h3>
          </div>
          {!result.scores.deploymentReady && (
            <button
              type="button"
              onClick={handleAutoOptimizeAll}
              className="px-3.5 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
            >
              Resolve All Issues Automatically →
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {result.findings.map((f) => {
            const borderCol =
              f.severity === 'critical'
                ? 'border-rose-500/50 bg-rose-500/10'
                : f.severity === 'warning'
                ? 'border-amber-500/40 bg-amber-500/10'
                : 'border-emerald-500/40 bg-emerald-500/10';
            return (
              <div key={f.id} className={`p-4 rounded-2xl border ${borderCol} space-y-2.5 flex flex-col justify-between`}>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono-spec uppercase tracking-wider font-bold text-white/80">
                      {f.severity.toUpperCase()} · {f.pillar}
                    </span>
                    {f.severity === 'pass' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <AlertTriangle className={`w-4 h-4 shrink-0 ${f.severity === 'critical' ? 'text-rose-400' : 'text-amber-300'}`} />
                    )}
                  </div>
                  <div className="text-xs sm:text-sm font-bold text-white">{f.title}</div>
                  <p className="text-xs text-slate-300 leading-relaxed">{f.detail}</p>
                  <div className="p-2.5 rounded-xl bg-black/35 border border-white/10 text-[11px] text-emerald-200 leading-relaxed">
                    <strong className="text-emerald-300 font-mono-spec">SCHEMATIC LESSON:</strong> {f.schematicLesson}
                  </div>
                </div>

                {f.autoFix && (
                  <button
                    type="button"
                    onClick={() => applyFindingFix(f)}
                    className="self-start px-3.5 py-1.5 rounded-full bg-white text-slate-950 hover:bg-slate-100 text-[11px] font-bold cursor-pointer transition"
                  >
                    Fix: {f.autoFixLabel || 'Apply Optimal Dimension'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ===================================================================== */}
      {/* 5. THREE-COLUMN INTERACTIVE PARAMETER & ADD-ON CONTROL DECK           */}
      {/* ===================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* COL 1: HUMAN ANTHROPOMETRY & POSTURE */}
        <div className="surface-dark rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-sky-400" />
              <h3 className="font-display text-base font-bold text-white">1. Human Body &amp; Posture</h3>
            </div>
            <span className="text-[11px] font-mono-spec text-sky-300">{simState.human.statureCm} cm</span>
          </div>

          <RangeControl
            label="Human Stature (5th–99th %ile)"
            value={simState.human.statureCm}
            min={150}
            max={198}
            unit="cm"
            onChange={(v) => setSimState((p) => ({ ...p, human: { ...p.human, statureCm: v } }))}
          />

          <div className="space-y-1.5">
            <label className="text-[11px] text-slate-400 block">Posture / Activity Mode</label>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  ['seated', 'Seated'],
                  ['standing', 'Standing'],
                  ['installing-addon', 'Swap Add-On'],
                ] as Array<[PostureMode, string]>
              ).map(([m, lbl]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setAnimatingLift(false);
                    setSimState((p) => {
                      const H = p.human.statureCm * 10;
                      const autoH =
                        m === 'standing'
                          ? Math.round(0.63 * H + 20)
                          : m === 'seated'
                          ? Math.max(660, Math.round(0.25 * H + 20 + 0.142 * H))
                          : 760;
                      return {
                        ...p,
                        human: { ...p.human, posture: m },
                        schematic: { ...p.schematic, deskHeightMm: autoH },
                      };
                    });
                  }}
                  className={`py-2 px-2 rounded-xl text-[11px] font-semibold border cursor-pointer ${
                    simState.human.posture === m
                      ? 'bg-sky-500/25 border-sky-400 text-white'
                      : 'bg-white/5 border-white/10 text-slate-300'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label className="text-[11px] text-slate-400 block">Body Build</label>
              <select
                value={simState.human.build}
                onChange={(e) => setSimState((p) => ({ ...p, human: { ...p.human, build: e.target.value as BodyBuild } }))}
                className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-xs text-white"
              >
                <option value="slender">Slender</option>
                <option value="average">Average</option>
                <option value="broad">Broad / Athletic</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-slate-400 block">Dominant Hand</label>
              <select
                value={simState.human.handedness}
                onChange={(e) => setSimState((p) => ({ ...p, human: { ...p.human, handedness: e.target.value as Handedness } }))}
                className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-xs text-white"
              >
                <option value="right">Right-Handed</option>
                <option value="left">Left-Handed</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] text-slate-400 block">Chair Armrest Type</label>
            <select
              value={simState.human.chairArmrest}
              onChange={(e) => setSimState((p) => ({ ...p, human: { ...p.human, chairArmrest: e.target.value as ChairArmrestMode } }))}
              className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-xs text-white"
            >
              <option value="adjustable">Height-Adjustable Task Armrests</option>
              <option value="high-fixed">High Fixed Executive Armrests (Clash Test)</option>
              <option value="none">Armless Chair</option>
            </select>
          </div>

          <RangeControl
            label="Chair Pull-In Under Front Edge"
            value={simState.human.chairPullInMm}
            min={50}
            max={215}
            unit="mm"
            onChange={(v) => setSimState((p) => ({ ...p, human: { ...p.human, chairPullInMm: v } }))}
          />

          {result.desk.isLShape && (
            <RangeControl
              label="L-Corner Chair Swivel Angle"
              value={simState.human.chairSwivelDeg}
              min={0}
              max={90}
              unit="°"
              onChange={(v) => setSimState((p) => ({ ...p, human: { ...p.human, chairSwivelDeg: v } }))}
            />
          )}

          <RangeControl
            label="Front-Edge Lean Force Test"
            value={simState.human.leanLoadKg}
            min={0}
            max={65}
            unit="kg"
            onChange={(v) => setSimState((p) => ({ ...p, human: { ...p.human, leanLoadKg: v } }))}
          />

          <RangeControl
            label="Floor Rug / Footrest Obstacle Thickness"
            value={simState.human.floorObstacleMm}
            min={0}
            max={50}
            unit="mm"
            onChange={(v) => setSimState((p) => ({ ...p, human: { ...p.human, floorObstacleMm: v } }))}
          />
        </div>

        {/* COL 2: MODULAR ADD-ON PLACEMENT & EQUIPMENT */}
        <div className="surface-dark rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2">
              <Wrench className="w-4 h-4 text-amber-400" />
              <h3 className="font-display text-base font-bold text-white">2. Add-Ons &amp; Bay Slots</h3>
            </div>
            <span className="text-[11px] font-mono-spec text-amber-300">50 mm Rail Index</span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label className="text-[11px] text-slate-400 block">Under-Desk CPU Rack Slot</label>
              <select
                value={simState.addons.cpuSlot}
                onChange={(e) => setSimState((p) => ({ ...p, addons: { ...p.addons, cpuSlot: e.target.value as UndersideBaySlot } }))}
                className="w-full px-2.5 py-2 rounded-xl bg-black/50 border border-white/15 text-xs text-white"
              >
                <option value="off">None</option>
                <option value="right">Right Rail Bay (Std)</option>
                <option value="left">Left Rail Bay</option>
                <option value="center">Center Knee Bay (Clash!)</option>
                <option value="return-end">L-Return Outer End</option>
                <option value="return-corner">L-Return 90° Corner (Clash!)</option>
                <option value="floor-disconnected">PC on Floor (No Rack — Snag Test)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] text-slate-400 block">PC Tower Dimensions</label>
              <select
                value={simState.addons.cpuCase}
                onChange={(e) => setSimState((p) => ({ ...p, addons: { ...p.addons, cpuCase: e.target.value as CpuCaseProfileId } }))}
                className="w-full px-2.5 py-2 rounded-xl bg-black/50 border border-white/15 text-xs text-white"
              >
                {Object.entries(CPU_PROFILES).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label className="text-[11px] text-slate-400 block">Rail File Organizer #1</label>
              <select
                value={simState.addons.fileSlot}
                onChange={(e) => setSimState((p) => ({ ...p, addons: { ...p.addons, fileSlot: e.target.value as any } }))}
                className="w-full px-2.5 py-2 rounded-xl bg-black/50 border border-white/15 text-xs text-white"
              >
                <option value="off">None</option>
                <option value="left">Left Rail Bay (Std)</option>
                <option value="right">Right Rail Bay</option>
                <option value="center">Center Knee Bay (Clash!)</option>
                <option value="return-end">L-Return Outer End</option>
                <option value="return-corner">L-Return 90° Corner</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] text-slate-400 block">2nd File Rack (Overload Test)</label>
              <select
                value={simState.addons.secondFileSlot}
                onChange={(e) => setSimState((p) => ({ ...p, addons: { ...p.addons, secondFileSlot: e.target.value as any } }))}
                className="w-full px-2.5 py-2 rounded-xl bg-black/50 border border-white/15 text-xs text-white"
              >
                <option value="off">None</option>
                <option value="right">Add 2nd on Right Bay</option>
                <option value="return-end">Add 2nd on L-Return</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] text-slate-400 block">Sliding Utility Drawer (540 mm W)</label>
            <select
              value={simState.addons.drawerSlot}
              onChange={(e) => setSimState((p) => ({ ...p, addons: { ...p.addons, drawerSlot: e.target.value as DrawerSlot } }))}
              className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-xs text-white"
            >
              <option value="off">None</option>
              <option value="center">Center Knee Bay (Recommended)</option>
              <option value="left-shift">Shifted Left (Collision Test)</option>
              <option value="right-shift">Shifted Right (Corner/CPU Clash Test)</option>
              <option value="return-wing">L-Return Wing</option>
            </select>
          </div>

          {simState.addons.drawerSlot !== 'off' && (
            <RangeControl
              label="Drawer Pull-Out Slide Travel (0–220 mm)"
              value={simState.addons.drawerOpenPct}
              min={0}
              max={100}
              unit="%"
              onChange={(v) => setSimState((p) => ({ ...p, addons: { ...p.addons, drawerOpenPct: v } }))}
            />
          )}

          <div className="space-y-1">
            <label className="text-[11px] text-slate-400 block">Display &amp; Monitor Mount Setup</label>
            <select
              value={simState.addons.monitorSetup}
              onChange={(e) => setSimState((p) => ({ ...p, addons: { ...p.addons, monitorSetup: e.target.value as MonitorSetupId } }))}
              className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-xs text-white"
            >
              {Object.entries(MONITOR_PROFILES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-2 pt-1 text-xs">
            <label className="inline-flex items-center gap-2 text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={simState.addons.rgbEquipped}
                onChange={(e) => setSimState((p) => ({ ...p, addons: { ...p.addons, rgbEquipped: e.target.checked } }))}
                className="accent-rose-500"
              />
              Equip Diffused Ambient RGB Bar (15 mm Rear Magnetic Channel)
            </label>
            <label className="inline-flex items-center gap-2 text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={simState.addons.monitorClampOverTray}
                onChange={(e) => setSimState((p) => ({ ...p, addons: { ...p.addons, monitorClampOverTray: e.target.checked } }))}
                className="accent-rose-500"
              />
              Force C-Clamp Over Cable Tray Zone (Clash Test)
            </label>
          </div>
        </div>

        {/* COL 3: PARAMETRIC CAD SCHEMATIC DIMENSION LAB */}
        <div className="surface-dark rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-emerald-400" />
              <h3 className="font-display text-base font-bold text-white">3. Schematic CAD Lab</h3>
            </div>
            <button
              type="button"
              onClick={() => setSimState((p) => ({ ...p, schematic: { ...CANONICAL_SCHEMATIC, deskModelId: p.schematic.deskModelId } }))}
              className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-white cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" /> Canonical
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2">
            <label className="text-[11px] text-slate-400 block">Desk Blueprint Footprint</label>
            <select
              value={simState.schematic.deskModelId}
              onChange={(e) =>
                setSimState((p) => ({
                  ...p,
                  schematic: { ...p.schematic, deskModelId: e.target.value as SimDeskModelId },
                }))
              }
              className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-xs text-white"
            >
              {Object.values(DESK_SPECS).map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-slate-300">Hydraulic Lift Height</span>
              <button
                type="button"
                onClick={() =>
                  setSimState((p) => ({
                    ...p,
                    schematic: {
                      ...p.schematic,
                      deskHeightMm: Math.max(650, Math.min(1250, result.anthropometry.activeIdealHeightMm)),
                    },
                  }))
                }
                className="text-[10px] font-mono-spec text-emerald-300 underline cursor-pointer"
              >
                Snap Ideal ({result.anthropometry.activeIdealHeightMm} mm)
              </button>
            </div>
            <input
              type="range"
              min={650}
              max={1250}
              value={simState.schematic.deskHeightMm}
              onChange={(e) => {
                setAnimatingLift(false);
                setSimState((p) => ({ ...p, schematic: { ...p.schematic, deskHeightMm: Number(e.target.value) } }));
              }}
              className="w-full accent-emerald-400"
            />
            <div className="flex justify-between text-[10px] font-mono-spec text-slate-400">
              <span>650 mm Min</span>
              <span className="text-white font-bold">{result.effectiveHeightMm} mm</span>
              <span>1,250 mm Max</span>
            </div>
          </div>

          <RangeControl
            label="Firmware Min-Height Anti-Crash Stop"
            value={simState.schematic.firmwareMinStopMm}
            min={650}
            max={720}
            unit="mm"
            canonical={650}
            onChange={(v) => setSimState((p) => ({ ...p, schematic: { ...p.schematic, firmwareMinStopMm: v } }))}
          />

          <RangeControl
            label="Front Rail Setback from Front Edge"
            value={simState.schematic.frontRailSetbackMm}
            min={40}
            max={135}
            unit="mm"
            canonical={75}
            onChange={(v) => setSimState((p) => ({ ...p, schematic: { ...p.schematic, frontRailSetbackMm: v } }))}
          />

          <RangeControl
            label="Universal Twin-Rail Center Pitch"
            value={simState.schematic.railPitchMm}
            min={270}
            max={430}
            unit="mm"
            canonical={365}
            onChange={(v) => setSimState((p) => ({ ...p, schematic: { ...p.schematic, railPitchMm: v } }))}
          />

          <RangeControl
            label="Modular Steel Rail Height (I_xx Stiffness)"
            value={simState.schematic.railHeightMm}
            min={25}
            max={55}
            unit="mm"
            canonical={35}
            onChange={(v) => setSimState((p) => ({ ...p, schematic: { ...p.schematic, railHeightMm: v } }))}
          />

          <RangeControl
            label="Utility Drawer Chassis Height"
            value={simState.schematic.drawerHeightMm}
            min={40}
            max={90}
            unit="mm"
            canonical={52}
            onChange={(v) => setSimState((p) => ({ ...p, schematic: { ...p.schematic, drawerHeightMm: v } }))}
          />

          <RangeControl
            label="Leg Column Inset from Slab Ends"
            value={simState.schematic.legInsetMm}
            min={85}
            max={210}
            unit="mm"
            canonical={135}
            onChange={(v) => setSimState((p) => ({ ...p, schematic: { ...p.schematic, legInsetMm: v } }))}
          />

          <div className="space-y-1">
            <label className="text-[11px] text-slate-400 block">Flush OLED Keypad CNC Mortise</label>
            <select
              value={simState.schematic.keypadMounting}
              onChange={(e) =>
                setSimState((p) => ({ ...p, schematic: { ...p.schematic, keypadMounting: e.target.value as any } }))
              }
              className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-xs text-white"
            >
              <option value="dual-prerout">Ambidextrous Dual-Side Pre-Rout + Cap (Learned Best)</option>
              <option value="right">Right Front Edge Only</option>
              <option value="left">Left Front Edge Only</option>
            </select>
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* 6. PERMANENT SCHEMATIC LEARNINGS & DEPLOYMENT SYNC LEDGER             */}
      {/* ===================================================================== */}
      <div className="surface-dark rounded-3xl p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono-spec uppercase tracking-wider text-amber-300">
              <Lightbulb className="w-3.5 h-3.5" /> Derived Production Learnings
            </div>
            <h3 className="font-display text-lg sm:text-xl font-bold text-white">
              What the Simulator Proves for Factory Deployment &amp; Storefront Guardrails
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={syncingRules}
              onClick={handleSyncGuardrailsToFirestore}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer disabled:opacity-60 transition"
            >
              {syncingRules ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
              Sync Guardrails to Live Storefront Configurator
            </button>
            {onJumpToBlueprints && (
              <button
                type="button"
                onClick={onJumpToBlueprints}
                className="px-4 py-2.5 rounded-full border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-semibold text-white cursor-pointer"
              >
                Open 9-Sheet Production Blueprints →
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {PRODUCTION_DEPLOYMENT_LEARNINGS.map((lrn) => (
            <div key={lrn.code} className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2">
              <div className="flex items-center justify-between text-[10px] font-mono-spec">
                <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold">{lrn.code}</span>
                <span className="text-slate-400">{lrn.area}</span>
              </div>
              <div className="text-xs font-bold text-white leading-snug">{lrn.rule}</div>
              <p className="text-[11px] text-slate-400 leading-relaxed">{lrn.why}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================ */
/* HELPER UI WIDGETS & SYNCHRONIZED PARAMETRIC SVG RENDERERS                    */
/* ============================================================================ */

const MetricPill: React.FC<{ label: string; value: string; ok: boolean; crit: boolean }> = ({
  label,
  value,
  ok,
  crit,
}) => (
  <div
    className={`p-2 rounded-xl border text-center ${
      crit
        ? 'bg-rose-500/20 border-rose-500/50 text-rose-200'
        : ok
        ? 'bg-white/[0.03] border-white/10 text-slate-200'
        : 'bg-amber-500/15 border-amber-500/40 text-amber-200'
    }`}
  >
    <div className="text-[9px] font-mono-spec uppercase text-slate-400 truncate">{label}</div>
    <div className="text-xs font-mono-spec font-bold mt-0.5 truncate">{value}</div>
  </div>
);

const RangeControl: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  unit: string;
  canonical?: number;
  onChange: (val: number) => void;
}> = ({ label, value, min, max, unit, canonical, onChange }) => (
  <div className="space-y-1">
    <div className="flex items-center justify-between text-[11px]">
      <span className="text-slate-300">{label}</span>
      <span className="font-mono-spec font-bold text-white">
        {value} {unit}
        {canonical !== undefined && value !== canonical && (
          <span className="text-[10px] text-amber-300 ml-1">(std {canonical})</span>
        )}
      </span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full accent-rose-500"
    />
  </div>
);

/**
 * LIVE VIEW A — Side Biomechanical & Depth Cross-Section SVG
 * Scale: 0.255 px / mm inside a 560 x 430 viewBox (covers 2,150 mm height x 1,750 mm horizontal depth)
 */
const SideBiomechanicalSvg: React.FC<{ state: SimulationState; result: SimulationResult }> = ({
  state,
  result,
}) => {
  const s = 0.235;
  const floorY = 395;
  const deskFrontX = 245; // X coordinate of front user desktop edge; desk extends rightwards to rear wall!
  const px = (mmFromFront: number) => deskFrontX + mmFromFront * s;
  const py = (mmAboveFloor: number) => floorY - mmAboveFloor * s;

  const D = result.desk.mainDepthMm;
  const topH = result.effectiveHeightMm;
  const underH = result.undersideHeightMm;
  const { schematic, human, addons } = state;
  const { anthropometry: anth, depthBudget: db, clearances: clr } = result;
  const mon = MONITOR_PROFILES[addons.monitorSetup];
  const cpuProf = CPU_PROFILES[addons.cpuCase];

  const drawerPullMm = addons.drawerSlot !== 'off' ? (addons.drawerOpenPct / 100) * 220 : 0;
  const clampCollision =
    mon.usesRearClamp && (db.rearClampClearMm < db.requiredClampMm || addons.monitorClampOverTray);
  const cpuCrash = addons.cpuSlot !== 'off' && addons.cpuSlot !== 'floor-disconnected' && clr.cpuFloorClearCurrentMm <= 0;
  const thighCrash = human.posture === 'seated' && clr.thighToDrawerClearMm <= 0;

  // Screen position
  const screenX = px(D - mon.screenPlaneFromRearMm);
  const screenCenterZ = topH + mon.screenCenterAboveTopMm;

  // Human Anchor Coordinates
  const hipX =
    human.posture === 'standing'
      ? px(-210)
      : human.posture === 'installing-addon'
      ? px(-225)
      : px(-(310 - human.chairPullInMm));
  const hipZ =
    human.posture === 'standing'
      ? anth.statureMm * 0.53
      : human.posture === 'installing-addon'
      ? 430
      : anth.seatPanHeightMm + 35;

  const shoulderX = human.posture === 'installing-addon' ? px(-70) : hipX - 18 * s;
  const shoulderZ =
    human.posture === 'installing-addon'
      ? Math.min(underH - 55, 585)
      : human.posture === 'standing'
      ? anth.statureMm * 0.82
      : anth.seatPanHeightMm + anth.statureMm * 0.34;

  const eyeX = shoulderX + 28 * s;
  const eyeZ = human.posture === 'installing-addon' ? shoulderZ + 115 : anth.eyeHeightMm;

  const kneeX =
    human.posture === 'standing'
      ? hipX + 6
      : human.posture === 'installing-addon'
      ? px(-120)
      : px(human.chairPullInMm);
  const kneeZ =
    human.posture === 'standing'
      ? anth.statureMm * 0.27
      : human.posture === 'installing-addon'
      ? 45
      : anth.seatPanHeightMm + 30;

  const handX =
    human.posture === 'installing-addon'
      ? px(Math.min(db.rearHookReachMm, anth.comfortableUnderReachMm))
      : px(165);
  const handZ =
    human.posture === 'installing-addon' ? underH - schematic.railHeightMm : topH + 14;

  const elbowX = (shoulderX + handX) / 2 - (human.posture === 'installing-addon' ? 0 : 14);
  const elbowZ =
    human.posture === 'installing-addon'
      ? (shoulderZ + handZ) / 2 - 16
      : Math.min(shoulderZ - 45, anth.elbowHeightMm);

  return (
    <svg
      viewBox="0 0 540 425"
      className="w-full h-auto rounded-2xl bg-[#070B12] border border-white/10 block"
    >
      <defs>
        <pattern id="simGridSide" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(148,163,184,0.08)" strokeWidth="0.8" />
        </pattern>
      </defs>
      <rect x="0" y="0" width="540" height="425" fill="url(#simGridSide)" />

      {/* Rear Studio Wall */}
      <line x1={px(D + 55)} y1="18" x2={px(D + 55)} y2={floorY} stroke="#334155" strokeWidth="2" strokeDasharray="4,3" />
      <text x={px(D + 48)} y="36" fill="#64748B" fontSize="8" fontFamily="monospace" textAnchor="end">
        REAR WALL
      </text>

      {/* Floor Datum + Optional Floor Rug/Footrest Obstacle */}
      <line x1="18" y1={floorY} x2="522" y2={floorY} stroke="#64748B" strokeWidth="2" />
      {human.floorObstacleMm > 0 && (
        <rect
          x={px(-40)}
          y={py(human.floorObstacleMm)}
          width={(D + 60) * s}
          height={human.floorObstacleMm * s}
          fill="rgba(245,158,11,0.22)"
          stroke="#F59E0B"
          strokeWidth="1"
        />
      )}

      {/* Diffused RGB 30° Wall-Wash Light Cone */}
      {addons.rgbEquipped && (
        <polygon
          points={`${px(db.rgbRearMm)},${py(underH - 18)} ${px(D + 54)},${py(topH + 170)} ${px(D + 54)},${py(underH - 160)}`}
          fill="rgba(251,191,36,0.14)"
        />
      )}

      {/* 3-Stage Telescoping Steel Lift Column & Base Foot */}
      <rect x={px(95)} y={py(26)} width={(D - 170) * s} height={26 * s} fill="#334155" stroke="#94A3B8" strokeWidth="1" rx="2" />
      <rect
        x={px(D * 0.52 - 35)}
        y={py(underH - schematic.railHeightMm)}
        width={70 * s}
        height={(underH - schematic.railHeightMm - 26) * s}
        fill="#1E293B"
        stroke="#64748B"
        strokeWidth="1.2"
      />

      {/* Suspended CPU Rack + Tower (in Side Projection) */}
      {addons.cpuSlot !== 'off' && addons.cpuSlot !== 'floor-disconnected' && (
        <g>
          <rect
            x={px(db.frontRailOuterMm + 10)}
            y={py(underH - schematic.railHeightMm - 7 - cpuProf.heightMm)}
            width={Math.min(350, schematic.railPitchMm) * s}
            height={cpuProf.heightMm * s}
            fill={cpuCrash ? 'rgba(244,63,94,0.35)' : 'rgba(245,158,11,0.16)'}
            stroke={cpuCrash ? '#FB7185' : '#F59E0B'}
            strokeWidth={cpuCrash ? '2' : '1.2'}
            strokeDasharray="4,2"
          />
          <text
            x={px(db.frontRailOuterMm + 175)}
            y={py(underH - schematic.railHeightMm - cpuProf.heightMm / 2)}
            fill={cpuCrash ? '#FDA4AF' : '#FCD34D'}
            fontSize="8.5"
            fontFamily="monospace"
            textAnchor="middle"
          >
            {cpuCrash ? `CRASH ${clr.cpuFloorClearCurrentMm}mm!` : `CPU (${clr.cpuFloorClearCurrentMm}mm gap)`}
          </text>
        </g>
      )}

      {/* Disconnected Floor PC + Taut Snagging Cable Line! */}
      {addons.cpuSlot === 'floor-disconnected' && (
        <g>
          <rect
            x={px(D - 280)}
            y={py(cpuProf.heightMm)}
            width={240 * s}
            height={cpuProf.heightMm * s}
            fill="rgba(148,163,184,0.2)"
            stroke="#94A3B8"
            strokeWidth="1.2"
          />
          <line
            x1={px(D - 180)}
            y1={py(cpuProf.heightMm)}
            x2={screenX}
            y2={py(screenCenterZ - 90)}
            stroke={topH >= 1020 ? '#F43F5E' : '#38BDF8'}
            strokeWidth={topH >= 1020 ? '2.2' : '1.2'}
            strokeDasharray={topH >= 1020 ? '3,2' : undefined}
          />
          {topH >= 1020 && (
            <text x={px(D - 210)} y={py(topH - 120)} fill="#FDA4AF" fontSize="8.5" fontFamily="monospace" fontWeight="bold">
              CABLE TAUT / SNAG!
            </text>
          )}
        </g>
      )}

      {/* 30 mm Desktop Slab */}
      <rect
        x={px(0)}
        y={py(topH)}
        width={D * s}
        height={30 * s}
        fill="#A16207"
        stroke="#FDE68A"
        strokeWidth="1.3"
        rx="1.5"
      />

      {/* Front & Rear Modular Quick-Release Steel Rails */}
      <rect
        x={px(db.frontRailOuterMm)}
        y={py(underH)}
        width={45 * s}
        height={schematic.railHeightMm * s}
        fill="#475569"
        stroke="#E2E8F0"
        strokeWidth="1.2"
      />
      <rect
        x={px(db.rearRailCenterMm - 22.5)}
        y={py(underH)}
        width={45 * s}
        height={schematic.railHeightMm * s}
        fill="#475569"
        stroke="#E2E8F0"
        strokeWidth="1.2"
      />
      {/* Front M8 Hand-Knob highlight */}
      <circle cx={px(db.frontRailCenterMm)} cy={py(underH - schematic.railHeightMm - 8)} r="3.2" fill="#38BDF8" />

      {/* Sliding Utility Drawer (with live 0-220 mm forward slide; flush-nested between rails when <= 58 mm!) */}
      {addons.drawerSlot !== 'off' && (
        <rect
          x={px(db.frontRailOuterMm - drawerPullMm)}
          y={py(underH - (schematic.drawerHeightMm <= 58 ? 6 : schematic.railHeightMm))}
          width={310 * s}
          height={schematic.drawerHeightMm * s}
          fill={thighCrash ? 'rgba(244,63,94,0.45)' : 'rgba(16,185,129,0.28)'}
          stroke={thighCrash ? '#FB7185' : '#34D399'}
          strokeWidth="1.4"
        />
      )}

      {/* Concealed Hinged Steel Cable Tray + Diffused RGB Bar */}
      <rect
        x={px(db.rearRailOuterMm)}
        y={py(underH)}
        width={schematic.cableTrayDepthMm * s}
        height={105 * s}
        fill="rgba(148,163,184,0.25)"
        stroke="#94A3B8"
        strokeWidth="1.1"
      />
      {addons.rgbEquipped && (
        <rect
          x={px(db.cableTrayRearMm)}
          y={py(underH - 8)}
          width={15 * s}
          height={15 * s}
          fill="#F59E0B"
          stroke="#FEF3C7"
          strokeWidth="1"
        />
      )}

      {/* Monitor Stand or Rear C-Clamp + Display + Viewing Gaze Line */}
      {mon.usesRearClamp ? (
        <g>
          <rect
            x={px(addons.monitorClampOverTray ? db.cableTrayRearMm - 35 : D - mon.clampDepthMm)}
            y={py(topH + 10)}
            width={mon.clampDepthMm * s}
            height={78 * s}
            fill={clampCollision ? 'rgba(244,63,94,0.45)' : 'rgba(56,189,248,0.22)'}
            stroke={clampCollision ? '#FB7185' : '#38BDF8'}
            strokeWidth={clampCollision ? '2.2' : '1.3'}
          />
          <line
            x1={px(D - 25)}
            y1={py(topH + 10)}
            x2={screenX + 10}
            y2={py(screenCenterZ)}
            stroke="#94A3B8"
            strokeWidth="3.5"
          />
        </g>
      ) : (
        <line
          x1={screenX + 18}
          y1={py(topH)}
          x2={screenX + 6}
          y2={py(screenCenterZ - 40)}
          stroke="#94A3B8"
          strokeWidth="3"
        />
      )}
      {/* Screen Panel */}
      <rect
        x={screenX - 3}
        y={py(screenCenterZ + 115)}
        width="6"
        height={230 * s}
        fill="#38BDF8"
        rx="2"
      />

      {/* Eye-to-Screen Gaze Vector */}
      {human.posture !== 'installing-addon' && (
        <g>
          <line
            x1={eyeX}
            y1={py(eyeZ)}
            x2={screenX - 3}
            y2={py(screenCenterZ + 35)}
            stroke={db.viewingDistanceMm < 535 ? '#F59E0B' : '#34D399'}
            strokeWidth="1.1"
            strokeDasharray="4,3"
          />
          <text
            x={(eyeX + screenX) / 2}
            y={py((eyeZ + screenCenterZ) / 2 + 55)}
            fill={db.viewingDistanceMm < 535 ? '#FCD34D' : '#6EE7B7'}
            fontSize="8.5"
            fontFamily="monospace"
            textAnchor="middle"
          >
            {db.viewingDistanceMm} mm gaze
          </text>
        </g>
      )}

      {/* Ergonomic Task Chair (Seated Mode Only) */}
      {human.posture === 'seated' && (
        <g stroke="#64748B" strokeWidth="2" fill="none">
          <line x1={hipX - 24} y1={py(anth.seatPanHeightMm)} x2={hipX + 26} y2={py(anth.seatPanHeightMm)} strokeWidth="4" />
          <line x1={hipX - 24} y1={py(anth.seatPanHeightMm)} x2={hipX - 32} y2={py(anth.seatPanHeightMm + 360)} strokeWidth="3.5" />
          <line x1={hipX} y1={py(anth.seatPanHeightMm)} x2={hipX} y2={floorY - 8} />
          <line x1={hipX - 32} y1={floorY - 6} x2={hipX + 32} y2={floorY - 6} />
          {human.chairArmrest !== 'none' && (
            <line
              x1={hipX - 5}
              y1={py(anth.chairArmrestTopMm)}
              x2={px(Math.max(-30, human.chairPullInMm - 50))}
              y2={py(anth.chairArmrestTopMm)}
              stroke={clr.armrestClearMm < 0 ? '#F43F5E' : '#94A3B8'}
              strokeWidth="3.5"
            />
          )}
        </g>
      )}

      {/* ARTICULATED ANTHROPOMETRIC HUMAN MANIKIN */}
      <g stroke="#38BDF8" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" fill="none">
        {/* Lower Leg -> Knee -> Thigh */}
        <line
          x1={human.posture === 'installing-addon' ? px(-275) : kneeX}
          y1={floorY - 4}
          x2={kneeX}
          y2={py(kneeZ)}
        />
        <line
          x1={kneeX}
          y1={py(kneeZ)}
          x2={hipX}
          y2={py(hipZ)}
          stroke={thighCrash ? '#F43F5E' : '#38BDF8'}
          strokeWidth="6"
        />
        {/* Torso */}
        <line x1={hipX} y1={py(hipZ)} x2={shoulderX} y2={py(shoulderZ)} strokeWidth="6.5" />
        {/* Head */}
        <circle cx={eyeX - 4} cy={py(eyeZ + 15)} r={105 * s} fill="rgba(56,189,248,0.18)" stroke="#38BDF8" strokeWidth="2.2" />
        {/* Upper Arm & Forearm reaching keyboard OR reaching under rail */}
        <line x1={shoulderX} y1={py(shoulderZ)} x2={elbowX} y2={py(elbowZ)} stroke="#7DD3FC" strokeWidth="4" />
        <line x1={elbowX} y1={py(elbowZ)} x2={handX} y2={py(handZ)} stroke="#7DD3FC" strokeWidth="3.8" />
      </g>

      {/* Under-Desk Reach Envelope Arc during Add-On Installation */}
      {human.posture === 'installing-addon' && (
        <g>
          <circle
            cx={shoulderX}
            cy={py(shoulderZ)}
            r={anth.comfortableUnderReachMm * s}
            fill="none"
            stroke="#34D399"
            strokeWidth="1.2"
            strokeDasharray="4,3"
          />
          <text x={px(db.rearHookReachMm)} y={py(underH + 45)} fill="#6EE7B7" fontSize="8" fontFamily="monospace" textAnchor="middle">
            J-Hook {db.rearHookReachMm}mm
          </text>
        </g>
      )}

      {/* Critical Interference Badges */}
      {clampCollision && (
        <text x={px(D - 15)} y={py(topH + 98)} fill="#FDA4AF" fontSize="8.5" fontFamily="monospace" fontWeight="bold" textAnchor="end">
          CLAMP CLASH!
        </text>
      )}
      {thighCrash && (
        <text x={px(60)} y={py(anth.thighTopSeatedMm - 45)} fill="#FDA4AF" fontSize="8.5" fontFamily="monospace" fontWeight="bold">
          THIGH HIT ({clr.thighToDrawerClearMm}mm)!
        </text>
      )}
    </svg>
  );
};

/**
 * LIVE VIEW B — Top-Down Underside Rail Bays, Human Reach Arc & Collision Map SVG
 */
const TopDownBayAndReachSvg: React.FC<{ state: SimulationState; result: SimulationResult }> = ({
  state,
  result,
}) => {
  const { desk, depthBudget: db, clearances: clr, modules } = result;
  const { schematic, human } = state;
  const MW = desk.mainWidthMm;
  const MD = desk.mainDepthMm;
  const RW = desk.returnWidthMm;
  const TD = desk.totalDepthMm;

  // Dynamic scale to fit both Standard (1800x800) and L-Shape (1800x1600) cleanly inside 540 x 425
  const s = desk.isLShape ? Math.min(440 / MW, 345 / TD) : Math.min(450 / MW, 260 / MD);
  const ox = (540 - MW * s) / 2;
  const oy = desk.isLShape ? 32 : 70;
  const px = (x: number) => ox + x * s;
  const py = (y: number) => oy + y * s;

  const returnX0 = schematic.lReturnSide === 'right' ? MW - RW : 0;
  const leftLegX = schematic.legInsetMm;
  const rightLegX = MW - schematic.legInsetMm;

  const defaultSeatCenter = desk.isLShape
    ? schematic.lReturnSide === 'right'
      ? (leftLegX + 35 + (MW - RW)) / 2 + 60
      : (RW + (rightLegX - 35)) / 2 - 60
    : MW / 2;
  const userX = Math.max(250, Math.min(MW - 250, defaultSeatCenter + human.userXOffsetMm));
  const userY = MD + 125;

  // Keypad location(s)
  const showRightKp = schematic.keypadMounting === 'right' || schematic.keypadMounting === 'dual-prerout';
  const showLeftKp = schematic.keypadMounting === 'left' || schematic.keypadMounting === 'dual-prerout';

  return (
    <svg
      viewBox="0 0 540 425"
      className="w-full h-auto rounded-2xl bg-[#070B12] border border-white/10 block"
    >
      <defs>
        <pattern id="simGridTop" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(148,163,184,0.08)" strokeWidth="0.8" />
        </pattern>
      </defs>
      <rect x="0" y="0" width="540" height="425" fill="url(#simGridTop)" />

      {/* Main Desktop Slab */}
      <rect
        x={px(0)}
        y={py(0)}
        width={MW * s}
        height={MD * s}
        fill="rgba(161,98,7,0.16)"
        stroke="#D97706"
        strokeWidth="1.6"
        rx="3"
      />

      {/* L-Return Wing Slab */}
      {desk.isLShape && (
        <rect
          x={px(returnX0)}
          y={py(MD)}
          width={RW * s}
          height={(TD - MD) * s}
          fill="rgba(161,98,7,0.16)"
          stroke="#D97706"
          strokeWidth="1.6"
          rx="2"
        />
      )}

      {/* Rear Monitor Clamp Clear Zone */}
      {db.rearClampClearMm > 0 && (
        <rect
          x={px(0)}
          y={py(0)}
          width={MW * s}
          height={Math.max(4, db.rearClampClearMm * s)}
          fill={
            db.requiredClampMm > 0 && db.rearClampClearMm < db.requiredClampMm
              ? 'rgba(244,63,94,0.28)'
              : 'rgba(16,185,129,0.14)'
          }
        />
      )}

      {/* Concealed Steel Cable Tray */}
      <rect
        x={px(leftLegX + 75)}
        y={py(Math.max(0, MD - db.cableTrayRearMm))}
        width={(MW - 2 * (leftLegX + 75)) * s}
        height={schematic.cableTrayDepthMm * s}
        fill="rgba(148,163,184,0.18)"
        stroke="#64748B"
        strokeWidth="1"
      />

      {/* Main Wing Twin Modular Steel Rails */}
      <rect
        x={px(90)}
        y={py(MD - db.rearRailOuterMm)}
        width={(MW - 180) * s}
        height={45 * s}
        fill="#334155"
        stroke="#94A3B8"
        strokeWidth="1"
      />
      <rect
        x={px(90)}
        y={py(MD - db.frontRailOuterMm - 45)}
        width={(MW - 180) * s}
        height={45 * s}
        fill="#334155"
        stroke="#94A3B8"
        strokeWidth="1"
      />

      {/* Return Wing Twin Modular Steel Rails (Same Pitch!) */}
      {desk.isLShape && (
        <g>
          <rect
            x={px(returnX0 + 65)}
            y={py(MD - db.rearRailOuterMm + 45)}
            width={45 * s}
            height={(TD - 90 - (MD - db.rearRailOuterMm + 45)) * s}
            fill="#334155"
            stroke="#94A3B8"
            strokeWidth="1"
          />
          <rect
            x={px(returnX0 + 65 + schematic.railPitchMm)}
            y={py(MD - db.rearRailOuterMm + 45)}
            width={45 * s}
            height={(TD - 90 - (MD - db.rearRailOuterMm + 45)) * s}
            fill="#334155"
            stroke="#94A3B8"
            strokeWidth="1"
          />
        </g>
      )}

      {/* 3-Leg Stability Triangle (L-Shape) */}
      {desk.isLShape && (
        <polygon
          points={`${px(leftLegX)},${py(MD * 0.45)} ${px(rightLegX)},${py(MD * 0.45)} ${px(returnX0 + RW * 0.52)},${py(TD - schematic.legInsetMm)}`}
          fill="none"
          stroke="rgba(52,211,153,0.45)"
          strokeWidth="1.2"
          strokeDasharray="5,3"
        />
      )}

      {/* Lift Columns L1, L2 (+ L3) */}
      {[
        [leftLegX, MD * 0.48, 'L1'],
        [rightLegX, MD * 0.48, 'L2'],
        ...(desk.isLShape ? [[returnX0 + RW * 0.52, TD - schematic.legInsetMm, 'L3']] : []),
      ].map(([lx, ly, lbl]) => (
        <g key={String(lbl)}>
          <rect
            x={px(Number(lx) - 35)}
            y={py(Number(ly) - 35)}
            width={70 * s}
            height={70 * s}
            fill="#0F172A"
            stroke="#E2E8F0"
            strokeWidth="1.4"
          />
          <text
            x={px(Number(lx))}
            y={py(Number(ly)) + 3}
            fill="#FFFFFF"
            fontSize="7.5"
            fontFamily="monospace"
            textAnchor="middle"
          >
            {lbl}
          </text>
        </g>
      ))}

      {/* Placed Underside Modules (Flash Red on Collision!) */}
      {modules.map((m) => (
        <g key={m.id}>
          <rect
            x={px(m.x0)}
            y={py(m.y0)}
            width={Math.max(4, (m.x1 - m.x0) * s)}
            height={Math.max(4, (m.y1 - m.y0) * s)}
            fill={m.colliding ? 'rgba(244,63,94,0.45)' : `${m.color}33`}
            stroke={m.colliding ? '#FB7185' : m.color}
            strokeWidth={m.colliding ? '2.2' : '1.5'}
            rx="2"
          />
          <text
            x={px((m.x0 + m.x1) / 2)}
            y={py((m.y0 + m.y1) / 2) + 3}
            fill="#FFFFFF"
            fontSize="7.5"
            fontFamily="monospace"
            fontWeight="bold"
            textAnchor="middle"
          >
            {m.colliding ? 'CLASH!' : m.id.toUpperCase()}
          </text>
        </g>
      ))}

      {/* Flush OLED Keypad Mortise(s) */}
      {showRightKp && (
        <rect
          x={px(rightLegX - 130)}
          y={py(MD - 28)}
          width={122 * s}
          height={28 * s}
          fill="#38BDF8"
          rx="1.5"
        />
      )}
      {showLeftKp && (
        <rect
          x={px(leftLegX + 8)}
          y={py(MD - 28)}
          width={122 * s}
          height={28 * s}
          fill="#38BDF8"
          rx="1.5"
        />
      )}

      {/* Clear Seated Knee Bay Dimension Arrow */}
      {clr.kneeBayWidthMm > 0 && (
        <g>
          <line
            x1={px(clr.kneeBayCenterMm - clr.kneeBayWidthMm / 2)}
            y1={py(MD + 24)}
            x2={px(clr.kneeBayCenterMm + clr.kneeBayWidthMm / 2)}
            y2={py(MD + 24)}
            stroke={clr.kneeBayWidthMm >= result.anthropometry.requiredKneeWidthMm ? '#34D399' : '#F59E0B'}
            strokeWidth="1.4"
          />
          <text
            x={px(clr.kneeBayCenterMm)}
            y={py(MD + 24) + 11}
            fill={clr.kneeBayWidthMm >= result.anthropometry.requiredKneeWidthMm ? '#6EE7B7' : '#FCD34D'}
            fontSize="8.5"
            fontFamily="monospace"
            textAnchor="middle"
          >
            {clr.kneeBayWidthMm} mm KNEE BAY
          </text>
        </g>
      )}

      {/* Human Torso, Swivel & Functional Reach Envelope */}
      <g
        transform={`translate(${px(userX)}, ${py(userY)}) rotate(${
          schematic.lReturnSide === 'right' ? -human.chairSwivelDeg : human.chairSwivelDeg
        })`}
      >
        <circle
          cx={human.handedness === 'right' ? 42 : -42}
          cy="-8"
          r={result.anthropometry.comfortableUnderReachMm * s}
          fill="none"
          stroke="rgba(56,189,248,0.32)"
          strokeWidth="1.1"
          strokeDasharray="4,3"
        />
        <rect
          x={-(result.anthropometry.hipBreadthMm * s) / 2}
          y="-14"
          width={result.anthropometry.hipBreadthMm * s}
          height="28"
          rx="12"
          fill="rgba(56,189,248,0.22)"
          stroke="#38BDF8"
          strokeWidth="1.8"
        />
        <circle cx="0" cy="0" r="10" fill="#0F172A" stroke="#7DD3FC" strokeWidth="2" />
      </g>
    </svg>
  );
};
