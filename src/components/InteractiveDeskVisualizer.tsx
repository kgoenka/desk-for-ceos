import React from 'react';
import {
  Eye,
  Headphones,
  Layers,
  Mic,
  Monitor,
  PlugZap,
  Ruler,
  Speaker,
} from 'lucide-react';
import type { SetupConfigState } from '../store/useSetupStore';
import {
  getMatPatternStyle,
  parseProductVariants,
  type StockBadgeInfo,
  type VantageProduct,
} from '../data/vantageTypes';

interface Props {
  setup: SetupConfigState;
  deskProduct: VantageProduct | undefined;
  matProduct: VantageProduct | undefined;
  stockBadge: StockBadgeInfo;
  totalWeightKg: number;
  bundleSavingsInr: number;
  onUpdateSetup: (patch: Partial<SetupConfigState>) => void;
}

const RGB_SWATCHES = ['#E11D48', '#3B82F6', '#10B981', '#A855F7', '#F59E0B', '#FFFFFF'];

export const InteractiveDeskVisualizer: React.FC<Props> = ({
  setup,
  deskProduct,
  matProduct,
  stockBadge,
  totalWeightKg,
  bundleSavingsInr,
  onUpdateSetup,
}) => {
  const isWhite = setup.colorId === 'white' && setup.deskId === 'vantage-apex-pro';
  const isMono = setup.deskId === 'vantage-mono-metal';
  const isEvo = setup.deskId === 'vantage-core-evo';

  const deskVariants = parseProductVariants(deskProduct);
  const activeDeskVar =
    deskVariants.find((v) => v.sizeId === setup.sizeId && v.colorId === setup.colorId) ||
    deskVariants[0];

  const matVariants = parseProductVariants(matProduct);
  const activeMatVar =
    matVariants.find((v) => v.sizeId === setup.sizeId) || matVariants[0];
  const matStyle = activeMatVar ? getMatPatternStyle(activeMatVar.patternId) : null;

  const hasSingleArm = Boolean(setup.addons['orbitarm-single']);
  const hasDualArm = Boolean(setup.addons['orbitarm-dual']);
  const hasHeavyArm = Boolean(setup.addons['orbitarm-heavy-duty']);
  const hasQuad = Boolean(setup.addons['orbitstack-vertical-quad']);
  const hasLaptop = Boolean(setup.addons['orbitpod-laptop-mount']);
  const hasLightBar = Boolean(setup.addons['lumaarc-light-bar']);
  const hasRiser = Boolean(setup.addons['elevatedeck-riser']);
  const hasPcMount = Boolean(setup.addons['vaultmount-pc-mount']);
  const hasMic = Boolean(setup.addons['voxarm-boom']);
  const hasSpeakers = Boolean(setup.addons['acoustimount-speakers']);
  const hasLWing = Boolean(setup.addons['l-wing-extension']) && isMono;
  const hasHook = Boolean(setup.addons['maghook-headphone']);
  const hasMagLink = Boolean(setup.addons['maglink-bundle-xl']) || Boolean(setup.addons['maglink-anchors-pack']);
  const hasRgb = Boolean(setup.addons['chromastrip-rgb']);
  const hasFloorMat = Boolean(setup.addons['glideshield-floor-mat']);

  // Scaled width percentage based on desk size
  const widthPct =
    setup.sizeId === 'compact'
      ? 68
      : setup.sizeId === 'regular'
        ? 80
        : setup.sizeId === 'xl'
          ? 90
          : 97;

  // Elevation offset for sit-stand height (650..1250mm -> 0..84px lift)
  const clampedMm = isMono ? 735 : Math.max(650, Math.min(1250, setup.heightMm));
  const liftPx = Math.round(((clampedMm - 650) / 600) * 76);

  const surfaceCls = isWhite
    ? 'bg-[#E9ECEF] border-slate-300 text-slate-900'
    : 'bg-[#1A1E26] border-white/20 text-white';

  const legCls = isWhite ? 'bg-[#DCE0E6] border-slate-300' : 'bg-[#13171F] border-white/15';

  const hasAnyAddons = Object.keys(setup.addons).length > 0 || Boolean(matProduct);

  const studioPhotoUrl =
    setup.viewMode === 'tray'
      ? '/images/vantage/cable-tray-cutaway.jpg'
      : isWhite
        ? '/images/vantage/apex-pro-white.jpg'
        : isEvo
          ? '/images/vantage/core-evo-desk.jpg'
          : isMono
            ? '/images/vantage/mono-metal-lwing.jpg'
            : hasAnyAddons
              ? '/images/vantage/transformed-command-setup.jpg'
              : '/images/vantage/bare-apex-hero.jpg';

  return (
    <div className="rounded-3xl border border-white/10 bg-[#0D1117] overflow-hidden shadow-2xl">
      {/* Top Mode Switcher Bar */}
      <div className="px-4 py-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 bg-[#11151C]">
        <div className="inline-flex p-1 rounded-full bg-black/50 border border-white/10 text-[11px]">
          {(
            [
              ['live', 'Live Setup', <Layers key="l" className="w-3 h-3" />],
              ['photo', 'Studio Photo', <Eye key="p" className="w-3 h-3" />],
              ['tray', 'Cable Tray', <PlugZap key="t" className="w-3 h-3" />],
              ['dimensions', 'Dimensions', <Ruler key="d" className="w-3 h-3" />],
            ] as const
          ).map(([id, label, icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => onUpdateSetup({ viewMode: id })}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-medium transition cursor-pointer ${
                setup.viewMode === id
                  ? 'bg-[#E11D48] text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {icon}
              <span>{label}</span>
            </button>
          ))}
        </div>

        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-medium ${stockBadge.colorClass}`}>
          {stockBadge.label}
        </span>
      </div>

      {/* Main Stage */}
      {setup.viewMode === 'photo' || setup.viewMode === 'tray' ? (
        <div className="relative aspect-[16/10] bg-black">
          <img
            src={studioPhotoUrl}
            alt={deskProduct?.name || 'VANTAGE APEX Pro'}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#090B0E]/90 via-transparent to-transparent" />
          <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-end justify-between gap-3">
            <div className="px-4 py-2.5 rounded-2xl bg-black/70 backdrop-blur border border-white/15">
              <div className="text-xs font-bold text-white">
                {deskProduct?.name} · {activeDeskVar?.label}
              </div>
              <div className="text-[11px] text-slate-300 font-mono-spec mt-0.5">
                {activeDeskVar?.dimensionsMetric} · {activeDeskVar?.dimensionsImperial}
              </div>
            </div>
            {setup.viewMode === 'tray' && (
              <div className="px-3.5 py-2 rounded-2xl bg-[#1A0D13]/90 border border-[#E11D48]/40 text-[11px] text-rose-200 max-w-xs">
                Full-length top-access hinged steel tray with integrated left-leg AC power socket.
              </div>
            )}
          </div>
        </div>
      ) : setup.viewMode === 'dimensions' ? (
        <div className="p-6 sm:p-8 min-h-[380px] flex flex-col justify-center gap-6 bg-[radial-gradient(circle_at_top,#1B2230,transparent_65%),#0A0D12]">
          <div className="text-center space-y-1">
            <div className="text-xs font-mono-spec text-rose-400 uppercase tracking-widest">
              Top-Down Precision Blueprint
            </div>
            <div className="font-display text-xl font-bold text-white">
              {activeDeskVar?.dimensionsMetric} ({activeDeskVar?.dimensionsImperial})
            </div>
          </div>

          <div className="flex flex-col items-center">
            <div
              className="relative rounded-2xl border-2 border-dashed border-white/30 bg-[#141923] p-3 transition-all duration-300 flex flex-col justify-between"
              style={{
                width: `${widthPct}%`,
                height: setup.sizeId === 'xl' || setup.sizeId === 'xxl' ? '185px' : '155px',
              }}
            >
              {/* Rear hinged cable tray band */}
              <div className="h-7 rounded-lg bg-black/50 border border-white/15 flex items-center justify-between px-3 text-[10px] font-mono-spec text-slate-300">
                <span>REAR HINGED CABLE TRAY</span>
                <span>111 mm depth</span>
              </div>
              {/* FluxPad area */}
              <div
                className="flex-1 mt-2 rounded-xl border border-white/10 flex items-center justify-center text-xs font-mono-spec text-slate-200"
                style={matStyle ? { background: matStyle.background } : undefined}
              >
                {activeMatVar ? `${matProduct?.name.replace('FluxPad™ ', '')} (${activeMatVar.dimensionsMetric})` : 'Bare Tabletop Surface'}
              </div>
            </div>
            {hasLWing && (
              <div className="mt-2 ml-auto mr-8 w-36 h-20 rounded-xl border border-dashed border-rose-400/60 bg-rose-500/10 flex items-center justify-center text-[10px] font-mono-spec text-rose-300">
                L-Wing™ +1.5m
              </div>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3 text-center text-xs">
            <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
              <div className="text-[10px] text-slate-400">Height Range</div>
              <div className="font-mono-spec font-semibold text-white mt-0.5">
                {isMono ? '735 mm Fixed' : isEvo ? '720–1,170 mm' : '650–1,250 mm'}
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
              <div className="text-[10px] text-slate-400">Max Load</div>
              <div className="font-mono-spec font-semibold text-white mt-0.5">
                {isEvo || isMono ? '100 kg' : '120 kg'}
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
              <div className="text-[10px] text-slate-400">Setup Weight</div>
              <div className="font-mono-spec font-semibold text-white mt-0.5">
                {totalWeightKg.toFixed(1)} kg
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* ================= LIVE INTERACTIVE SETUP VISUALIZER ================= */
        <div
          className="relative px-5 pt-8 pb-6 min-h-[410px] flex flex-col justify-end overflow-hidden transition-colors duration-300"
          style={{
            background: isWhite
              ? 'radial-gradient(circle at 50% 25%, #272E3B 0%, #11151C 62%, #0A0D12 100%)'
              : 'radial-gradient(circle at 50% 25%, #1D222D 0%, #0E1218 65%, #07090D 100%)',
          }}
        >
          {/* Diffused ChromaStrip RGB Rear Glow */}
          {hasRgb && (
            <div
              className="pointer-events-none absolute left-1/2 -translate-x-1/2 rounded-full blur-3xl animate-rgb-pulse transition-all duration-300"
              style={{
                bottom: `${140 + liftPx}px`,
                width: `${widthPct}%`,
                height: '110px',
                background: setup.rgbColor,
                opacity: 0.45,
              }}
            />
          )}

          {/* Top Floating Readouts */}
          <div className="absolute top-3 left-4 right-4 flex flex-wrap items-center justify-between gap-2 z-20">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-black/60 backdrop-blur border border-white/10 text-[11px] font-mono-spec text-slate-200">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
              {clampedMm} mm · {(clampedMm / 25.4).toFixed(1)}&quot;
            </div>

            <div className="flex items-center gap-1.5">
              {!isMono && (
                <button
                  type="button"
                  onClick={() => onUpdateSetup({ trayOpen: !setup.trayOpen })}
                  className={`px-2.5 py-1 rounded-full border text-[11px] font-medium cursor-pointer transition ${
                    setup.trayOpen
                      ? 'bg-[#E11D48] border-[#E11D48] text-white'
                      : 'bg-black/60 border-white/15 text-slate-300 hover:text-white'
                  }`}
                >
                  {setup.trayOpen ? 'Close Cable Tray' : 'Open Cable Tray'}
                </button>
              )}
              {hasRgb && (
                <div className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-black/60 border border-white/15">
                  {RGB_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => onUpdateSetup({ rgbColor: hex })}
                      className={`w-3 h-3 rounded-full cursor-pointer transition ${
                        setup.rgbColor === hex ? 'ring-2 ring-white scale-110' : 'opacity-70 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Animated Desk & Equipped Accessories Rig */}
          <div className="relative z-10 flex flex-col items-center w-full mt-14">
            {/* Upper Zone: Monitors, Light Bar, Speakers, Mic, Laptop */}
            <div
              className="relative flex flex-col items-center transition-all duration-300"
              style={{ width: `${widthPct}%`, transform: `translateY(-${liftPx * 0.35}px)` }}
            >
              {/* Equipped Screen Row */}
              <div className="relative flex items-end justify-center gap-2 sm:gap-3 w-full px-4 mb-1.5">
                {hasSpeakers && (
                  <div className="hidden sm:flex w-8 h-14 rounded-lg bg-[#1C2029] border border-white/20 flex-col items-center justify-center gap-1 shadow-lg shrink-0">
                    <span className="w-3.5 h-3.5 rounded-full border border-white/30 bg-black" />
                    <span className="w-4.5 h-4.5 rounded-full border border-white/30 bg-black" />
                  </div>
                )}

                {hasLaptop && (
                  <div className="w-16 h-12 rounded-md bg-gradient-to-b from-slate-700 to-slate-900 border border-white/25 -rotate-6 flex items-center justify-center shadow-xl shrink-0">
                    <span className="text-[9px] font-mono-spec text-slate-300">LAPTOP</span>
                  </div>
                )}

                {hasQuad ? (
                  <div className="grid grid-cols-2 gap-1.5">
                    {[1, 2, 3, 4].map((m) => (
                      <div key={m} className="w-24 sm:w-28 h-14 rounded-md bg-gradient-to-br from-[#232A38] to-[#0B0E14] border-2 border-slate-700 flex items-center justify-center shadow-lg">
                        <span className="text-[9px] font-mono-spec text-slate-500">32&quot;</span>
                      </div>
                    ))}
                  </div>
                ) : hasHeavyArm ? (
                  <div className="relative w-64 sm:w-80 h-24 rounded-lg bg-gradient-to-br from-[#1D2433] via-[#131823] to-[#0A0D12] border-2 border-slate-700 shadow-2xl flex items-center justify-center">
                    {hasLightBar && (
                      <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-28 h-1.5 rounded-full bg-amber-200 shadow-[0_0_16px_rgba(253,230,138,0.9)]" />
                    )}
                    <span className="text-[11px] font-mono-spec text-slate-400">49&quot; – 57&quot; ULTRAWIDE</span>
                  </div>
                ) : hasDualArm ? (
                  <div className="relative flex items-center gap-1.5">
                    {hasLightBar && (
                      <div className="absolute -top-2.5 left-1/4 -translate-x-1/2 w-20 h-1.5 rounded-full bg-amber-200 shadow-[0_0_16px_rgba(253,230,138,0.9)]" />
                    )}
                    <div className="w-28 sm:w-36 h-20 rounded-md bg-gradient-to-br from-[#202736] to-[#0B0E14] border-2 border-slate-700 shadow-xl flex items-center justify-center">
                      <Monitor className="w-4 h-4 text-slate-600" />
                    </div>
                    <div className="w-28 sm:w-36 h-20 rounded-md bg-gradient-to-br from-[#202736] to-[#0B0E14] border-2 border-slate-700 shadow-xl flex items-center justify-center">
                      <Monitor className="w-4 h-4 text-slate-600" />
                    </div>
                  </div>
                ) : hasSingleArm ? (
                  <div className="relative w-36 sm:w-44 h-24 rounded-md bg-gradient-to-br from-[#202736] to-[#0B0E14] border-2 border-slate-700 shadow-xl flex items-center justify-center">
                    {hasLightBar && (
                      <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-24 h-1.5 rounded-full bg-amber-200 shadow-[0_0_16px_rgba(253,230,138,0.9)]" />
                    )}
                    <span className="text-[10px] font-mono-spec text-slate-400">34&quot; DISPLAY</span>
                  </div>
                ) : (
                  <div className="h-14 flex items-center text-[11px] font-mono-spec text-slate-500">
                    Pure Bare Steel · Ready for Snap-On Modules
                  </div>
                )}

                {hasSpeakers && (
                  <div className="hidden sm:flex w-8 h-14 rounded-lg bg-[#1C2029] border border-white/20 flex-col items-center justify-center gap-1 shadow-lg shrink-0">
                    <span className="w-3.5 h-3.5 rounded-full border border-white/30 bg-black" />
                    <span className="w-4.5 h-4.5 rounded-full border border-white/30 bg-black" />
                  </div>
                )}

                {hasMic && (
                  <div className="hidden sm:flex absolute left-4 -bottom-1 items-center gap-1 px-2 py-0.5 rounded-full bg-[#1F2430] border border-white/15 text-[9px] text-rose-300">
                    <Mic className="w-2.5 h-2.5" /> VoxArm
                  </div>
                )}
              </div>

              {/* Monitor Clamp Stem */}
              {(hasSingleArm || hasDualArm || hasHeavyArm || hasQuad) && (
                <div className={`w-3 h-5 rounded-t ${isWhite ? 'bg-slate-200' : 'bg-slate-700'}`} />
              )}

              {/* Rear Hinged Cable Tray Open Flap */}
              {setup.trayOpen && !isMono && (
                <div className="w-[96%] h-7 rounded-t-xl bg-[#0A0D12] border-x border-t border-rose-400/50 flex items-center justify-between px-4 text-[10px] font-mono-spec text-rose-300 shadow-inner">
                  <span>● LEFT LEG AC SOCKET</span>
                  <span>SURGE STRIP &amp; BRICKS CONCEALED</span>
                  <span>RIGHT CHANNEL</span>
                </div>
              )}

              {/* ElevateDeck Riser */}
              {hasRiser && (
                <div className={`w-3/5 h-5 rounded-t-md border-x border-t mb-0.5 flex items-center justify-center text-[9px] font-mono-spec ${isWhite ? 'bg-white border-slate-300 text-slate-700' : 'bg-[#252B37] border-white/20 text-slate-300'}`}>
                  ELEVATEDECK™ RISER
                </div>
              )}

              {/* Main Tabletop Deck + FluxPad Mat */}
              <div className="relative w-full">
                <div
                  className={`h-7 sm:h-8 w-full rounded-md border shadow-2xl flex items-center justify-between px-3 overflow-hidden ${surfaceCls}`}
                  style={hasRgb ? { boxShadow: `0 -4px 26px ${setup.rgbColor}55` } : undefined}
                >
                  {/* Edge-integrated control panel on right front lip */}
                  <span className="text-[9px] font-mono-spec opacity-60">
                    {isEvo ? 'HYBRID LAMINATE' : '100% MAGNETIC STEEL'}
                  </span>
                  {matStyle && (
                    <div
                      className="h-3.5 w-1/2 rounded-full border border-white/15 flex items-center justify-center"
                      style={{ background: matStyle.background }}
                    >
                      <span className="text-[8px] font-mono-spec text-white/80 tracking-wider uppercase truncate px-2">
                        FluxPad™
                      </span>
                    </div>
                  )}
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-black/70 text-[9px] led-readout text-rose-400">
                    {isMono ? '735' : clampedMm}
                  </span>
                </div>
                {hasLWing && (
                  <div className="absolute -right-5 top-0 h-8 w-10 rounded-r-md bg-rose-500/25 border border-rose-400/50 flex items-center justify-center text-[8px] font-mono-spec text-rose-200">
                    +L
                  </div>
                )}
              </div>
            </div>

            {/* Dual Motorized Legs + Suspended PC + Headphone Hook + Sheath */}
            <div
              className="relative flex justify-between items-start transition-all duration-300 px-4"
              style={{
                width: `${Math.max(58, widthPct - 10)}%`,
                height: `${94 + Math.round(liftPx * 0.65)}px`,
              }}
            >
              {/* Left Leg Column (Single-Cable Power Column) */}
              <div className="relative h-full flex flex-col items-center">
                <div className={`w-6 sm:w-7 h-full rounded-b border-x ${legCls} flex items-center justify-center`}>
                  {!isMono && (
                    <div className="w-0.5 h-4/5 bg-amber-400/60 rounded-full" title="Internal Power Column" />
                  )}
                </div>
                {hasHook && (
                  <div className="absolute -right-6 top-1.5 px-1.5 py-1 rounded-lg bg-black/70 border border-white/15 text-slate-200" title="MagHook™">
                    <Headphones className="w-3.5 h-3.5" />
                  </div>
                )}
                <div className={`w-16 sm:w-20 h-2.5 rounded-full ${legCls} border-t border-white/15`} />
              </div>

              {/* Center subtle label */}
              <div className="self-center text-center hidden sm:block">
                <div className="text-[10px] font-mono-spec text-slate-500 uppercase tracking-widest">
                  {activeDeskVar?.dimensionsMetric}
                </div>
                {hasMagLink && (
                  <div className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-[10px] text-emerald-300">
                    MagLink™ Routed
                  </div>
                )}
              </div>

              {/* Right Leg Column + VaultMount PC Tower */}
              <div className="relative h-full flex flex-col items-center">
                {hasPcMount && (
                  <div className="absolute -left-14 top-1.5 w-12 h-[72px] rounded-lg bg-gradient-to-b from-[#1D222B] to-[#0E1117] border border-white/20 shadow-2xl flex flex-col items-center justify-between p-1.5">
                    <span className="w-full h-1 rounded-full bg-rose-500/70" />
                    <span className="text-[7px] font-mono-spec text-slate-400 text-center leading-tight">PC<br />MOUNT</span>
                    <span className="w-3 h-3 rounded-full border border-white/20" />
                  </div>
                )}
                <div className={`w-6 sm:w-7 h-full rounded-b border-x ${legCls} flex items-center justify-center`}>
                  {hasMagLink && <div className="w-2 h-3/4 rounded-full bg-rose-500/25 border border-rose-400/30" />}
                </div>
                <div className={`w-16 sm:w-20 h-2.5 rounded-full ${legCls} border-t border-white/15`} />
              </div>
            </div>

            {/* Optional GlideShield Hard-Floor Mat */}
            <div
              className={`h-2 rounded-full transition-all duration-300 ${
                hasFloorMat
                  ? 'w-[74%] bg-[#20242E] border border-white/15 shadow-inner'
                  : 'w-[86%] bg-white/10'
              }`}
            />
          </div>

          {/* Bottom Spec Strip inside Stage */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 border-t border-white/10 pt-3">
            <div className="flex flex-wrap items-center gap-3">
              {!isMono && (
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-500">Test Height:</span>
                  {[
                    [735, '1'],
                    [950, '2'],
                    [1120, '3'],
                  ].map(([mm, preset]) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => onUpdateSetup({ heightMm: Number(mm) })}
                      className={`w-6 h-6 rounded-full font-mono-spec text-[10px] font-bold cursor-pointer transition ${
                        Math.abs(clampedMm - Number(mm)) < 25
                          ? 'bg-[#E11D48] text-white'
                          : 'bg-white/10 text-slate-300 hover:bg-white/20'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              )}
              {hasSpeakers && <span className="inline-flex items-center gap-1 text-slate-300"><Speaker className="w-3 h-3" /> Speakers</span>}
            </div>
            <div className="flex items-center gap-3 font-mono-spec">
              <span>{totalWeightKg.toFixed(1)} kg</span>
              {bundleSavingsInr > 0 && (
                <span className="text-emerald-400 font-semibold">
                  Saving ₹{bundleSavingsInr.toLocaleString('en-IN')}
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
