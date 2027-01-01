import React from 'react';
import { Link } from 'react-router-dom';
import { Check, Minus } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { useSetupStore } from '../store/useSetupStore';
import { formatInr } from '../data/vantageTypes';
import { SeoHead } from '../components/SeoHead';

export const CompareDesksPage: React.FC = () => {
  const { products, productsById } = useSite();
  const { includeGst, openProductDetail } = useSetupStore();

  const apex = productsById['vantage-apex-pro'];
  const evo = productsById['vantage-core-evo'];
  const mono = productsById['vantage-mono-metal'];
  const addons = products.filter(
    (p) => p.active && (p.type === 'accessory' || p.id === 'fluxpad-obsidian-leatherette')
  );

  const specRows: Array<{ label: string; apex: string; evo: string; mono: string }> = [
    { label: 'Starting Price', apex: formatInr(apex?.basePriceInr || 58900, includeGst), evo: formatInr(evo?.basePriceInr || 49900, includeGst), mono: formatInr(mono?.basePriceInr || 39900, includeGst) },
    { label: 'Height Adjustment', apex: '650 – 1,250 mm (Electric)', evo: '720 – 1,170 mm (Electric)', mono: '735 mm Fixed (+20 mm level)' },
    { label: 'Single-Cable Power Column™', apex: 'Yes (Integrated Left Leg)', evo: 'Yes (Integrated Left Leg)', mono: 'External Drop-in Strip' },
    { label: 'Available Sizes', apex: 'Compact · Regular · XL · XXL', evo: 'Regular · XL', mono: 'Regular (1500 mm)' },
    { label: 'Chassis Colors', apex: 'Stealth Black · Pure White', evo: 'Stealth Black Only', mono: 'Stealth Black Only' },
    { label: 'Desktop Surface', apex: '100% Full-Metal Magnetic', evo: 'Hybrid Laminate + Mag Zones', mono: '100% Full-Metal Magnetic' },
    { label: 'Cable Tray Design', apex: 'Full-Length Rear Hinged', evo: 'Under-Slung Wide Cavity', mono: 'Full-Length Rear Hinged' },
    { label: 'Max Load Capacity', apex: '120 kg (265 lbs)', evo: '100 kg (220 lbs)', mono: '100 kg (220 lbs)' },
    { label: 'L-Wing™ Corner Extension', apex: 'Not supported', evo: 'Not supported', mono: 'Yes (+1.5m Left/Right)' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-14">
      <SeoHead />
      <div className="space-y-3 border-b border-white/10 pb-8">
        <div className="text-xs font-mono-spec uppercase tracking-[0.22em] text-rose-400">
          Side-by-Side Specs
        </div>
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-white">
          Compare VANTAGE Desks
        </h1>
        <p className="text-sm text-slate-400 max-w-2xl">
          Every model shares our architectural steel frame standard and modular ecosystem. Compare dimensions, power delivery, magnetic coverage, and accessory compatibility below.
        </p>
      </div>

      {/* Main Comparison Table */}
      <div className="rounded-3xl border border-white/10 bg-[#11151C] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-white/10 bg-[#0D1117]">
                <th className="py-5 px-5 text-slate-400 font-semibold w-1/4">Feature</th>
                <th className="py-5 px-5 font-display text-base font-bold text-white">
                  APEX Pro <span className="ml-1 px-2 py-0.5 rounded-full bg-[#E11D48] text-[9px] align-middle">FLAGSHIP</span>
                </th>
                <th className="py-5 px-5 font-display text-base font-bold text-white">CORE Evo</th>
                <th className="py-5 px-5 font-display text-base font-bold text-white">MONO Metal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8">
              {specRows.map((row) => (
                <tr key={row.label} className="hover:bg-white/3">
                  <td className="py-3.5 px-5 font-medium text-slate-300">{row.label}</td>
                  <td className="py-3.5 px-5 font-semibold text-white bg-[#E11D48]/5">{row.apex}</td>
                  <td className="py-3.5 px-5 text-slate-300">{row.evo}</td>
                  <td className="py-3.5 px-5 text-slate-300">{row.mono}</td>
                </tr>
              ))}
              <tr>
                <td className="py-5 px-5" />
                <td className="py-5 px-5 bg-[#E11D48]/5">
                  <Link to="/configure/vantage-apex-pro" className="inline-block px-5 py-2.5 rounded-full bg-[#E11D48] hover:bg-[#BE123C] text-white font-bold transition">
                    Configure APEX Pro →
                  </Link>
                </td>
                <td className="py-5 px-5">
                  <Link to="/configure/vantage-core-evo" className="inline-block px-5 py-2.5 rounded-full bg-white/10 text-white font-semibold hover:bg-white/20 transition">
                    Configure CORE Evo
                  </Link>
                </td>
                <td className="py-5 px-5">
                  <Link to="/configure/vantage-mono-metal" className="inline-block px-5 py-2.5 rounded-full bg-white/10 text-white font-semibold hover:bg-white/20 transition">
                    Configure MONO
                  </Link>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Accessory Compatibility Matrix */}
      <div className="space-y-4">
        <div className="space-y-1">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Add-On &amp; Ecosystem Compatibility Matrix
          </h2>
          <p className="text-xs text-slate-400">Click any module name to inspect specs, finish variants, and live stock.</p>
        </div>
        <div className="rounded-3xl border border-white/10 bg-[#11151C] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-white/10 bg-[#0D1117] text-slate-400">
                  <th className="py-3.5 px-5 font-semibold">Accessory / Mat</th>
                  <th className="py-3.5 px-4 text-center font-semibold">APEX Pro</th>
                  <th className="py-3.5 px-4 text-center font-semibold">CORE Evo</th>
                  <th className="py-3.5 px-4 text-center font-semibold">MONO Metal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8">
                {addons.map((a) => (
                  <tr key={a.id} className="hover:bg-white/4">
                    <td className="py-3 px-5">
                      <button
                        type="button"
                        onClick={() => openProductDetail(a.id)}
                        className="font-medium text-white hover:text-rose-300 text-left cursor-pointer transition"
                      >
                        {a.id === 'fluxpad-obsidian-leatherette'
                          ? 'FluxPad™ Magnetic Desk Mats (All 10 Editions)'
                          : a.name}
                      </button>
                    </td>
                    {['vantage-apex-pro', 'vantage-core-evo', 'vantage-mono-metal'].map((did) => (
                      <td key={did} className="py-3 px-4 text-center">
                        {a.compatibleDesks.includes(did) ? (
                          <Check className="w-4 h-4 text-emerald-400 mx-auto" />
                        ) : (
                          <Minus className="w-4 h-4 text-slate-600 mx-auto" />
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
