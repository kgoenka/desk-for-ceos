# Desk for CEOs — Executive Workspace Architecture & 3D Configurator OS

**Desk for CEOs** (*The Jaipur Karkhana*, Sitapura Industrial Precinct, Jaipur) is an Indian executive workspace house focused exclusively on **Executive Desks**, **Desk-Integrated Instruments**, and **Climate-Tuned Executive & Counsel Chairs**.

## 4-Pillar Product Collection & Real-Time 3D PBR Configurators

1. **01 · Chatush (`/product/chatush`)** — Reconfigurable `350 × 350 × 42 mm` interlocking modular desk grid (`Solo 6-Tile`, `CEO 8-Tile`, `Counsel 12-Tile`, `L-Command 12-Tile`) with click-per-tile functional & material customization and **Exploded X-Ray Joinery** exposing Jamnagar C36000 solid brass M6 couplers and Jindal SS316L alignment dowels.
2. **02 · Sthapatya (`/product/sthapatya`)** — Continuous-slab monolith desk parameterized to the centimeter (`110–220 cm × 60–95 cm`) with world-space UV-compensated wood grain, Kerala black coir cable trough, Vriksha branching CP Teak/Steel legs or animated Dual-Stage `2 × 800N` Sit-Stand actuators (`65–125 cm`), and clickable brass micro-kinematics.
3. **03 · Upakarana (`/product/upakarana`)** — Dual-mode 3D Macro Module CAD Turntable (inspecting all 8 functional tiles including `Vidyut` BIS IS:1293 230V + Dual 100W GaN rotary brass puck and `Urja` sub-surface milled Makrana marble 15W Qi2 charger) and Full Desktop Cockpit Builder (`Aasana` Kanpur saddle-leather blotter, `Setu` CRI 97+ dimmable task-light riser, `Bahu` monitor arms, `Gupti` lockable drawer, `Jhula` Kala-cotton cable hammock).
4. **04 · Simhasana (`/product/simhasana`)** — Three sculpted executive seating silhouettes (`Apex` High-Back Command, `Vayu` alpha-perforated Malabar Woven-Cane & steam-bent Teak Task, `Sabha` Counsel Armchair) with live `90°–132°` synchronized knee-tilt kinematics and desk-bevel armrest clearance preview.

## Live Google Drive CMS & Website Admin Panel (`/admin`)

- **Live Google Drive CMS**: All website copy, specifications, FAQs, and starting INR prices are synchronized from **`Workbench / Desk for CEOs / Desk for CEOs Content`**.
- **8-Tab Website Admin Panel (`/admin`)**:
  1. **Drive CMS Doc Sync** (1-Click Google OAuth private Doc pull + automatic 60-second export refresh + live `[SECTION]` editor)
  2. **Theme Palette, Typography & Storefront Flags**
  3. **Catalog & INR / HSN Pricing Manager**
  4. **Payment Gateway Manager** (Razorpay India Test/Live HMAC-SHA256 checkout & webhooks, Stripe, Corporate NEFT/RTGS Proforma)
  5. **Zoho Books / Zoho Invoice GST Integration** (HSN `940330` & `940130`, Rajasthan `CGST 9% + SGST 9%` vs Inter-State `IGST 18%`)
  6. **Omnichannel Notifications Manager** (Email via Resend API, WhatsApp Business Cloud API, SMS via MSG91 DLT + dynamic template editor & dispatch logs)
  7. **SEO, JSON-LD Schema & Dynamic `/sitemap.xml` + `/robots.txt` Manager**
  8. **Orders CRM, Karkhana Production Pipeline, Bespoke Briefs & Admin Team Access**

## Development & Deployment

```bash
bun install
bun run typecheck
bun run build
PORT=8080 node server/index.mjs
```

See [DEPLOYMENT.md](./DEPLOYMENT.md) for one-command Google Cloud Run deployment (`./deploy.sh`) and custom domain mapping.
