import { formatInr, type BrandConfig } from '../config/brand';

export interface TechSpecRow {
  label: string;
  value: string;
}

export interface ManualPdfConfig {
  brand: BrandConfig;
  productTitle: string;
  skuCode: string;
  hsn: '940330' | '940130';
  priceExclGstInr: number;
  specs: TechSpecRow[];
  assemblySteps: string[];
}

export function openPrintableTechnicalDatasheetPdf(cfg: ManualPdfConfig): void {
  const gst18 = Math.round(cfg.priceExclGstInr * 0.18);
  const totalIncl = cfg.priceExclGstInr + gst18;
  const win = window.open('', '_blank', 'width=960,height=1100');
  if (!win) return;

  const specRowsHtml = cfg.specs
    .map(
      (r) => `
      <tr>
        <td style="padding:8px 12px;border:1px solid #d5cec2;font-weight:600;width:38%;background:#f8f5ee;">${r.label}</td>
        <td style="padding:8px 12px;border:1px solid #d5cec2;font-family:'JetBrains Mono',monospace;font-size:12px;">${r.value}</td>
      </tr>`
    )
    .join('');

  const stepsHtml = cfg.assemblySteps
    .map(
      (s, i) => `
      <li style="margin-bottom:8px;line-height:1.5;">
        <strong style="font-family:monospace;color:#8c682c;">STEP 0${i + 1}:</strong> ${s}
      </li>`
    )
    .join('');

  const html = `<!doctype html>
<html lang="en-IN">
<head>
  <meta charset="utf-8" />
  <title>${cfg.productTitle} — Technical Datasheet & Assembly Manual</title>
  <style>
    @page { size: A4; margin: 14mm; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #181614; margin: 0; padding: 24px; background: #fff; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #181614; padding-bottom: 14px; margin-bottom: 18px; }
    .title { font-family: Georgia, serif; font-size: 26px; margin: 2px 0; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; color: #5c564e; }
    table { width: 100%; border-collapse: collapse; font-size: 12.5px; margin-bottom: 20px; }
    .box { border: 1px solid #9e7b42; background: #faf8f3; padding: 14px 16px; margin-bottom: 18px; }
    @media print { .no-print { display: none !important; } body { padding: 0; } }
  </style>
</head>
<body>
  <div class="no-print" style="margin-bottom:16px;display:flex;justify-content:space-between;align-items:center;background:#181614;color:#faf8f3;padding:10px 16px;">
    <span class="mono" style="color:#faf8f3;">A4 ENGINEERING DATASHEET &amp; JAMNAGAR BRASS ASSEMBLY MANUAL</span>
    <button onclick="window.print()" style="background:#9e7b42;color:#fff;border:0;padding:8px 16px;cursor:pointer;font-family:monospace;text-transform:uppercase;">Print / Save as PDF</button>
  </div>

  <div class="header">
    <div>
      <div class="mono" style="color:#9e7b42;text-transform:uppercase;">${cfg.brand.brandName} · ${cfg.brand.workshopName}</div>
      <div class="title">${cfg.productTitle}</div>
      <div class="mono">SKU: ${cfg.skuCode} · HSN ${cfg.hsn} · Generated ${new Date().toLocaleDateString('en-IN')}</div>
    </div>
    <div style="text-align:right;" class="mono">
      <div><strong>${cfg.brand.legalFooter.entity}</strong></div>
      <div>GSTIN: ${cfg.brand.legalFooter.gstin}</div>
      <div>Sitapura Industrial Precinct, Jaipur 302022</div>
      <div>${cfg.brand.conciergePhone}</div>
    </div>
  </div>

  <div class="box">
    <div class="mono" style="text-transform:uppercase;color:#8c682c;margin-bottom:4px;">Configured B2B INR &amp; 18% GST Input Tax Credit Schedule</div>
    <div style="display:flex;justify-content:space-between;font-family:monospace;font-size:13px;">
      <span>Taxable Value: <strong>${formatInr(cfg.priceExclGstInr)}</strong></span>
      <span>18% GST (HSN ${cfg.hsn}): <strong>${formatInr(gst18)}</strong></span>
      <span>Total Incl. GST: <strong>${formatInr(totalIncl)}</strong></span>
    </div>
  </div>

  <h3 style="font-family:Georgia,serif;font-size:18px;margin:12px 0 8px;">1. Two-Column Physical &amp; Architectural Specification Matrix</h3>
  <table>${specRowsHtml}</table>

  <h3 style="font-family:Georgia,serif;font-size:18px;margin:14px 0 8px;">2. White-Glove Cabin Assembly &amp; Torque Protocol</h3>
  <ol style="padding-left:18px;font-size:12.5px;">${stepsHtml}</ol>

  <div style="margin-top:22px;padding-top:10px;border-top:1px solid #d5cec2;display:flex;justify-content:space-between;" class="mono">
    <span>±0.15 mm 5-Axis CNC Inspection Passed · Zero-VOC Coorg Beeswax Finish</span>
    <span>${cfg.brand.conciergeEmail}</span>
  </div>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
}
