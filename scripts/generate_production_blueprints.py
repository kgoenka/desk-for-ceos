#!/usr/bin/env python3
"""
VANTAGE Modular Desk System — Production CAD, Complete BOQ & Blueprint Generator
Revision: 1.0 (Production Release)
Units: Millimeters (mm), Kilograms (kg), Newtons (N), Megapascals (MPa)
Projection: ISO Third-Angle Orthographic (explicitly labeled on every title block)

Generates:
  1. Automated Mechanical, Carpentry & Ergonomic Verification Report (strict assertions)
  2. 9 Precision-Scaled Vector Engineering Sheets (7 Orthographic Blueprints + 2 Complete BOQ Sheets)
  3. 9 Individual A3 Landscape Vector PDFs + 1 Combined 9-Sheet Production Dossier PDF
  4. 6 True 1:1 Millimeter AutoCAD/CNC DXF R12 CAD Files (multi-layer)
  5. Complete Per-Build Bill of Quantities (BOQ) CSVs — from Base Desk up to Fully Fitted Desk (All 4 Models + Finish Modifiers)
  6. Machine-Verifiable Parametric Engineering Specification & BOQ JSON (for AI & Engineer Auditing)
  7. One-Click Complete Production Package (.zip) + Public Front-End Preview SVGs ("For the Geeks")
"""

import csv
import json
import shutil
import subprocess
import zipfile
from pathlib import Path
from typing import List, Dict, Tuple, Any

ROOT = Path("/home/antigravity")
OUT_DIR = ROOT / "production_blueprints"
PUBLIC_BP_DIR = ROOT / "public" / "blueprints"
SVG_DIR = OUT_DIR / "svg"
PDF_DIR = OUT_DIR / "pdf"
DXF_DIR = OUT_DIR / "dxf"
BOQ_DIR = OUT_DIR / "boq"
SPEC_DIR = OUT_DIR / "spec"
HTML_TMP = OUT_DIR / "_html_tmp"

for d in [OUT_DIR, PUBLIC_BP_DIR, SVG_DIR, PDF_DIR, DXF_DIR, BOQ_DIR, SPEC_DIR, HTML_TMP]:
    d.mkdir(parents=True, exist_ok=True)

SPEC_REV = "REV 1.0 — PRODUCTION RELEASE"
SPEC_DATE = "2027-01-01"
TOTAL_SHEETS = 9

# ==============================================================================
# 1. SINGLE SOURCE OF TRUTH — PARAMETRIC MECHANICAL & CARPENTRY SPECIFICATION
# ==============================================================================

VERTICAL_STACK = {
    "foot_and_glide_mm": 30.0,           # 20 mm steel foot base + 10 mm M10 leveling pad
    "column_retracted_mm": 555.0,        # 3-stage inverted telescoping steel column (70/65/60 mm)
    "column_stroke_mm": 600.0,           # Precision brushless spindle stroke
    "column_tube_length_mm": 490.0,      # Each of 3 telescoping tubes = 490 mm
    "column_motor_head_mm": 65.0,        # Top integrated gearbox housing
    "modular_rail_height_mm": 35.0,      # 45 W x 35 H x 3.0 mm cold-rolled steel captive C-rail
    "desktop_nominal_mm": 30.0,          # 30 mm solid timber/bamboo/Fenix; 24 mm stone + 6 mm pad = 30 mm
    "min_desk_height_mm": 650.0,
    "max_desk_height_mm": 1250.0,
    "seated_ref_height_mm": 740.0,
}

RAIL_SYSTEM = {
    "material": "Cold-Rolled Structural Steel IS 2062 E250 / EN 10025 S355",
    "finish": "Matte Obsidian Micro-Textured Epoxy-Polyester Powder Coat (70-90 micron)",
    "profile_width_mm": 45.0,
    "profile_height_mm": 35.0,
    "wall_thickness_mm": 3.0,
    "bottom_slot_throat_mm": 15.0,
    "top_flange_slot_size_mm": [7.0, 18.0],
    "index_detent_pitch_mm": 50.0,
    "rail_center_pitch_mm": 365.0,
    "clear_bay_between_rails_mm": 320.0,
    "front_overhang_std_mm": 75.0,
    "rear_tray_depth_mm": 115.0,
    "rear_tray_height_mm": 105.0,
    "rgb_bar_depth_mm": 15.0,
    "monitor_clamp_max_depth_mm": 75.0,
    "brass_insert_spec": "M6 x 15 mm Hex-Drive Brass Insert (OD 10.0 mm, Pre-drill Ø8.8 mm x 17.0 mm blind)",
    "wood_cover_above_insert_mm": 13.0,
    "mounting_fastener": "M6 x 20 mm SS304 Pan-Head + Ø18x1.5 mm EPDM-Backed Steel Fender Washer (4.5 N·m)",
    "quick_release_knob": "2x Front Knurled M8x25 mm Anodized Thumbwheel (Ø36 mm) + Ø8 mm Spring Index Plunger + Rear Captive Steel J-Hook",
    "elastic_modulus_mpa": 210000.0,
    "yield_strength_mpa": 250.0,
    "rail_ixx_single_mm4": 70000.0,
}

ADDONS = {
    "cpu_rack": {
        "sku": "MOD-CPU-BLK",
        "name": "Under-Desk CPU Rack",
        "mount_type": "Twin-Rail Quick-Release Bridge Carrier (Zero Wood Drilling)",
        "bridge_depth_mm": 395.0,
        "carrier_stack_mm": 7.0,
        "width_min_mm": 120.0,
        "width_max_mm": 240.0,
        "outer_width_max_mm": 260.0,
        "height_min_mm": 300.0,
        "height_max_mm": 540.0,
        "rated_load_kg": 25.0,
        "material": "2.5 mm CRCA Steel + 3 mm Silicone Anti-Vibration Pads",
        "weight_kg": 4.4,
    },
    "file_rack": {
        "sku": "MOD-FILE-BLK",
        "name": "Under-Desk File & Document Rack",
        "mount_type": "Identical Twin-Rail Quick-Release Bridge Carrier as CPU Rack",
        "bridge_depth_mm": 395.0,
        "carrier_stack_mm": 5.0,
        "outer_width_mm": 260.0,
        "outer_depth_mm": 366.0,
        "inner_depth_mm": 360.0,
        "height_mm": 310.0,
        "compartments": 3,
        "rated_load_kg": 15.0,
        "material": "2.0 mm Powder-Coated Steel + 3 mm Charcoal Acoustic Felt Base Liner",
        "weight_kg": 3.6,
    },
    "utility_drawer": {
        "sku": "MOD-DRW-BLK",
        "name": "Under-Desk Sliding Utility Drawer",
        "mount_type": "Twin-Rail Quick-Release Under-Hung Chassis (Zero Wood Drilling)",
        "outer_width_mm": 540.0,
        "outer_depth_mm": 310.0,
        "height_mm": 52.0,
        "slide_extension_mm": 220.0,
        "rated_load_kg": 8.0,
        "material": "1.5 mm Cold-Rolled Steel Tray + Ball-Bearing Slides + Removable Felt Mat",
        "weight_kg": 4.1,
    },
    "monitor_mount": {
        "sku": "MOD-MON-SINGLE / DUAL",
        "name": "Single & Dual Gas-Spring Monitor Mounts",
        "mount_type": "Rear Edge C-Clamp (15-55 mm top) or Optional Ø60 mm Grommet",
        "clamp_foot_depth_mm": 75.0,
        "vesa": "75x75 mm & 100x100 mm Quick-Release VESA Plate",
        "max_display": "Up to 34 in / 10 kg per arm",
        "material": "Die-Cast Anodized Aluminum Alloy + Sealed Gas Spring",
        "weight_kg_single": 3.4,
        "weight_kg_dual": 6.1,
    },
    "rgb_lighting": {
        "sku": "MOD-RGB-BAR",
        "name": "Diffused Ambient RGB Lighting",
        "mount_type": "Magnetic Snap-On Rear Cable-Tray Steel Channel (30° Wall Wash)",
        "length_mm": 1400.0,
        "profile_mm": [15.0, 14.0],
        "power": "5V / 2A USB-C (plugs directly into concealed cable tray power strip)",
        "modes": "2700K-6500K CRI>90 Architectural White + 16M RGBW Optical Silicone Diffuser",
        "weight_kg": 0.7,
    },
}

DESK_MODELS = [
    {
        "id": "std-regular",
        "sheet_code": "VNT-BP-01",
        "sku_prefix": "VNT-STD-REGULAR",
        "name": "VANTAGE Standard Desk — Regular",
        "shape": "standard",
        "width_mm": 1500.0,
        "depth_mm": 750.0,
        "thickness_mm": 30.0,
        "legs": 2,
        "rated_static_kg": 140.0,
        "rated_dynamic_kg": 120.0,
        "leg_col_size_mm": 70.0,
        "leg_x_centers_mm": [135.0, 1365.0],
        "leg_y_from_front_mm": 390.0,
        "foot_length_mm": 640.0,
        "foot_width_mm": 70.0,
        "front_rail_y_mm": [75.0, 120.0],
        "rear_rail_y_mm": [440.0, 485.0],
        "cable_tray_x_mm": [220.0, 1280.0],
        "cable_tray_y_mm": [485.0, 600.0],
        "rgb_y_mm": [600.0, 615.0],
        "c_channel_x_centers_mm": [420.0, 1080.0],
        "c_channel_length_mm": 500.0,
        "controller_x_mm": [1240.0, 1362.0],
        "controller_y_mm": [0.0, 28.0],
        "addon_zones": {
            "file_rack_x": [185.0, 445.0],
            "drawer_x": [480.0, 1020.0],
            "cpu_rack_x": [1055.0, 1315.0],
        },
        "weight_kg": 54.0,
        "power_supply_w": 300,
    },
    {
        "id": "std-xl",
        "sheet_code": "VNT-BP-02",
        "sku_prefix": "VNT-STD-XL",
        "name": "VANTAGE Standard Desk — Executive XL",
        "shape": "standard",
        "width_mm": 1800.0,
        "depth_mm": 800.0,
        "thickness_mm": 30.0,
        "legs": 2,
        "rated_static_kg": 140.0,
        "rated_dynamic_kg": 120.0,
        "leg_col_size_mm": 70.0,
        "leg_x_centers_mm": [135.0, 1665.0],
        "leg_y_from_front_mm": 415.0,
        "foot_length_mm": 680.0,
        "foot_width_mm": 70.0,
        "front_rail_y_mm": [75.0, 120.0],
        "rear_rail_y_mm": [440.0, 485.0],
        "cable_tray_x_mm": [220.0, 1580.0],
        "cable_tray_y_mm": [485.0, 600.0],
        "rgb_y_mm": [600.0, 615.0],
        "c_channel_x_centers_mm": [450.0, 900.0, 1350.0],
        "c_channel_length_mm": 540.0,
        "controller_x_mm": [1540.0, 1662.0],
        "controller_y_mm": [0.0, 28.0],
        "addon_zones": {
            "file_rack_x": [185.0, 445.0],
            "drawer_x": [630.0, 1170.0],
            "cpu_rack_x": [1355.0, 1615.0],
        },
        "weight_kg": 64.0,
        "power_supply_w": 300,
    },
    {
        "id": "lshape-studio",
        "sheet_code": "VNT-BP-03",
        "sku_prefix": "VNT-LSH-REGULAR",
        "name": "VANTAGE L-Shaped Desk — Studio L (Reversible)",
        "shape": "lshape",
        "main_width_mm": 1600.0,
        "main_depth_mm": 700.0,
        "return_width_mm": 600.0,
        "return_length_mm": 700.0,
        "total_depth_mm": 1400.0,
        "thickness_mm": 30.0,
        "legs": 3,
        "rated_static_kg": 160.0,
        "rated_dynamic_kg": 140.0,
        "leg_col_size_mm": 70.0,
        "leg_coords_xy_mm": [
            {"id": "L1 (Main Left)", "x": 135.0, "y": 315.0, "foot_axis": "Y", "foot_len": 600.0},
            {"id": "L2 (Rear Corner)", "x": 1465.0, "y": 315.0, "foot_axis": "X", "foot_len": 520.0},
            {"id": "L3 (Return End)", "x": 1310.0, "y": 1265.0, "foot_axis": "X", "foot_len": 540.0},
        ],
        "inner_corner_xy_mm": [1000.0, 700.0],
        "main_front_rail_y_mm": [580.0, 625.0],
        "main_rear_rail_y_mm": [215.0, 260.0],
        "main_cable_tray_y_mm": [100.0, 215.0],
        "main_rgb_y_mm": [85.0, 100.0],
        "ret_inner_rail_x_mm": [1060.0, 1105.0],
        "ret_outer_rail_x_mm": [1425.0, 1470.0],
        "ret_cable_tray_x_mm": [1470.0, 1525.0],
        "corner_gusset_mm": 300.0,
        "weight_kg": 78.0,
        "power_supply_w": 420,
    },
    {
        "id": "lshape-xl",
        "sheet_code": "VNT-BP-04",
        "sku_prefix": "VNT-LSH-XL",
        "name": "VANTAGE L-Shaped Desk — Executive L (Reversible)",
        "shape": "lshape",
        "main_width_mm": 1800.0,
        "main_depth_mm": 750.0,
        "return_width_mm": 650.0,
        "return_length_mm": 850.0,
        "total_depth_mm": 1600.0,
        "thickness_mm": 30.0,
        "legs": 3,
        "rated_static_kg": 160.0,
        "rated_dynamic_kg": 140.0,
        "leg_col_size_mm": 70.0,
        "leg_coords_xy_mm": [
            {"id": "L1 (Main Left)", "x": 135.0, "y": 340.0, "foot_axis": "Y", "foot_len": 640.0},
            {"id": "L2 (Rear Corner)", "x": 1665.0, "y": 340.0, "foot_axis": "X", "foot_len": 560.0},
            {"id": "L3 (Return End)", "x": 1485.0, "y": 1465.0, "foot_axis": "X", "foot_len": 580.0},
        ],
        "inner_corner_xy_mm": [1150.0, 750.0],
        "main_front_rail_y_mm": [630.0, 675.0],
        "main_rear_rail_y_mm": [265.0, 310.0],
        "main_cable_tray_y_mm": [150.0, 265.0],
        "main_rgb_y_mm": [135.0, 150.0],
        "ret_inner_rail_x_mm": [1225.0, 1270.0],
        "ret_outer_rail_x_mm": [1590.0, 1635.0],
        "ret_cable_tray_x_mm": [1635.0, 1705.0],
        "corner_gusset_mm": 320.0,
        "weight_kg": 88.0,
        "power_supply_w": 420,
    },
]

# ==============================================================================
# 2. COMPLETE BILL OF QUANTITIES (BOQ) ENGINE — BASE DESK UP TO FULLY FITTED
# ==============================================================================

def build_boq_catalog() -> Dict[str, Any]:
    """
    Generates complete, screw-accurate Bill of Quantities (BOQ) for EVERY desk model:
      - Stage 0: Base Desk Only
      - Stages +1..+5: Every Modular Add-On Kit (CPU Rack, File Rack, Utility Drawer, Single/Dual Monitor Arm, Diffused RGB)
      - Complete Build: Fully Fitted Desk (Base + All 5 Add-Ons with Dual Monitor Arm)
      - Finish Material Schedule: Exact slab, edge-band, adhesive, coating & C-channel modifiers across all 5 finishes
    """

    addon_kits = [
        {
            "stage": "+1 · CPU Rack",
            "sku": "MOD-CPU-BLK",
            "title": "Under-Desk CPU Rack (Quick-Release Rail, 25 kg)",
            "totalWeightKg": 4.4,
            "items": [
                {"code": "CPU-CAR-395", "trade": "Sheet Metal", "desc": "Universal Quick-Release Bridge Carrier Plate (Rear Captive J-Hook)", "spec": "3.0 mm CRCA · 260 × 395 mm · Matte Black PC", "unit": "nos", "qty": 1, "unitWtKg": 1.35},
                {"code": "CPU-SLD-240", "trade": "Sheet Metal", "desc": "Adjustable Width Top Slide Bar + 2× Telescopic Suspension Straps + Base Cradle", "spec": "2.5 mm CRCA · W 120–240 × H 300–540 mm", "unit": "set", "qty": 1, "unitWtKg": 2.45},
                {"code": "HDW-KNB-M8", "trade": "Hardware", "desc": "Ø36 mm Anodized Knurled M8×25 Hand-Knob + Captive Steel T-Shoe + Ø8 Index Pin", "spec": "Al 6061-T6 / SS304 / EN8 Steel", "unit": "set", "qty": 2, "unitWtKg": 0.14},
                {"code": "CPU-PAD-SIL", "trade": "Elastomer", "desc": "Silicone Anti-Scratch & Vibration Damping Pads (Rail + PC Contact Faces)", "spec": "3.0 mm Shore-60A Black Silicone", "unit": "nos", "qty": 6, "unitWtKg": 0.03},
                {"code": "HDW-THM-M6", "trade": "Hardware", "desc": "M6×16 mm Tool-Free Thumb-Lock Screws (Height/Width Adjustment)", "spec": "SS304 Black Oxide", "unit": "nos", "qty": 4, "unitWtKg": 0.035},
            ],
        },
        {
            "stage": "+2 · File Rack",
            "sku": "MOD-FILE-BLK",
            "title": "Under-Desk File & Document Rack (Identical Rail Mount, 15 kg)",
            "totalWeightKg": 3.6,
            "items": [
                {"code": "CPU-CAR-395", "trade": "Sheet Metal", "desc": "Universal Quick-Release Bridge Carrier Plate (Shared Tooling w/ CPU Rack)", "spec": "3.0 mm CRCA · 260 × 395 mm · Matte Black PC", "unit": "nos", "qty": 1, "unitWtKg": 1.35},
                {"code": "FIL-BSK-366", "trade": "Sheet Metal", "desc": "Welded 3-Slot Vertical Organizer U-Basket (360 mm Clear Internal Depth)", "spec": "2.0 mm CRCA · 260 W × 366 D × 310 H mm", "unit": "nos", "qty": 1, "unitWtKg": 1.45},
                {"code": "FIL-DIV-300", "trade": "Sheet Metal", "desc": "Removable Slotted Vertical Steel Dividers (Forms 3× 82 mm Compartments)", "spec": "1.5 mm CRCA · 355 × 280 mm", "unit": "nos", "qty": 2, "unitWtKg": 0.21},
                {"code": "FIL-FLT-360", "trade": "Soft Trim", "desc": "Die-Cut Charcoal Acoustic Felt Base Liner", "spec": "3.0 mm High-Density PET Felt · 256 × 360 mm", "unit": "nos", "qty": 1, "unitWtKg": 0.10},
                {"code": "HDW-KNB-M8", "trade": "Hardware", "desc": "Ø36 mm Anodized Knurled M8×25 Hand-Knob + Captive Steel T-Shoe + Ø8 Index Pin", "spec": "Al 6061-T6 / SS304 / EN8 Steel", "unit": "set", "qty": 2, "unitWtKg": 0.14},
            ],
        },
        {
            "stage": "+3 · Utility Drawer",
            "sku": "MOD-DRW-BLK",
            "title": "Under-Desk Sliding Utility Drawer (Ultra-Slim 52 mm, 8 kg)",
            "totalWeightKg": 4.1,
            "items": [
                {"code": "DRW-BRK-365", "trade": "Sheet Metal", "desc": "Quick-Release Under-Rail Hanging Brackets (365 mm Universal Pitch)", "spec": "3.0 mm CRCA · Left & Right Pair", "unit": "pair", "qty": 1, "unitWtKg": 0.90},
                {"code": "DRW-TRY-540", "trade": "Sheet Metal", "desc": "Folded Ultra-Slim Steel Drawer Box w/ Chamfered Finger Pull", "spec": "1.5 mm CRCA · 540 W × 310 D × 52 H mm", "unit": "nos", "qty": 1, "unitWtKg": 2.05},
                {"code": "DRW-SLD-220", "trade": "Hardware", "desc": "Full-Extension Telescopic Ball-Bearing Drawer Slides (220 mm Travel)", "spec": "Zinc-Plated Steel · 35 mm Compact Side-Mount", "unit": "pair", "qty": 1, "unitWtKg": 0.72},
                {"code": "DRW-FLT-530", "trade": "Soft Trim", "desc": "Removable Molded 3-Zone Charcoal Acoustic Felt Organizer Tray", "spec": "3.0 mm PET Felt · 530 × 300 mm", "unit": "nos", "qty": 1, "unitWtKg": 0.15},
                {"code": "HDW-KNB-M8", "trade": "Hardware", "desc": "Ø36 mm Anodized Knurled M8×25 Hand-Knob + Captive Steel T-Shoe", "spec": "Al 6061-T6 / SS304", "unit": "set", "qty": 2, "unitWtKg": 0.14},
            ],
        },
        {
            "stage": "+4 · Monitor Arms",
            "sku": "MOD-MON-DUAL",
            "title": "Gas-Spring Monitor Mounts (Dual Arm Shown; Single = 1 Arm / 3.4 kg)",
            "totalWeightKg": 6.1,
            "items": [
                {"code": "MON-CLM-75", "trade": "Cast Alloy", "desc": "Reinforced Rear Edge C-Clamp Base (15–55 mm Slab Grip, <=75 mm Foot Depth)", "spec": "ADC12 Die-Cast Aluminum + EVA Protection Pads", "unit": "nos", "qty": 1, "unitWtKg": 1.35},
                {"code": "MON-ARM-GS", "trade": "Cast Alloy", "desc": "Counterbalanced Gas-Spring Articulated Arm w/ Snap-In Internal Wire Covers", "spec": "Anodized Matte Black Al · 2–10 kg / Up to 34\"", "unit": "nos", "qty": 2, "unitWtKg": 2.15},
                {"code": "MON-VSA-100", "trade": "Hardware", "desc": "Quick-Release VESA 75×75 / 100×100 Head Plate + 8× M4×12 Thumbscrews + Hex Key", "spec": "2.5 mm CRCA Steel + SS304 Fasteners", "unit": "set", "qty": 2, "unitWtKg": 0.225},
            ],
        },
        {
            "stage": "+5 · Ambient RGB",
            "sku": "MOD-RGB-BAR",
            "title": "Diffused Ambient RGB Lighting (Magnetic Rear Track)",
            "totalWeightKg": 0.7,
            "items": [
                {"code": "RGB-TRK-1400", "trade": "Extrusion", "desc": "30° Angled Magnetic Aluminum Diffuser Channel (Snaps to Cable Tray Rear)", "spec": "Al 6063 + Neodymium Strip · 1400 × 15 × 14 mm", "unit": "nos", "qty": 1, "unitWtKg": 0.38},
                {"code": "RGB-COB-1400", "trade": "Electrical", "desc": "Dot-Free Milky Optical Silicone Diffuser + High-Density 2700K-6500K RGBW COB Strip", "spec": "5V DC / 10W · CRI > 90 · 1400 mm", "unit": "nos", "qty": 1, "unitWtKg": 0.18},
                {"code": "RGB-CTL-USBC", "trade": "Electrical", "desc": "Inline Rotary Dimmer + BLE/Wi-Fi Controller + 1.2 m Braided USB-C Lead", "spec": "5V / 2A USB-C Plug into Cable Tray Strip", "unit": "set", "qty": 1, "unitWtKg": 0.14},
            ],
        },
    ]

    finish_modifiers = [
        {
            "finishId": "walnut",
            "name": "American Black Walnut (30 mm Solid)",
            "slabSpec": "FAS Kiln-Dried North American Walnut, 65–95 mm full-length staves, 8–10% MC, D4 PVA",
            "coating": "2 Coats Rubio Monocoat / Osmo Matte Hardwax Oil (~0.12 L/m²)",
            "antiWarp": "2× (Regular) or 3× (XL / L-Main) Recessed 38×12×3 mm CRCA C-Channels + 10–15× extra M6 inserts",
            "datumPads": "None (30.0 mm native thickness)",
        },
        {
            "finishId": "bamboo",
            "name": "Natural Moso Bamboo (30 mm Compressed)",
            "slabSpec": "3-Ply Cross-Banded Carbonized Vertical-Grain High-Density Moso Bamboo (30 mm)",
            "coating": "3 Coats Low-VOC Waterborne Satin PU (~0.25 L/m²)",
            "antiWarp": "Not required (cross-banded 3-ply balanced core)",
            "datumPads": "None (30.0 mm native thickness)",
        },
        {
            "finishId": "oak",
            "name": "Smoked European Oak (30 mm Solid)",
            "slabSpec": "Quarter-Sawn European Oak, ammonia-fumed & wire-brushed staves, 8–10% MC",
            "coating": "2 Coats Zero-Gloss 5-Sheen Architectural Catalyzed Matte Lacquer",
            "antiWarp": "2× (Regular) or 3× (XL / L-Main) Recessed 38×12×3 mm CRCA C-Channels + 10–15× extra M6 inserts",
            "datumPads": "None (30.0 mm native thickness)",
        },
        {
            "finishId": "obsidian",
            "name": "Matte Obsidian Fenix NTM (30 mm Composite)",
            "slabSpec": "28.2 mm BB/BB Baltic Birch Core + 0.9 mm Fenix NTM Top + 0.9 mm Fenix Backing Balancer",
            "coating": "Zero-Line Laser-Welded Matte Black ABS Edgebanding (4.5–6.8 running m)",
            "antiWarp": "Balanced twin-face lamination (zero warp)",
            "datumPads": "None (30.0 mm native thickness)",
        },
        {
            "finishId": "stone",
            "name": "Matte Sintered Stone (24 mm + 6 mm Datum Pad)",
            "slabSpec": "12 mm Honed Sintered Mineral Slab bonded w/ Elastic MS-Polymer to 12 mm Marine Phenolic Birch Sub-Deck",
            "coating": "CNC Diamond-Honed 2 mm Micro-Bevel Edge (factory sealed non-porous)",
            "antiWarp": "Zero moisture movement (mineral slab)",
            "datumPads": "10–18× 6.0 mm EPDM-Faced Steel Datum Spacer Pads at rail mounts -> matches 30.0 mm top height!",
        },
    ]

    desk_boqs = []
    for m in DESK_MODELS:
        is_l = m["shape"] == "lshape"
        if not is_l:
            W, D = int(m["width_mm"]), int(m["depth_mm"])
            area_m2 = round((W * D) / 1e6, 3)
            perim_m = round(2 * (W + D) / 1000.0, 2)
            rail_len = W - 180
            tray_len = int(m["cable_tray_x_mm"][1] - m["cable_tray_x_mm"][0])
            c_qty = len(m["c_channel_x_centers_mm"])
            c_len = int(m["c_channel_length_mm"])
            foot_len = int(m["foot_length_mm"])
            slab_wt = 21.5 if W == 1500 else 28.0
            base_items = [
                {"code": f"TOP-STD-{W}", "trade": "Carpentry", "desc": f"Finished Desktop Slab ({W}×{D}×30 mm · 45°×4 mm front chamfer · CNC bored)", "spec": f"Area {area_m2} m² · Edge {perim_m} m · OLED pocket 122×28×18D", "unit": "nos", "qty": 1, "unitWtKg": slab_wt},
                {"code": f"FRM-CCH-{c_len}", "trade": "Carpentry/Steel", "desc": f"Recessed Anti-Warp Steel C-Channels (Solid Walnut & Oak tops only)", "spec": f"38×12×3.0 CRCA · L={c_len} mm · Flush 12.5 mm rout", "unit": "nos", "qty": c_qty, "unitWtKg": 0.95},
                {"code": f"FRM-RL-{rail_len}", "trade": "Sheet Metal", "desc": "Twin Modular Quick-Release Steel Under-Frame Rails (365.0 mm Pitch)", "spec": f"45W×35H×3.0 CRCA · L={rail_len} mm · 15 mm slot · Ø10 @ 50 mm", "unit": "nos", "qty": 2, "unitWtKg": round(rail_len * 0.0029, 2)},
                {"code": "FRM-WNG-500", "trade": "Sheet Metal", "desc": "Welded Gusseted Side Wing Brackets (Ties Front & Rear Rails to Columns)", "spec": "4.0 mm CRCA · 500 × 84 × 35 mm · Matte Black PC", "unit": "nos", "qty": 2, "unitWtKg": 1.85},
                {"code": f"FRM-TRY-{tray_len}", "trade": "Sheet Metal", "desc": "Concealed Hinged Steel Cable Tray (45° Drop-Access) + 2× Latch Hinges", "spec": f"1.5 mm CRCA · {tray_len} × 115 × 105 mm", "unit": "set", "qty": 1, "unitWtKg": round(tray_len * 0.0031, 2)},
                {"code": f"LFT-COL-2X", "trade": "Actuator", "desc": "3-Stage Inverted Telescoping Lifting Columns (70/65/60 mm · 600 mm Stroke)", "spec": "24V BLDC · Dual Hall Sync ±0.5 mm · POM Glides · 140 kg", "unit": "nos", "qty": 2, "unitWtKg": 7.60},
                {"code": f"LFT-FT-{foot_len}", "trade": "Sheet Metal", "desc": f"Heavy-Gauge Steel Base Feet ({foot_len}×70×20 mm) + 4× M10 Leveling Glides", "spec": "5.0 mm Welded Steel + Rubber Non-Slip Pads", "unit": "pair", "qty": 1, "unitWtKg": 4.40},
                {"code": "ELC-CTL-300W", "trade": "Electrical", "desc": "Dual-Channel 300W SMPS Control Box (3-Axis Gyro Anti-Collision, <0.1W Stby)", "spec": "100–240V AC -> 24V DC · PWM Soft-Start/Stop · 2× 1.2 m Leads", "unit": "set", "qty": 1, "unitWtKg": 1.15},
                {"code": "ELC-KPD-OLED", "trade": "Electrical", "desc": "Flush Edge-Mounted OLED Height Controller (0.1 cm Readout, 4 Presets, RJ45)", "spec": "122 × 28 × 18 mm Anodized Bezel + 1.4 m Data Cable", "unit": "nos", "qty": 1, "unitWtKg": 0.18},
                {"code": "ELC-PWR-SPN", "trade": "Electrical", "desc": "2.5 m IEC C13 Mains Cord + Magnetic Leg Cable Spine + 8× Clip-On Wire Clips", "spec": "Single Clean Cord Drop to Wall", "unit": "set", "qty": 1, "unitWtKg": 0.65},
                {"code": "HDW-INS-M6", "trade": "Fasteners", "desc": "Hex-Drive Brass Threaded Inserts + M6×20 SS304 + Ø18 EPDM Fender Washers", "spec": "10× Frame (Slotted Y-Move) + C-Channel Set (Ø8.8×17 Blind)", "unit": "set", "qty": 10 + c_qty * 5, "unitWtKg": 0.02},
                {"code": "HDW-BLT-M8", "trade": "Fasteners", "desc": "Grade 10.9 M8 Structural Knockdown Bolts (8 Col + 16 Rail + 8 Foot) + Washers", "spec": "Black Oxide ISO 4762 SHCS + Serrated Lock Washers", "unit": "nos", "qty": 32, "unitWtKg": 0.025},
                {"code": "PKG-BOX-2X", "trade": "Packaging", "desc": "Dual-Box Drop-Tested 7-Ply Corrugated Cartons + High-Density EPE Corner Foam", "spec": "Box 1: Desktop Slab · Box 2: Frame & Lift Kit", "unit": "set", "qty": 1, "unitWtKg": 0.0},
            ]
        else:
            MW, MD = int(m["main_width_mm"]), int(m["main_depth_mm"])
            RW, RL, TD = int(m["return_width_mm"]), int(m["return_length_mm"]), int(m["total_depth_mm"])
            area_m2 = round((MW * MD + RW * RL) / 1e6, 3)
            main_rail_l = MW - 180
            ret_rail_l = int(TD - 90 - m["main_rear_rail_y_mm"][1])
            main_tray_l = MW - 420
            ret_tray_l = RL - 180
            gusset = int(m["corner_gusset_mm"])
            slab_wt = 29.5 if MW == 1600 else 36.5
            base_items = [
                {"code": f"TOP-LSH-{MW}M", "trade": "Carpentry", "desc": f"Main Desktop Slab ({MW}×{MD}×30 mm · Mirror-Bored Both Ends for Reversible L)", "spec": f"Combined Area {area_m2} m² · OLED pocket 122×28×18D", "unit": "nos", "qty": 1, "unitWtKg": round(slab_wt * 0.72, 2)},
                {"code": f"TOP-LSH-{RL}R", "trade": "Carpentry", "desc": f"Return Wing Slab ({RL}×{RW}×30 mm · Precision 90° Butt Seam, NOT 45° Miter)", "spec": "Matched grain finish · 3× Zipbolt + 3× #20 Domino mortises", "unit": "nos", "qty": 1, "unitWtKg": round(slab_wt * 0.28, 2)},
                {"code": "HDW-ZIP-90", "trade": "Carpentry/Hdw", "desc": "90° Reversible Butt-Joint Kit: 3× Zipbolt UT 10.800 + 3× Domino + Steel Tie-Plate", "spec": "240×80×4 mm Slotted Tie-Plate + 6× ABS Mirror Hole Caps", "unit": "set", "qty": 1, "unitWtKg": 1.15},
                {"code": "FRM-CCH-500", "trade": "Carpentry/Steel", "desc": "Recessed Anti-Warp Steel C-Channels (Solid Walnut & Oak Main + Return)", "spec": "38×12×3.0 CRCA · 2× Main (500 mm) + 1× Return (420 mm)", "unit": "nos", "qty": 3, "unitWtKg": 0.90},
                {"code": f"FRM-RLM-{main_rail_l}", "trade": "Sheet Metal", "desc": "Main Wing Twin Modular Steel Rails (365.0 mm Pitch)", "spec": f"45W×35H×3.0 CRCA · L={main_rail_l} mm", "unit": "nos", "qty": 2, "unitWtKg": round(main_rail_l * 0.0029, 2)},
                {"code": f"FRM-RLR-{ret_rail_l}", "trade": "Sheet Metal", "desc": "Return Wing Twin Modular Steel Rails (Identical 365.0 mm Universal Pitch)", "spec": f"45W×35H×3.0 CRCA · L={ret_rail_l} mm (Fits CPU/File/Drawer)", "unit": "nos", "qty": 2, "unitWtKg": round(ret_rail_l * 0.0029, 2)},
                {"code": f"FRM-GUS-{gusset}", "trade": "Sheet Metal", "desc": f"90° Inner-Corner Cantilever Gusset ({gusset}×{gusset}×5.0 mm) + 3× Side Wings", "spec": "Eliminates inner-corner post for 180° knee swivel · L/R sym.", "unit": "set", "qty": 1, "unitWtKg": 7.60},
                {"code": f"FRM-TRL-{main_tray_l}", "trade": "Sheet Metal", "desc": f"Dual-Wing Concealed Steel Cable Trays (Main {main_tray_l} mm + Return {ret_tray_l} mm)", "spec": "1.5 mm CRCA · Hinged Drop Access · >=75 mm Rear Clamp Zone", "unit": "set", "qty": 1, "unitWtKg": 4.90},
                {"code": "LFT-COL-3X", "trade": "Actuator", "desc": "Triple 3-Stage Inverted Telescoping Lifting Columns (160 kg Synchronized)", "spec": "24V BLDC · Dual Hall Sync ±0.5 mm · POM Glides · 600 Stroke", "unit": "nos", "qty": 3, "unitWtKg": 7.60},
                {"code": "LFT-FT-3X", "trade": "Sheet Metal", "desc": "3× Steel Base Feet (L1 Main + L2 Corner + L3 Return) + 6× M10 Glides", "spec": "5.0 mm Welded Steel · Support Triangle Stability Verified", "unit": "set", "qty": 1, "unitWtKg": 6.20},
                {"code": "ELC-CTL-420W", "trade": "Electrical", "desc": "Triple-Channel 420W SMPS Control Box (M1/M2/M3 Sync + 3-Axis Gyro)", "spec": "Includes 2× 1.2 m Leads + 1× 2.2 m Leg-3 Braided Extension", "unit": "set", "qty": 1, "unitWtKg": 1.45},
                {"code": "ELC-KPD-OLED", "trade": "Electrical", "desc": "Flush Edge-Mounted OLED Keypad + 2.5 m AC Cord + Magnetic Leg Cable Spine", "spec": "122 × 28 × 18 mm · 4 Presets · Child Lock · 1 Wall Cord", "unit": "set", "qty": 1, "unitWtKg": 0.85},
                {"code": "HDW-INS-M6L", "trade": "Fasteners", "desc": "M6×15 Brass Inserts + M6×20 SS304 + Ø18 EPDM Washers (Frame + Tie-Plate + C-Ch)", "spec": "16–18 Frame + 6 Tie-Plate + 15 C-Channel (Ø8.8×17 Blind)", "unit": "set", "qty": 38, "unitWtKg": 0.02},
                {"code": "HDW-BLT-M8L", "trade": "Fasteners", "desc": "Grade 10.9 M8 Structural Bolts (12 Col + 24 Rail/Gusset + 12 Foot)", "spec": "Black Oxide ISO 4762 SHCS + Serrated Lock Washers", "unit": "nos", "qty": 48, "unitWtKg": 0.025},
                {"code": "PKG-BOX-3X", "trade": "Packaging", "desc": "Triple-Box Drop-Tested 7-Ply Cartons (Main Slab + Return Slab + 3-Leg Frame)", "spec": "High-Density EPE Corner Protectors", "unit": "set", "qty": 1, "unitWtKg": 0.0},
            ]

        base_net_wt = round(sum(it["qty"] * it["unitWtKg"] for it in base_items), 1)
        addons_wt = round(sum(k["totalWeightKg"] for k in addon_kits), 1)
        full_net_wt = round(base_net_wt + addons_wt, 1)

        # Build progressive step totals (Base -> +CPU -> +File -> +Drawer -> +Dual Arms -> +RGB = Fully Fitted)
        stages_summary = [
            {"stage": "0 · Base Desk Only", "addedItems": len(base_items), "cumNetWeightKg": base_net_wt, "ratedCapacityKg": m["rated_static_kg"], "remainingPayloadKg": round(m["rated_static_kg"] - 0.0, 1)},
        ]
        cum_wt = base_net_wt
        cum_addon_wt = 0.0
        for kit in addon_kits:
            cum_wt = round(cum_wt + kit["totalWeightKg"], 1)
            cum_addon_wt = round(cum_addon_wt + kit["totalWeightKg"], 1)
            stages_summary.append({
                "stage": kit["stage"],
                "sku": kit["sku"],
                "addedItems": len(kit["items"]),
                "cumNetWeightKg": cum_wt,
                "ratedCapacityKg": m["rated_static_kg"],
                "remainingPayloadKg": round(m["rated_static_kg"] - cum_addon_wt, 1),
            })

        desk_boqs.append({
            "modelId": m["id"],
            "sheetCode": m["sheet_code"],
            "skuPrefix": m["sku_prefix"],
            "name": m["name"],
            "shape": m["shape"],
            "dimensionsLabel": f"{int(m['width_mm'])} × {int(m['depth_mm'])} × 30 mm" if not is_l else f"{int(m['main_width_mm'])} × {int(m['total_depth_mm'])} × 30 mm",
            "baseItems": base_items,
            "baseNetWeightKg": base_net_wt,
            "fullyFittedNetWeightKg": full_net_wt,
            "addonKitsWeightKg": addons_wt,
            "progressiveBuildSummary": stages_summary,
        })

    return {
        "revision": SPEC_REV,
        "deskBoqs": desk_boqs,
        "addonKits": addon_kits,
        "finishModifiers": finish_modifiers,
    }


# ==============================================================================
# 3. AUTOMATED ENGINEERING & CARPENTRY VERIFICATION SUITE (STRICT ASSERTIONS)
# ==============================================================================

def point_in_triangle(px, py, ax, ay, bx, by, cx, cy) -> bool:
    def sign(p1x, p1y, p2x, p2y, p3x, p3y):
        return (p1x - p3x) * (p2y - p3y) - (p2x - p3x) * (p1y - p3y)
    d1 = sign(px, py, ax, ay, bx, by)
    d2 = sign(px, py, bx, by, cx, cy)
    d3 = sign(px, py, cx, cy, ax, ay)
    has_neg = (d1 < 0) or (d2 < 0) or (d3 < 0)
    has_pos = (d1 > 0) or (d2 > 0) or (d3 > 0)
    return not (has_neg and has_pos)


def run_engineering_audit() -> Dict[str, Any]:
    checks = []

    def record(code: str, title: str, formula: str, value: str, requirement: str, passed: bool):
        checks.append({
            "code": code,
            "title": title,
            "formula": formula,
            "measured": value,
            "requirement": requirement,
            "status": "PASS" if passed else "FAIL",
        })
        if not passed:
            raise AssertionError(f"ENGINEERING AUDIT FAILED [{code}] {title}: {value} vs {requirement}")

    min_h = (
        VERTICAL_STACK["foot_and_glide_mm"]
        + VERTICAL_STACK["column_retracted_mm"]
        + VERTICAL_STACK["modular_rail_height_mm"]
        + VERTICAL_STACK["desktop_nominal_mm"]
    )
    max_h = min_h + VERTICAL_STACK["column_stroke_mm"]
    record("CHK-01", "Vertical Height Stack-Up (Min & Max)", "30 + 555 + 35 + 30 = 650; + 600 = 1250", f"{min_h:.1f} mm – {max_h:.1f} mm", "Exact 650.0 – 1250.0 mm", abs(min_h - 650.0) < 0.01 and abs(max_h - 1250.0) < 0.01)

    ext_tube_span = (VERTICAL_STACK["column_retracted_mm"] + VERTICAL_STACK["column_stroke_mm"]) - VERTICAL_STACK["column_motor_head_mm"]
    overlap_per_joint = (3 * VERTICAL_STACK["column_tube_length_mm"] - ext_tube_span) / 2.0
    record("CHK-02", "Lift Column Tube Overlap at 1,250 mm Max Height", "(3×490 - 1090) / 2 joints", f"{overlap_per_joint:.1f} mm per joint", ">= 150.0 mm (BIFMA rigidity)", overlap_per_joint >= 150.0)

    wood_cover = VERTICAL_STACK["desktop_nominal_mm"] - 17.0
    record("CHK-03", "Solid Wood Blind-Hole Cover Above M6 Brass Inserts", "30.0 slab - 17.0 pre-drill", f"{wood_cover:.1f} mm solid cover", ">= 12.0 mm (zero dimpling)", wood_cover >= 12.0)

    underside_min = VERTICAL_STACK["min_desk_height_mm"] - VERTICAL_STACK["desktop_nominal_mm"]
    cpu_bottom = VERTICAL_STACK["modular_rail_height_mm"] + ADDONS["cpu_rack"]["carrier_stack_mm"] + ADDONS["cpu_rack"]["height_max_mm"]
    cpu_floor_gap = underside_min - cpu_bottom
    record("CHK-04", "Full-Tower CPU Rack Floor Clearance at 650 mm Min Height", "620 - (35 rail + 7 carrier + 540 tower)", f"{cpu_floor_gap:.1f} mm clear above floor", ">= 25.0 mm (zero floor crash)", cpu_floor_gap >= 25.0)

    drawer_drop = VERTICAL_STACK["modular_rail_height_mm"] + ADDONS["utility_drawer"]["height_mm"]
    knee_clear_740 = (VERTICAL_STACK["seated_ref_height_mm"] - VERTICAL_STACK["desktop_nominal_mm"]) - drawer_drop
    record("CHK-05", "Seated Knee Clearance Beneath Sliding Utility Drawer (740H)", "(740 - 30) - (35 rail + 52 drawer)", f"{knee_clear_740:.1f} mm clear height", ">= 600.0 mm (EN 527 min)", knee_clear_740 >= 600.0)

    file_fit = ADDONS["file_rack"]["inner_depth_mm"] >= 358.0 and ADDONS["file_rack"]["height_mm"] >= 305.0
    record("CHK-06", "Rail-Mounted File Rack Fit (A4 / Foolscap / 16\" Laptop)", "360 D × 310 H int vs 356×248 laptop", f"{ADDONS['file_rack']['inner_depth_mm']:.0f} × {ADDONS['file_rack']['height_mm']:.0f} mm int.", ">= 358 × 305 mm clear", file_fit)

    L_max = 1800.0 - 2 * 135.0 - 70.0
    W_newton = 140.0 * 9.81
    I_pair = 2.0 * RAIL_SYSTEM["rail_ixx_single_mm4"]
    E = RAIL_SYSTEM["elastic_modulus_mpa"]
    M_max = W_newton * L_max / 8.0
    sigma_max = M_max * (RAIL_SYSTEM["profile_height_mm"] / 2.0) / I_pair
    sf_yield = RAIL_SYSTEM["yield_strength_mpa"] / sigma_max
    deflection_mm = (5.0 * W_newton * (L_max ** 3)) / (384.0 * E * I_pair)
    limit_def = L_max / 360.0
    record("CHK-07", "Twin Steel Rail Yield Safety Factor (1800 XL @ 140 kg)", "σ = (W·L/8)·(h/2) / (2·I_xx)", f"σ = {sigma_max:.1f} MPa (SF = {sf_yield:.1f}×)", "Safety Factor >= 5.0×", sf_yield >= 5.0)
    record("CHK-08", "Twin Steel Rail Mid-Span Deflection (1800 XL @ 140 kg)", "δ = 5·W·L³ / (384·E·2·I_xx)", f"{deflection_mm:.2f} mm (L/{L_max/deflection_mm:.0f})", f"<= {limit_def:.2f} mm (BIFMA L/360)", deflection_mm <= limit_def)

    for m in [d for d in DESK_MODELS if d["shape"] == "standard"]:
        pitch = (sum(m["rear_rail_y_mm"]) / 2.0) - (sum(m["front_rail_y_mm"]) / 2.0)
        rear_clear = m["depth_mm"] - m["rgb_y_mm"][1]
        leg_l_inner = m["leg_x_centers_mm"][0] + m["leg_col_size_mm"] / 2.0
        leg_r_inner = m["leg_x_centers_mm"][1] - m["leg_col_size_mm"] / 2.0
        fz, dz, cz = m["addon_zones"]["file_rack_x"], m["addon_zones"]["drawer_x"], m["addon_zones"]["cpu_rack_x"]
        knee_w = cz[0] - fz[1]
        no_overlap = (leg_l_inner < fz[0]) and (fz[1] < dz[0]) and (dz[1] < cz[0]) and (cz[1] < leg_r_inner)
        record(f"CHK-{m['id'].upper()}-FIT", f"{m['name']}: Simultaneous Add-Ons, Pitch & Rear Clamp", f"Pitch={pitch:.1f}; KneeW={knee_w:.0f}; Clamp={rear_clear:.0f}", f"Pitch {pitch:.0f} · Knee {knee_w:.0f} · Clamp {rear_clear:.0f}", "Pitch=365, Knee>=600, Clamp>=75", abs(pitch - 365.0) < 0.01 and no_overlap and knee_w >= 600.0 and rear_clear >= 75.0)

    for m in [d for d in DESK_MODELS if d["shape"] == "lshape"]:
        total_d_check = m["main_depth_mm"] + m["return_length_mm"]
        main_pitch = (sum(m["main_front_rail_y_mm"]) / 2.0) - (sum(m["main_rear_rail_y_mm"]) / 2.0)
        ret_pitch = (sum(m["ret_outer_rail_x_mm"]) / 2.0) - (sum(m["ret_inner_rail_x_mm"]) / 2.0)
        main_rear_clamp = m["main_rgb_y_mm"][0]
        ret_outer_clamp = m["main_width_mm"] - m["ret_cable_tray_x_mm"][1]
        legs = m["leg_coords_xy_mm"]
        icx, icy = m["inner_corner_xy_mm"]
        stable = point_in_triangle(icx, icy, legs[0]["x"], legs[0]["y"], legs[1]["x"], legs[1]["y"], legs[2]["x"], legs[2]["y"])
        record(f"CHK-{m['id'].upper()}-LGEO", f"{m['name']}: Dual-Wing 365 Pitch & 3-Leg CG Stability", f"Total={total_d_check:.0f}; Pitch={main_pitch:.0f}/{ret_pitch:.0f}; Stable={stable}", f"Total {total_d_check:.0f} · Pitch 365/365 · Stable=True", f"Total={m['total_depth_mm']:.0f}, Clamp>=75, Stable", abs(total_d_check - m["total_depth_mm"]) < 0.01 and abs(main_pitch - 365.0) < 0.01 and abs(ret_pitch - 365.0) < 0.01 and main_rear_clamp >= 75.0 and ret_outer_clamp >= 75.0 and stable)

    return {"revision": SPEC_REV, "date": SPEC_DATE, "all_passed": all(c["status"] == "PASS" for c in checks), "total_checks": len(checks), "checks": checks}


# ==============================================================================
# 4. PRECISION CAD SVG ENGINE (ISO A3 LANDSCAPE 1680 x 1188 PX)
# ==============================================================================

SHEET_W = 1680.0
SHEET_H = 1188.0
C_BG = "#FFFFFF"
C_BORDER = "#0F172A"
C_OBJ = "#0F172A"
C_WOOD = "#F5EFE6"
C_WOOD_STROKE = "#7C4A22"
C_STEEL_DARK = "#334155"
C_DIM = "#1D4ED8"
C_CENTER = "#DC2626"
C_ZONE = "#ECFDF5"
C_ZONE_STROKE = "#047857"
C_AMBER = "#FEF3C7"
C_AMBER_STROKE = "#B45309"
C_MUTED = "#475569"
C_GRID = "#F1F5F9"


def esc(s: str) -> str:
    return str(s).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;")


class CadCanvas:
    def __init__(self, sheet_no: str, code: str, title: str, subtitle: str, scale_label: str):
        self.els: List[str] = []
        self.sheet_no = sheet_no
        self.code = code
        self.title = title
        self.subtitle = subtitle
        self.scale_label = scale_label

    def add(self, s: str):
        self.els.append(s)

    def rect(self, x, y, w, h, fill="none", stroke=C_OBJ, sw=1.6, dash="", rx=0):
        d = f' stroke-dasharray="{dash}"' if dash else ""
        r = f' rx="{rx}"' if rx else ""
        self.add(f'<rect x="{x:.2f}" y="{y:.2f}" width="{w:.2f}" height="{h:.2f}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{d}{r}/>')

    def line(self, x1, y1, x2, y2, stroke=C_OBJ, sw=1.4, dash=""):
        d = f' stroke-dasharray="{dash}"' if dash else ""
        self.add(f'<line x1="{x1:.2f}" y1="{y1:.2f}" x2="{x2:.2f}" y2="{y2:.2f}" stroke="{stroke}" stroke-width="{sw}"{d}/>')

    def circle(self, cx, cy, r, fill="none", stroke=C_OBJ, sw=1.2, dash=""):
        d = f' stroke-dasharray="{dash}"' if dash else ""
        self.add(f'<circle cx="{cx:.2f}" cy="{cy:.2f}" r="{r:.2f}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{d}/>')

    def polygon(self, pts: List[Tuple[float, float]], fill="none", stroke=C_OBJ, sw=1.6, dash=""):
        pstr = " ".join(f"{x:.2f},{y:.2f}" for x, y in pts)
        d = f' stroke-dasharray="{dash}"' if dash else ""
        self.add(f'<polygon points="{pstr}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{d}/>')

    def text(self, x, y, txt, size=12, fill=C_OBJ, weight="500", anchor="start", mono=False, rotate=0):
        fam = "'JetBrains Mono', 'DejaVu Sans Mono', monospace" if mono else "'Inter', 'DejaVu Sans', Arial, sans-serif"
        rot = f' transform="rotate({rotate} {x:.2f} {y:.2f})"' if rotate else ""
        self.add(f'<text x="{x:.2f}" y="{y:.2f}" font-family="{fam}" font-size="{size}" font-weight="{weight}" fill="{fill}" text-anchor="{anchor}"{rot}>{esc(txt)}</text>')

    def view_header(self, x, y, label: str, scale: str = ""):
        self.text(x, y, label.upper(), size=13, fill=C_BORDER, weight="700", mono=True)
        if scale:
            self.text(x, y + 16, scale, size=10.5, fill=C_MUTED, weight="500", mono=True)
        self.line(x, y + 22, x + 290, y + 22, stroke=C_DIM, sw=1.4)

    def dim_h(self, x1, x2, y_obj, y_dim, label: str, color=C_DIM):
        ext_dir = 1 if y_dim > y_obj else -1
        self.line(x1, y_obj + ext_dir * 4, x1, y_dim + ext_dir * 6, stroke=color, sw=0.85)
        self.line(x2, y_obj + ext_dir * 4, x2, y_dim + ext_dir * 6, stroke=color, sw=0.85)
        self.line(x1, y_dim, x2, y_dim, stroke=color, sw=1.05)
        self.polygon([(x1, y_dim), (x1 + 7, y_dim - 2.6), (x1 + 7, y_dim + 2.6)], fill=color, stroke="none")
        self.polygon([(x2, y_dim), (x2 - 7, y_dim - 2.6), (x2 - 7, y_dim + 2.6)], fill=color, stroke="none")
        mx = (x1 + x2) / 2.0
        bw = max(len(label) * 6.4 + 10, 34)
        self.rect(mx - bw / 2, y_dim - 9, bw, 15, fill=C_BG, stroke="none")
        self.text(mx, y_dim + 2.5, label, size=10.5, fill=color, weight="700", anchor="middle", mono=True)

    def dim_v(self, x_obj, x_dim, y1, y2, label: str, color=C_DIM):
        ext_dir = 1 if x_dim > x_obj else -1
        self.line(x_obj + ext_dir * 4, y1, x_dim + ext_dir * 6, y1, stroke=color, sw=0.85)
        self.line(x_obj + ext_dir * 4, y2, x_dim + ext_dir * 6, y2, stroke=color, sw=0.85)
        self.line(x_dim, y1, x_dim, y2, stroke=color, sw=1.05)
        self.polygon([(x_dim, y1), (x_dim - 2.6, y1 + 7), (x_dim + 2.6, y1 + 7)], fill=color, stroke="none")
        self.polygon([(x_dim, y2), (x_dim - 2.6, y2 - 7), (x_dim + 2.6, y2 - 7)], fill=color, stroke="none")
        my = (y1 + y2) / 2.0
        bh = max(len(label) * 6.4 + 10, 34)
        self.rect(x_dim - 8, my - bh / 2, 16, bh, fill=C_BG, stroke="none")
        self.text(x_dim + 3.5, my, label, size=10.5, fill=color, weight="700", anchor="middle", mono=True, rotate=-90)

    def callout(self, px, py, tx, ty, num: str, label: str, align="start", color=C_BORDER):
        self.circle(px, py, 2.5, fill=color, stroke="none")
        self.line(px, py, tx, ty, stroke=color, sw=0.95)
        self.circle(tx, ty, 10, fill=C_BG, stroke=color, sw=1.3)
        self.text(tx, ty + 3.5, num, size=9.5, fill=color, weight="700", anchor="middle", mono=True)
        ox = tx + 15 if align == "start" else tx - 15
        self.text(ox, ty + 3.5, label, size=10.5, fill=C_OBJ, weight="600", anchor=align)

    def note_box(self, x, y, w, title: str, lines: List[str]):
        line_h = 16.5
        h = 34 + len(lines) * line_h + 10
        self.rect(x, y, w, h, fill="#F8FAFC", stroke="#CBD5E1", sw=1.1, rx=4)
        self.rect(x, y, w, 24, fill="#0F172A", stroke="#0F172A", sw=1.0, rx=3)
        self.text(x + 12, y + 16, title.upper(), size=10.5, fill="#FFFFFF", weight="700", mono=True)
        cy = y + 40
        for ln in lines:
            self.text(x + 12, cy, ln, size=10.2, fill=C_OBJ, weight="500")
            cy += line_h
        return h

    def render(self) -> str:
        frame = [
            f'<rect x="0" y="0" width="{SHEET_W}" height="{SHEET_H}" fill="{C_BG}"/>',
            '<defs>'
            '<pattern id="cadgrid" width="24" height="24" patternUnits="userSpaceOnUse">'
            f'<path d="M 24 0 L 0 0 0 24" fill="none" stroke="{C_GRID}" stroke-width="0.7"/>'
            '</pattern>'
            '<pattern id="hatchSteel" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">'
            '<line x1="0" y1="0" x2="0" y2="8" stroke="#475569" stroke-width="1.2"/>'
            '</pattern>'
            '<pattern id="hatchWood" width="12" height="6" patternUnits="userSpaceOnUse">'
            '<path d="M0 3 Q6 1 12 3" fill="none" stroke="#B4845C" stroke-width="0.7" opacity="0.55"/>'
            '</pattern>'
            '</defs>',
            f'<rect x="28" y="28" width="{SHEET_W - 56}" height="{SHEET_H - 56}" fill="url(#cadgrid)" stroke="{C_BORDER}" stroke-width="2.2"/>',
            f'<rect x="18" y="18" width="{SHEET_W - 36}" height="{SHEET_H - 36}" fill="none" stroke="{C_BORDER}" stroke-width="0.9"/>',
        ]
        for i in range(1, 7):
            zx = 28 + (i - 0.5) * ((SHEET_W - 56) / 6)
            frame.append(f'<text x="{zx:.1f}" y="25.5" font-family="monospace" font-size="9" fill="{C_MUTED}" text-anchor="middle">{i}</text>')
            frame.append(f'<text x="{zx:.1f}" y="{SHEET_H - 20.5}" font-family="monospace" font-size="9" fill="{C_MUTED}" text-anchor="middle">{i}</text>')
        for j, ch in enumerate(["A", "B", "C", "D"]):
            zy = 28 + (j + 0.5) * ((SHEET_H - 56) / 4)
            frame.append(f'<text x="23" y="{zy:.1f}" font-family="monospace" font-size="9" fill="{C_MUTED}" text-anchor="middle">{ch}</text>')
            frame.append(f'<text x="{SHEET_W - 23}" y="{zy:.1f}" font-family="monospace" font-size="9" fill="{C_MUTED}" text-anchor="middle">{ch}</text>')

        tb_w, tb_h = 660, 108
        tb_x, tb_y = SHEET_W - 28 - tb_w, SHEET_H - 28 - tb_h
        frame.extend([
            f'<rect x="{tb_x}" y="{tb_y}" width="{tb_w}" height="{tb_h}" fill="#FFFFFF" stroke="{C_BORDER}" stroke-width="2.0"/>',
            f'<rect x="{tb_x}" y="{tb_y}" width="{tb_w}" height="26" fill="#0F172A"/>',
            f'<text x="{tb_x + 12}" y="{tb_y + 17}" font-family="monospace" font-size="11" font-weight="700" fill="#FFFFFF">VANTAGE ARCHITECTURAL WORKSPACES · PRODUCTION ENGINEERING DRAWING</text>',
            f'<line x1="{tb_x}" y1="{tb_y + 72}" x2="{tb_x + tb_w}" y2="{tb_y + 72}" stroke="{C_BORDER}" stroke-width="1.0"/>',
            f'<line x1="{tb_x + 480}" y1="{tb_y + 26}" x2="{tb_x + 480}" y2="{tb_y + tb_h}" stroke="{C_BORDER}" stroke-width="1.0"/>',
            f'<line x1="{tb_x + 220}" y1="{tb_y + 72}" x2="{tb_x + 220}" y2="{tb_y + tb_h}" stroke="{C_BORDER}" stroke-width="1.0"/>',
            f'<line x1="{tb_x + 580}" y1="{tb_y + 72}" x2="{tb_x + 580}" y2="{tb_y + tb_h}" stroke="{C_BORDER}" stroke-width="1.0"/>',
            f'<text x="{tb_x + 12}" y="{tb_y + 46}" font-family="sans-serif" font-size="11.5" font-weight="700" fill="{C_BORDER}">{esc(self.title[:66])}</text>',
            f'<text x="{tb_x + 12}" y="{tb_y + 63}" font-family="sans-serif" font-size="8.6" fill="{C_MUTED}">{esc(self.subtitle[:84])}</text>',
            f'<text x="{tb_x + 490}" y="{tb_y + 44}" font-family="monospace" font-size="9" fill="{C_MUTED}">DRAWING NO.</text>',
            f'<text x="{tb_x + 490}" y="{tb_y + 63}" font-family="monospace" font-size="13.5" font-weight="700" fill="{C_DIM}">{esc(self.code)}</text>',
            f'<text x="{tb_x + 12}" y="{tb_y + 85}" font-family="monospace" font-size="8.5" fill="{C_MUTED}">UNITS / TOLERANCE</text>',
            f'<text x="{tb_x + 12}" y="{tb_y + 100}" font-family="monospace" font-size="9.5" font-weight="700" fill="{C_BORDER}">MM · ISO 2768-m / WOOD ±0.5</text>',
            f'<text x="{tb_x + 230}" y="{tb_y + 85}" font-family="monospace" font-size="8.5" fill="{C_MUTED}">PROJECTION &amp; SCALE</text>',
            f'<text x="{tb_x + 230}" y="{tb_y + 100}" font-family="monospace" font-size="9.2" font-weight="700" fill="{C_BORDER}">3RD ANGLE · {esc(self.scale_label)}</text>',
            f'<text x="{tb_x + 490}" y="{tb_y + 85}" font-family="monospace" font-size="8.5" fill="{C_MUTED}">REV / DATE</text>',
            f'<text x="{tb_x + 490}" y="{tb_y + 100}" font-family="monospace" font-size="8.8" font-weight="700" fill="{C_BORDER}">R1.0 · {SPEC_DATE}</text>',
            f'<text x="{tb_x + 588}" y="{tb_y + 85}" font-family="monospace" font-size="8.5" fill="{C_MUTED}">SHEET</text>',
            f'<text x="{tb_x + 588}" y="{tb_y + 100}" font-family="monospace" font-size="10.5" font-weight="700" fill="{C_BORDER}">{self.sheet_no} / 0{TOTAL_SHEETS}</text>',
        ])
        return (
            f'<?xml version="1.0" encoding="UTF-8"?>\n'
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {SHEET_W:.0f} {SHEET_H:.0f}" '
            f'width="{SHEET_W:.0f}" height="{SHEET_H:.0f}">\n'
            + "\n".join(frame) + "\n" + "\n".join(self.els) + "\n</svg>\n"
        )


# ==============================================================================
# 5. BLUEPRINT SHEET GENERATORS (SHEETS 01–07 + BOQ SHEETS 08–09)
# ==============================================================================

def draw_standard_desk_sheet(model: Dict[str, Any], sheet_num: str) -> str:
    W, D = model["width_mm"], model["depth_mm"]
    c = CadCanvas(sheet_num, model["sheet_code"], f"{model['name']} ({int(W)} × {int(D)} × 30 mm)", "Underside Structural Frame, CNC Insert Grid, Elevations & Depth Section A-A", "1:5 / 1:6 (A3)")
    s1 = 0.45
    ox, oy = 110.0, 115.0
    def px(xmm): return ox + xmm * s1
    def py(ymm): return oy + (D - ymm) * s1

    c.view_header(ox, 62, f"VIEW A — TRANSPARENT TOP/UNDERSIDE FRAMING & CNC PLAN ({int(W)} × {int(D)} mm)", "Scale 1:5.5 · Front User Edge at Bottom")
    c.rect(px(0), py(D), W * s1, D * s1, fill=C_WOOD, stroke=C_WOOD_STROKE, sw=2.2, rx=2)
    c.rect(px(0), py(D), W * s1, D * s1, fill="url(#hatchWood)", stroke="none")
    c.rect(px(0), py(D), W * s1, (D - 615.0) * s1, fill=C_ZONE, stroke=C_ZONE_STROKE, sw=1.0, dash="5,3")
    c.text(px(W / 2), py(615.0 + (D - 615.0) / 2) + 4, f"REAR MONITOR CLAMP CLEAR ZONE ({int(D - 615)} mm clear >= 75 mm clamp)", size=9.5, fill=C_ZONE_STROKE, weight="700", anchor="middle", mono=True)
    tx0, tx1 = model["cable_tray_x_mm"]
    c.rect(px(tx0), py(615.0), (tx1 - tx0) * s1, 15.0 * s1, fill=C_AMBER, stroke=C_AMBER_STROKE, sw=1.2)
    c.rect(px(tx0), py(600.0), (tx1 - tx0) * s1, 115.0 * s1, fill="#E2E8F0", stroke=C_STEEL_DARK, sw=1.5)
    c.text(px(W / 2), py(542.5) + 4, f"CONCEALED HINGED STEEL CABLE TRAY ({int(tx1 - tx0)} × 115 × 105 mm)", size=9.5, fill=C_STEEL_DARK, weight="700", anchor="middle", mono=True)

    rail_x0, rail_x1 = 90.0, W - 90.0
    for ry0, ry1, rlbl in [
        (model["front_rail_y_mm"][0], model["front_rail_y_mm"][1], "FRONT MODULAR STEEL RAIL (45×35×3.0 CRCA · QUICK-RELEASE SLOT)"),
        (model["rear_rail_y_mm"][0], model["rear_rail_y_mm"][1], "REAR MODULAR STEEL RAIL (45×35×3.0 CRCA · 365 mm UNIVERSAL PITCH)"),
    ]:
        c.rect(px(rail_x0), py(ry1), (rail_x1 - rail_x0) * s1, (ry1 - ry0) * s1, fill="#CBD5E1", stroke=C_BORDER, sw=1.8)
        c.line(px(rail_x0 - 20), py((ry0 + ry1) / 2), px(rail_x1 + 20), py((ry0 + ry1) / 2), stroke=C_CENTER, sw=0.75, dash="8,4,2,4")
        c.text(px(W / 2), py((ry0 + ry1) / 2) + 3.5, rlbl, size=8.5, fill=C_BORDER, weight="700", anchor="middle", mono=True)

    for cx_mm in model["c_channel_x_centers_mm"]:
        c.rect(px(cx_mm - 19), py(555.0), 38.0 * s1, model["c_channel_length_mm"] * s1, fill="none", stroke="#92400E", sw=1.1, dash="4,3")

    for idx, lx in enumerate(model["leg_x_centers_mm"]):
        ly, fl = model["leg_y_from_front_mm"], model["foot_length_mm"]
        c.rect(px(lx - 35), py(ly + fl / 2), 70.0 * s1, fl * s1, fill="none", stroke=C_MUTED, sw=1.0, dash="6,4")
        c.rect(px(lx - 42), py(505.0), 84.0 * s1, 445.0 * s1, fill="#CBD5E1", stroke=C_BORDER, sw=1.5)
        c.rect(px(lx - 35), py(ly + 35), 70.0 * s1, 70.0 * s1, fill=C_STEEL_DARK, stroke=C_BORDER, sw=1.8)
        c.text(px(lx), py(ly) + 3.5, f"L{idx+1}", size=9.5, fill="#FFFFFF", weight="700", anchor="middle", mono=True)

    fz, dz, cz = model["addon_zones"]["file_rack_x"], model["addon_zones"]["drawer_x"], model["addon_zones"]["cpu_rack_x"]
    c.rect(px(fz[0]), py(436.0), (fz[1] - fz[0]) * s1, 312.0 * s1, fill="#EFF6FF", stroke="#1D4ED8", sw=1.4, dash="6,3")
    c.text(px((fz[0] + fz[1]) / 2), py(285.0) - 6, "FILE RACK ZONE", size=9, fill="#1D4ED8", weight="700", anchor="middle", mono=True)
    c.text(px((fz[0] + fz[1]) / 2), py(285.0) + 8, "260×366×310 mm", size=8.5, fill="#1D4ED8", weight="600", anchor="middle", mono=True)
    c.text(px((fz[0] + fz[1]) / 2), py(285.0) + 21, "(Rail Clamp)", size=8, fill=C_MUTED, anchor="middle", mono=True)

    c.rect(px(dz[0]), py(425.0), (dz[1] - dz[0]) * s1, 295.0 * s1, fill="#ECFDF5", stroke="#047857", sw=1.4, dash="6,3")
    c.text(px((dz[0] + dz[1]) / 2), py(280.0) - 10, "SLIDING UTILITY DRAWER", size=9.5, fill="#047857", weight="700", anchor="middle", mono=True)
    c.text(px((dz[0] + dz[1]) / 2), py(280.0) + 5, "540 × 310 × 52 mm (Under Rails)", size=8.5, fill="#047857", weight="600", anchor="middle", mono=True)
    c.text(px((dz[0] + dz[1]) / 2), py(280.0) + 19, f"CLEAR KNEE BAY = {int(cz[0] - fz[1])} mm W × 623 mm H", size=8.5, fill="#047857", weight="700", anchor="middle", mono=True)

    c.rect(px(cz[0]), py(436.0), (cz[1] - cz[0]) * s1, 312.0 * s1, fill="#FEF3C7", stroke="#B45309", sw=1.4, dash="6,3")
    c.text(px((cz[0] + cz[1]) / 2), py(285.0) - 6, "CPU RACK ZONE", size=9, fill="#B45309", weight="700", anchor="middle", mono=True)
    c.text(px((cz[0] + cz[1]) / 2), py(285.0) + 8, "260×395×540 max", size=8.5, fill="#B45309", weight="600", anchor="middle", mono=True)
    c.text(px((cz[0] + cz[1]) / 2), py(285.0) + 21, "(25 kg Rail Clamp)", size=8, fill=C_MUTED, anchor="middle", mono=True)

    kx0, kx1 = model["controller_x_mm"]
    c.rect(px(kx0), py(28.0), (kx1 - kx0) * s1, 28.0 * s1, fill="#0F172A", stroke=C_CENTER, sw=1.4)
    c.callout(px((kx0 + kx1) / 2), py(14.0), px(kx1) + 28, py(0) + 42, "1", "Flush OLED Keypad (122×28×18D)", color=C_CENTER)

    insert_xs = [135.0, 450.0, W / 2.0, W - 450.0, W - 135.0]
    for ix in insert_xs:
        for iy in [97.5, 462.5]:
            c.circle(px(ix), py(iy), 3.0, fill="#FFFFFF", stroke=C_CENTER, sw=1.1)
            c.circle(px(ix), py(iy), 1.0, fill=C_CENTER, stroke="none")

    sec_x = px(W * 0.56)
    c.line(sec_x, py(D) - 18, sec_x, py(0) + 20, stroke=C_CENTER, sw=1.5, dash="10,4,2,4")
    c.text(sec_x + 6, py(D) - 10, "A", size=12, fill=C_CENTER, weight="700", mono=True)
    c.text(sec_x + 6, py(0) + 18, "A", size=12, fill=C_CENTER, weight="700", mono=True)

    c.dim_h(px(0), px(W), py(D), py(D) - 30, f"{int(W)} mm OVERALL WIDTH")
    c.dim_h(px(model["leg_x_centers_mm"][0]), px(model["leg_x_centers_mm"][1]), py(0), py(0) + 28, f"{int(model['leg_x_centers_mm'][1] - model['leg_x_centers_mm'][0])} mm LEG C-TO-C")
    c.dim_h(px(fz[1]), px(cz[0]), py(0), py(0) + 56, f"{int(cz[0] - fz[1])} mm KNEE WIDTH CLEAR", color=C_ZONE_STROKE)
    c.dim_v(px(0), px(0) - 34, py(D), py(0), f"{int(D)} mm DEPTH")
    c.dim_v(px(W), px(W) + 34, py(462.5), py(97.5), "365 mm RAIL PITCH", color=C_CENTER)
    c.dim_v(px(W), px(W) + 66, py(D), py(615.0), f"{int(D - 615)} CLAMP", color=C_ZONE_STROKE)

    # View B: Front Elevation
    s2, ex, ey_floor = 0.36, 110.0, 1085.0
    def epx(xmm): return ex + xmm * s2
    def epy(z_f): return ey_floor - z_f * s2

    c.view_header(ex, 580, "VIEW B — FRONT ELEVATION (650–1,250 mm HYDRAULIC-SMOOTH TRAVEL & FLOOR CLEARANCES)", "Scale 1:6.5 · Showing Full-Height Standing Ghost + Lowest Seated Clearances")
    c.line(epx(-60), ey_floor, epx(W + 60), ey_floor, stroke=C_BORDER, sw=2.0)
    c.text(epx(W * 0.42), ey_floor + 14, "FINISHED FLOOR DATUM (Z = 0 mm)", size=9, fill=C_MUTED, weight="700", anchor="middle", mono=True)
    c.rect(epx(0), epy(1250.0), W * s2, 30.0 * s2, fill="none", stroke=C_MUTED, sw=1.1, dash="6,4")
    for lx in model["leg_x_centers_mm"]:
        c.rect(epx(lx - 30), epy(1220.0), 60.0 * s2, 600.0 * s2, fill="none", stroke=C_MUTED, sw=0.9, dash="5,4")
    c.text(epx(W / 2), epy(1250.0) - 8, "MAX STANDING HEIGHT = 1,250 mm (600 mm STROKE · 190 mm TUBE OVERLAP)", size=9.5, fill=C_MUTED, weight="700", anchor="middle", mono=True)

    c.rect(epx(0), epy(650.0), W * s2, 30.0 * s2, fill=C_WOOD, stroke=C_WOOD_STROKE, sw=1.8)
    c.rect(epx(90.0), epy(620.0), (W - 180.0) * s2, 35.0 * s2, fill="#CBD5E1", stroke=C_BORDER, sw=1.5)
    for lx in model["leg_x_centers_mm"]:
        c.rect(epx(lx - 42), epy(30.0), 84.0 * s2, 20.0 * s2, fill=C_STEEL_DARK, stroke=C_BORDER, sw=1.5)
        c.rect(epx(lx - 35), epy(585.0), 70.0 * s2, 195.0 * s2, fill="#475569", stroke=C_BORDER, sw=1.5)
        c.rect(epx(lx - 32.5), epy(390.0), 65.0 * s2, 185.0 * s2, fill="#64748B", stroke=C_BORDER, sw=1.4)
        c.rect(epx(lx - 30), epy(205.0), 60.0 * s2, 175.0 * s2, fill="#94A3B8", stroke=C_BORDER, sw=1.4)

    c.rect(epx(fz[0]), epy(580.0), (fz[1] - fz[0]) * s2, 310.0 * s2, fill="#EFF6FF", stroke="#1D4ED8", sw=1.4)
    c.text(epx((fz[0] + fz[1]) / 2), epy(425.0), "FILE RACK", size=8.5, fill="#1D4ED8", weight="700", anchor="middle", mono=True)
    c.text(epx((fz[0] + fz[1]) / 2), epy(400.0), "270 clear", size=8, fill="#1D4ED8", anchor="middle", mono=True)
    c.rect(epx(dz[0]), epy(585.0), (dz[1] - dz[0]) * s2, 52.0 * s2, fill="#ECFDF5", stroke="#047857", sw=1.4)
    c.text(epx((dz[0] + dz[1]) / 2), epy(556.0), "DRAWER (52 mm H)", size=8.5, fill="#047857", weight="700", anchor="middle", mono=True)
    c.rect(epx(cz[0]), epy(578.0), (cz[1] - cz[0]) * s2, 540.0 * s2, fill="#FEF3C7", stroke="#B45309", sw=1.4)
    c.text(epx((cz[0] + cz[1]) / 2), epy(315.0), "CPU RACK", size=8.5, fill="#B45309", weight="700", anchor="middle", mono=True)
    c.text(epx((cz[0] + cz[1]) / 2), epy(285.0), "(540 max)", size=8, fill="#B45309", anchor="middle", mono=True)

    c.dim_v(epx(0), epx(0) - 36, epy(1250.0), ey_floor, "1,250 mm MAX")
    c.dim_v(epx(0), epx(0) - 70, epy(650.0), ey_floor, "650 mm MIN")
    c.dim_v(epx(W), epx(W) + 34, epy(1250.0), epy(650.0), "600 mm STROKE", color=C_CENTER)
    c.dim_v(epx(cz[1]), epx(W) + 34, epy(38.0), ey_floor, "38 mm CLEAR", color=C_ZONE_STROKE)

    # View C: Depth Section A-A
    s3, sx, sy = 0.72, 1040.0, 155.0
    def spx(ymm): return sx + ymm * s3
    def spy(zd): return sy + zd * s3

    c.view_header(sx, 62, f"SECTION A-A — DEPTH BUDGET & KNEE CLEARANCE ({int(D)} mm)", "Scale 1:3.5 · Left = Front User Edge · Right = Rear Wall Edge")
    c.polygon([(spx(0), spy(0)), (spx(D), spy(0)), (spx(D), spy(30)), (spx(4), spy(30)), (spx(0), spy(26))], fill=C_WOOD, stroke=C_WOOD_STROKE, sw=2.0)
    for ry0, ry1 in [(75.0, 120.0), (440.0, 485.0)]:
        c.rect(spx(ry0), spy(30.0), 45.0 * s3, 35.0 * s3, fill="url(#hatchSteel)", stroke=C_BORDER, sw=1.8)
        c.rect(spx(ry0 + 15.0), spy(62.0), 15.0 * s3, 3.0 * s3, fill=C_BG, stroke="none")
        c.rect(spx((ry0 + ry1) / 2 - 4), spy(13.0), 8.0 * s3, 17.0 * s3, fill="#F59E0B", stroke=C_BORDER, sw=1.0)

    c.rect(spx(85.0), spy(65.0), 310.0 * s3, 52.0 * s3, fill="#ECFDF5", stroke="#047857", sw=1.5)
    c.text(spx(240.0), spy(96.0), "SLIDING DRAWER (52 mm H)", size=9, fill="#047857", weight="700", anchor="middle", mono=True)
    c.rect(spx(-120.0), spy(72.0), 205.0 * s3, 38.0 * s3, fill="none", stroke="#047857", sw=1.0, dash="4,3")
    c.text(spx(-25.0), spy(95.0), "220 mm SLIDE", size=8, fill="#047857", anchor="middle", mono=True)
    c.text(spx(97.5), spy(140.0), "FRONT RAIL (35H)", size=8.0, fill=C_BORDER, weight="700", anchor="middle", mono=True)
    c.text(spx(462.5), spy(140.0), "REAR RAIL", size=8.0, fill=C_BORDER, weight="700", anchor="middle", mono=True)
    c.rect(spx(485.0), spy(50.0), 115.0 * s3, 85.0 * s3, fill="#E2E8F0", stroke=C_STEEL_DARK, sw=1.6)
    c.text(spx(542.5), spy(95.0), "CABLE TRAY", size=8.5, fill=C_STEEL_DARK, weight="700", anchor="middle", mono=True)
    c.rect(spx(600.0), spy(45.0), 15.0 * s3, 15.0 * s3, fill=C_AMBER, stroke=C_AMBER_STROKE, sw=1.4)
    c.rect(spx(D - 75.0), spy(-10.0), 75.0 * s3, 10.0 * s3, fill="#334155", stroke=C_BORDER, sw=1.2)
    c.rect(spx(D - 75.0), spy(30.0), 75.0 * s3, 40.0 * s3, fill="none", stroke=C_ZONE_STROKE, sw=1.3, dash="4,2")
    c.text(spx(D - 37.5), spy(54.0), "CLAMP", size=8, fill=C_ZONE_STROKE, weight="700", anchor="middle", mono=True)

    ly = model["leg_y_from_front_mm"]
    c.rect(spx(ly - 35), spy(65.0), 70.0 * s3, 210.0 * s3, fill="none", stroke=C_MUTED, sw=1.1, dash="5,3")
    c.text(spx(ly), spy(215.0), "LEG COL (70×70)", size=8.5, fill=C_MUTED, anchor="middle", mono=True)

    c.dim_h(spx(0), spx(75), spy(0), spy(-24), "75")
    c.dim_h(spx(75), spx(485), spy(0), spy(-24), "410 FRAME (365 PITCH)")
    c.dim_h(spx(485), spx(600), spy(0), spy(-24), "115 TRAY")
    c.dim_h(spx(615), spx(D), spy(0), spy(-24), f"{int(D - 615)} CLAMP", color=C_ZONE_STROKE)
    c.dim_h(spx(0), spx(D), spy(0), spy(-52), f"{int(D)} mm TOTAL DEPTH")

    c.note_box(960.0, 580.0, 665.0, f"CARPENTRY, FABRICATION & QC SPECIFICATIONS — {model['sku_prefix']}", [
        f"1. SLAB: {int(W)} × {int(D)} × 30 mm (Walnut/Oak: FAS 8-10% MC; Bamboo: 30 mm; Fenix: 28 mm birch + 0.9 mm NTM).",
        "   Sintered Stone: 12 mm slab + 12 mm marine birch sub-deck + 6 mm steel datum pads (= 30 mm effective stack).",
        "2. WOOD MOVEMENT: Ø7×18 mm Y-slotted rail mounts + M6×15 brass inserts (Ø8.8×17 blind -> 13 mm wood cover)",
        "   + Ø18 mm EPDM fender washers @ 4.5 N·m. NEVER rigidly screw solid hardwood across grain.",
        f"3. ANTI-WARP: Rout {len(model['c_channel_x_centers_mm'])}× underside 38×12×3 mm C-channels ({int(model['c_channel_length_mm'])} mm L) flush (12.5 mm D) on solid timber.",
        "4. STEEL FRAME: Twin 45×35×3.0 CRCA lipped rails @ 365.0 mm universal pitch. SF=8.0× yield, δ<=1.89 mm @ 140 kg.",
        "5. LIFT: Dual 3-stage brushless spindle columns (<45 dB, Hall-sync ±0.5 mm, 650–1,250 mm, gyro anti-collision).",
        "6. USER REMOVABLE: CPU Rack, File Rack & Drawer use rear captive J-hook + front knurled M8 hand-knobs.",
        f"7. VERIFIED: Knee width {int(cz[0] - fz[1])} mm (>=600), Knee height 623 mm @ 740H, CPU floor gap 38 mm @ 650H. See Sheet 08 BOQ.",
    ])
    c.note_box(960.0, 815.0, 665.0, "CNC UNDERSIDE DRILLING SCHEDULE (DATUM: X=0 LEFT, Y=0 FRONT)", [
        f"• M6 Brass Inserts (10×): X = {', '.join(str(int(x)) for x in insert_xs)} mm × Y = 97.5 & 462.5 mm (Ø8.8×17.0 blind)",
        f"• Flush OLED Keypad Mortise: X = {int(kx0)}..{int(kx1)} mm, Y = 0..28 mm, Depth = 18.0 mm + Ø12 mm wire channel",
        f"• Anti-Warp C-Channels ({len(model['c_channel_x_centers_mm'])}×): X_center = {', '.join(str(int(x)) for x in model['c_channel_x_centers_mm'])} mm, Y = 55..{int(55 + model['c_channel_length_mm'])} mm, Depth = 12.5 mm",
        f"• Leg Footprints: L1 ({int(model['leg_x_centers_mm'][0])}, {int(model['leg_y_from_front_mm'])}) · L2 ({int(model['leg_x_centers_mm'][1])}, {int(model['leg_y_from_front_mm'])}) · Foot L = {int(model['foot_length_mm'])} mm",
    ])
    return c.render()


def draw_lshape_desk_sheet(model: Dict[str, Any], sheet_num: str) -> str:
    MW, MD, RW, RL, TD = model["main_width_mm"], model["main_depth_mm"], model["return_width_mm"], model["return_length_mm"], model["total_depth_mm"]
    c = CadCanvas(sheet_num, model["sheet_code"], f"{model['name']} ({int(MW)}×{int(TD)} mm)", "Reversible 90° Butt Joinery, 3-Leg CG Stability Triangle & Dual-Wing 365 mm Rails", "1:7 / 1:5 (A3)")
    s1 = 0.42 if TD <= 1450 else 0.37
    ox, oy = 115.0, 115.0
    def px(x): return ox + x * s1
    def py(y): return oy + y * s1

    c.view_header(ox, 62, f"VIEW A — L-SHAPED PLAN & 3-LEG STABILITY POLYGON ({int(MW)} × {int(TD)} mm)", "Right-Return Shown · Symmetric Mirror Holes Included for Left-Return Assembly")
    c.rect(px(0), py(0), MW * s1, MD * s1, fill=C_WOOD, stroke=C_WOOD_STROKE, sw=2.2)
    c.rect(px(0), py(0), MW * s1, MD * s1, fill="url(#hatchWood)", stroke="none")
    rx0 = MW - RW
    c.rect(px(rx0), py(MD), RW * s1, RL * s1, fill=C_WOOD, stroke=C_WOOD_STROKE, sw=2.2)
    c.rect(px(rx0), py(MD), RW * s1, RL * s1, fill="url(#hatchWood)", stroke="none")

    c.line(px(rx0), py(MD), px(MW), py(MD), stroke=C_CENTER, sw=2.2)
    for frac in [0.22, 0.50, 0.78]:
        bx = rx0 + RW * frac
        c.rect(px(bx - 18), py(MD - 50), 36 * s1, 100 * s1, fill="#FEF3C7", stroke=C_CENTER, sw=1.1)
    c.line(px(0), py(MD - 12), px(RW), py(MD - 12), stroke=C_MUTED, sw=0.9, dash="4,3")
    c.text(px(RW / 2), py(MD - 20), "MIRROR PRE-BORED INSERTS (LEFT RETURN OPTION)", size=7.8, fill=C_MUTED, anchor="middle", mono=True)

    m_clamp = model["main_rgb_y_mm"][0]
    c.rect(px(0), py(0), MW * s1, m_clamp * s1, fill=C_ZONE, stroke=C_ZONE_STROKE, sw=1.0, dash="4,3")
    c.rect(px(210), py(model["main_rgb_y_mm"][0]), (MW - 420) * s1, 15.0 * s1, fill=C_AMBER, stroke=C_AMBER_STROKE, sw=1.1)
    c.rect(px(210), py(model["main_cable_tray_y_mm"][0]), (MW - 420) * s1, 115.0 * s1, fill="#E2E8F0", stroke=C_STEEL_DARK, sw=1.4)
    c.text(px(MW * 0.45), py(sum(model["main_cable_tray_y_mm"]) / 2) + 3, "MAIN CONCEALED CABLE TRAY (115 mm D)", size=8.5, fill=C_STEEL_DARK, weight="700", anchor="middle", mono=True)

    for ry0, ry1, lbl in [(model["main_rear_rail_y_mm"][0], model["main_rear_rail_y_mm"][1], "MAIN REAR RAIL (45×35×3)"), (model["main_front_rail_y_mm"][0], model["main_front_rail_y_mm"][1], "MAIN FRONT RAIL (365 PITCH)")]:
        c.rect(px(90), py(ry0), (MW - 180) * s1, (ry1 - ry0) * s1, fill="#CBD5E1", stroke=C_BORDER, sw=1.6)
        c.text(px(MW * 0.40), py((ry0 + ry1) / 2) + 3, lbl, size=8, fill=C_BORDER, weight="700", anchor="middle", mono=True)

    for rx_a, rx_b in [model["ret_inner_rail_x_mm"], model["ret_outer_rail_x_mm"]]:
        c.rect(px(rx_a), py(model["main_rear_rail_y_mm"][1]), (rx_b - rx_a) * s1, (TD - 90 - model["main_rear_rail_y_mm"][1]) * s1, fill="#CBD5E1", stroke=C_BORDER, sw=1.6)
    rc0, rc1 = model["ret_cable_tray_x_mm"]
    c.rect(px(rc0), py(MD + 40), (rc1 - rc0) * s1, (RL - 180) * s1, fill="#E2E8F0", stroke=C_STEEL_DARK, sw=1.2)
    c.rect(px(rc1), py(MD), (MW - rc1) * s1, RL * s1, fill=C_ZONE, stroke=C_ZONE_STROKE, sw=0.9, dash="4,3")

    g = model["corner_gusset_mm"]
    gx0, gy0 = model["ret_inner_rail_x_mm"][0], model["main_front_rail_y_mm"][1]
    c.polygon([(px(gx0), py(gy0)), (px(gx0 - g * 0.8), py(gy0)), (px(gx0), py(gy0 + g * 0.8))], fill="#94A3B8", stroke=C_BORDER, sw=1.5)

    legs = model["leg_coords_xy_mm"]
    c.polygon([(px(l["x"]), py(l["y"])) for l in legs], fill="none", stroke=C_ZONE_STROKE, sw=1.6, dash="8,4")
    icx, icy = model["inner_corner_xy_mm"]
    c.circle(px(icx), py(icy), 6, fill=C_ZONE_STROKE, stroke="#FFFFFF", sw=1.5)

    for idx, lg in enumerate(legs):
        lx, ly, fl = lg["x"], lg["y"], lg["foot_len"]
        if lg["foot_axis"] == "Y":
            c.rect(px(lx - 35), py(ly - fl / 2), 70 * s1, fl * s1, fill="none", stroke=C_MUTED, sw=1.0, dash="5,3")
        else:
            c.rect(px(lx - fl / 2), py(ly - 35), fl * s1, 70 * s1, fill="none", stroke=C_MUTED, sw=1.0, dash="5,3")
        c.rect(px(lx - 35), py(ly - 35), 70 * s1, 70 * s1, fill=C_STEEL_DARK, stroke=C_BORDER, sw=1.8)
        c.text(px(lx), py(ly) + 3.5, f"L{idx+1}", size=9.5, fill="#FFFFFF", weight="700", anchor="middle", mono=True)

    c.rect(px(210), py(model["main_rear_rail_y_mm"][1] + 4), 260 * s1, 312 * s1, fill="#EFF6FF", stroke="#1D4ED8", sw=1.3, dash="5,3")
    c.text(px(340), py(415), "FILE RACK", size=8, fill="#1D4ED8", weight="700", anchor="middle", mono=True)
    c.rect(px(500), py(model["main_rear_rail_y_mm"][1] + 4), 500 * s1, 310 * s1, fill="#ECFDF5", stroke="#047857", sw=1.3, dash="5,3")
    c.text(px(750), py(415), "UTILITY DRAWER", size=8.5, fill="#047857", weight="700", anchor="middle", mono=True)
    c.rect(px(model["ret_inner_rail_x_mm"][0] - 10), py(MD + 180), 395 * s1, 260 * s1, fill="#FEF3C7", stroke="#B45309", sw=1.3, dash="5,3")
    c.text(px(model["ret_inner_rail_x_mm"][0] + 185), py(MD + 315), "CPU RACK (RETURN)", size=8, fill="#B45309", weight="700", anchor="middle", mono=True)

    c.dim_h(px(0), px(MW), py(0), py(0) - 28, f"{int(MW)} mm MAIN WIDTH")
    c.dim_h(px(rx0), px(MW), py(TD), py(TD) + 28, f"{int(RW)} mm RETURN W")
    c.dim_v(px(0), px(0) - 34, py(0), py(MD), f"{int(MD)} MAIN D")
    c.dim_v(px(MW), px(MW) + 34, py(0), py(TD), f"{int(TD)} mm TOTAL DEPTH")
    c.dim_v(px(MW), px(MW) + 66, py(MD), py(TD), f"{int(RL)} RET SLAB")

    c.callout(px(icx), py(icy), px(icx - 280), py(icy + 190), "1", "Inner Corner: Zero Leg Post (Strictly Inside L1-L2-L3 Triangle!)", align="end", color=C_ZONE_STROKE)
    c.callout(px(rx0 + RW * 0.5), py(MD), px(rx0 - 150), py(MD + 290), "2", "90° Butt Joint: 3× Zipbolts + 3× #20 Dominos + 4 mm Steel Tie-Plate", align="end", color=C_CENTER)

    # Detail B: 90° Butt Joint (y = 108..365)
    dx, dy = 960.0, 108.0
    c.view_header(dx, 62, "DETAIL B — 90° REVERSIBLE BUTT JOINT & CORNER CANTILEVER (SCALE 1:4)", "Why 90° Butt (NOT 45° Miter): Prevents Monsoon Seasonal Gap Opening in Solid Timber")
    c.rect(dx, dy, 665, 255, fill="#F8FAFC", stroke="#CBD5E1", sw=1.2, rx=4)
    c.rect(dx + 25, dy + 30, 340, 110, fill=C_WOOD, stroke=C_WOOD_STROKE, sw=2.0)
    c.text(dx + 195, dy + 72, "MAIN SLAB (GRAIN → HORIZONTAL)", size=10, fill=C_WOOD_STROKE, weight="700", anchor="middle", mono=True)
    c.rect(dx + 185, dy + 140, 180, 95, fill=C_WOOD, stroke=C_WOOD_STROKE, sw=2.0)
    c.text(dx + 275, dy + 220, "RETURN SLAB (GRAIN ↕)", size=9, fill=C_WOOD_STROKE, weight="700", anchor="middle", mono=True)
    for zoff in [220, 275, 330]:
        c.circle(dx + zoff, dy + 115, 9, fill="#FFFFFF", stroke=C_CENTER, sw=1.4)
        c.circle(dx + zoff, dy + 165, 9, fill="#FFFFFF", stroke=C_CENTER, sw=1.4)
        c.line(dx + zoff, dy + 115, dx + zoff, dy + 165, stroke=C_CENTER, sw=2.2)
    c.rect(dx + 200, dy + 127, 150, 26, fill="#CBD5E1", stroke=C_BORDER, sw=1.3, dash="4,2")

    ny = dy + 30
    for ln in [
        "• JOINT HARDWARE (3×):", "  Zipbolt UT 10.800 gear-driven", "  draw bolts in Ø35×18 mm",
        "  underside mortises @ 120 mm", "  centers + 3× Ø8×40 mm Domino", "  alignment tenons (dry-fit).",
        "• STEEL TIE-PLATE:", "  240×80×4 mm CRCA plate with", "  slotted holes perpendicular to",
        "  return grain (prevents cracks).", "• REVERSIBILITY:", "  Identical mortise + insert", "  pattern on Left & Right ends.",
    ]:
        c.text(dx + 392, ny, ln, size=9.6, fill=C_OBJ, weight="600" if ln.startswith("•") else "500")
        ny += 16.5

    # View C: 3-Column Elevation (cleanly positioned below Detail B: header at 395, max top at 440, floor at 715!)
    ey_f, ex0, es = 715.0, 960.0, 0.22
    c.view_header(ex0, 395, "VIEW C — 3-COLUMN SYNCHRONIZED ELEVATION (160 kg RATED)", "Triple-Column Closed-Loop Hall Sync (±0.5 mm) · 650–1,250 mm Travel")
    c.line(ex0, ey_f, ex0 + MW * es + 70, ey_f, stroke=C_BORDER, sw=2.0)
    c.rect(ex0 + 20, ey_f - 1250 * es, MW * es, 30 * es, fill="none", stroke=C_MUTED, sw=1.0, dash="5,3")
    c.text(ex0 + 20 + MW * es / 2, ey_f - 1250 * es - 6, "1,250 mm MAX STANDING ENVELOPE", size=8.5, fill=C_MUTED, weight="700", anchor="middle", mono=True)
    c.rect(ex0 + 20, ey_f - 650 * es, MW * es, 30 * es, fill=C_WOOD, stroke=C_WOOD_STROKE, sw=1.8)
    c.rect(ex0 + 20 + 90 * es, ey_f - 620 * es, (MW - 180) * es, 35 * es, fill="#CBD5E1", stroke=C_BORDER, sw=1.4)
    for idx, lg in enumerate(legs):
        lx_p = ex0 + 20 + lg["x"] * es
        c.rect(lx_p - 35 * es, ey_f - 585 * es, 70 * es, 565 * es, fill="#475569" if idx < 2 else "#94A3B8", stroke=C_BORDER, sw=1.3)
        c.rect(lx_p - 45 * es, ey_f - 20 * es, 90 * es, 20 * es, fill=C_STEEL_DARK, stroke=C_BORDER, sw=1.3)
        c.text(lx_p, ey_f - 280 * es, f"L{idx+1}", size=8.5, fill="#FFFFFF", weight="700", anchor="middle", mono=True)
    c.dim_v(ex0 + 20 + MW * es, ex0 + 20 + MW * es + 30, ey_f - 1250 * es, ey_f, "1,250 MAX")
    c.dim_v(ex0 + 20 + MW * es, ex0 + 20 + MW * es + 64, ey_f - 650 * es, ey_f, "650 MIN")

    c.note_box(960.0, 755.0, 665.0, f"PRODUCTION & STRUCTURAL VERIFICATION — {model['sku_prefix']}", [
        f"1. SLAB CUT SIZES: Main = {int(MW)}×{int(MD)}×30 mm · Return = {int(RW)}×{int(RL)}×30 mm · Combined = {int(MW)}×{int(TD)} mm.",
        "2. UNIVERSAL 365 mm MODULAR RAILS ON BOTH WINGS: CPU Rack, File Rack & Drawer mount interchangeably on Main or Return.",
        f"3. 3-LEG STABILITY POLYGON: L1({int(legs[0]['x'])},{int(legs[0]['y'])}) · L2({int(legs[1]['x'])},{int(legs[1]['y'])}) · L3({int(legs[2]['x'])},{int(legs[2]['y'])}).",
        f"   Inner corner ({int(icx)}, {int(icy)}) sits strictly INSIDE the support triangle -> ZERO tipping under corner load.",
        "4. SYNCHRONIZED 3-MOTOR DRIVE: 420W SMPS Control Box (M1/M2/M3) with ±0.5 mm Hall-encoder sync & gyro stop.",
        f"5. REAR CLAMP CLEARANCE: Main Rear = {int(m_clamp)} mm (>=75) · Return Outer = {int(MW - rc1)} mm (>=75) w/ trays installed.",
        "6. COMPLETE ITEMIZED BOQ (BASE DESK -> FULLY FITTED): See Sheet 09 (VNT-BP-09) & Per-Build CSV Spreadsheets.",
    ])
    return c.render()


def draw_modular_rail_detail_sheet() -> str:
    c = CadCanvas("05", "VNT-BP-05", "Quick-Release Steel Under-Frame & Clamp Mechanism", "1:1 Mechanical Cross-Section — Tool-Free User Clamp, Gravity J-Hook & Wood Expansion Slots", "1:1 / 1:2 (A3)")
    s, cx, cy = 3.1, 315.0, 215.0
    c.view_header(70, 62, "DETAIL A — RAIL PROFILE & TOOL-FREE QUICK-RELEASE CLAMP (SCALE 1:1)", "45 × 35 × 3.0 mm CRCA Lipped C-Rail · Gravity-Captive J-Hook + Knurled M8 Hand-Knob")
    c.rect(cx - 60 * s, cy - 30 * s, 120 * s, 30 * s, fill=C_WOOD, stroke=C_WOOD_STROKE, sw=2.2)
    c.rect(cx - 60 * s, cy - 30 * s, 120 * s, 30 * s, fill="url(#hatchWood)", stroke="none")
    c.text(cx - 56 * s, cy - 20 * s, "30 mm SOLID TIMBER / BAMBOO / FENIX", size=9.5, fill=C_WOOD_STROKE, weight="700", mono=True)
    c.rect(cx - 5 * s, cy - 17 * s, 10 * s, 17 * s, fill="#FDE68A", stroke="#B45309", sw=1.5)
    for ty in range(3, 16, 3):
        c.line(cx - 5 * s, cy - ty * s, cx + 5 * s, cy - ty * s, stroke="#B45309", sw=0.9)
    c.dim_v(cx + 5 * s, cx + 28 * s, cy - 30 * s, cy - 17 * s, "13.0 COVER", color=C_ZONE_STROKE)

    rail_poly = [
        (cx - 34 * s, cy), (cx + 34 * s, cy), (cx + 34 * s, cy + 3 * s), (cx + 22.5 * s, cy + 3 * s),
        (cx + 22.5 * s, cy + 35 * s), (cx + 7.5 * s, cy + 35 * s), (cx + 7.5 * s, cy + 32 * s),
        (cx + 19.5 * s, cy + 32 * s), (cx + 19.5 * s, cy + 3 * s), (cx - 19.5 * s, cy + 3 * s),
        (cx - 19.5 * s, cy + 32 * s), (cx - 7.5 * s, cy + 32 * s), (cx - 7.5 * s, cy + 35 * s),
        (cx - 22.5 * s, cy + 35 * s), (cx - 22.5 * s, cy + 3 * s), (cx - 34 * s, cy + 3 * s),
    ]
    c.polygon(rail_poly, fill="url(#hatchSteel)", stroke=C_BORDER, sw=2.0)
    c.rect(cx - 3 * s, cy - 14 * s, 6 * s, 20 * s, fill="#64748B", stroke=C_BORDER, sw=1.2)
    c.rect(cx - 9 * s, cy + 3 * s, 18 * s, 2.2 * s, fill="#334155", stroke=C_BORDER, sw=1.0)
    c.rect(cx - 6 * s, cy + 5.2 * s, 12 * s, 3.5 * s, fill="#94A3B8", stroke=C_BORDER, sw=1.2)
    c.rect(cx - 25 * s, cy + 35 * s, 50 * s, 2 * s, fill="#0F172A", stroke="none")
    c.rect(cx - 32 * s, cy + 37 * s, 64 * s, 3.5 * s, fill="#475569", stroke=C_BORDER, sw=1.8)
    c.polygon([(cx - 25.5 * s, cy + 37 * s), (cx - 25.5 * s, cy + 16 * s), (cx - 22.5 * s, cy + 16 * s), (cx - 22.5 * s, cy + 37 * s)], fill="#475569", stroke=C_BORDER, sw=1.5)
    c.rect(cx - 25.5 * s, cy + 20 * s, 7 * s, 6 * s, fill="#F59E0B", stroke=C_BORDER, sw=1.2)
    c.rect(cx - 14 * s, cy + 26 * s, 28 * s, 6 * s, fill="#334155", stroke=C_BORDER, sw=1.5)
    c.rect(cx - 4 * s, cy + 26 * s, 8 * s, 28 * s, fill="#CBD5E1", stroke=C_BORDER, sw=1.3)
    c.rect(cx - 18 * s, cy + 50 * s, 36 * s, 14 * s, fill="#1E293B", stroke=C_BORDER, sw=1.8, rx=3)
    for kx in range(-15, 16, 3):
        c.line(cx + kx * s, cy + 51 * s, cx + kx * s, cy + 63 * s, stroke="#64748B", sw=0.9)

    c.dim_h(cx - 22.5 * s, cx + 22.5 * s, cy + 35 * s, cy + 76 * s, "45.0 mm RAIL W")
    c.dim_h(cx - 7.5 * s, cx + 7.5 * s, cy + 35 * s, cy + 94 * s, "15.0 SLOT", color=C_CENTER)
    c.dim_v(cx - 34 * s, cx - 50 * s, cy, cy + 35 * s, "35.0 RAIL H")
    c.dim_v(cx - 60 * s, cx - 76 * s, cy - 30 * s, cy, "30.0 SLAB")
    c.callout(cx, cy - 10 * s, cx + 52 * s, cy - 22 * s, "1", "M6×15 Brass Insert (Ø8.8×17 Blind)")
    c.callout(cx + 8 * s, cy + 4 * s, cx + 52 * s, cy + 2 * s, "2", "Ø7×18 mm Y-Slot + Ø18 EPDM Washer (Wood Move)")
    c.callout(cx + 14 * s, cy + 29 * s, cx + 52 * s, cy + 26 * s, "3", "Captive T-Shoe (Cannot Fall Out of 15 mm Slot)")
    c.callout(cx + 18 * s, cy + 57 * s, cx + 52 * s, cy + 55 * s, "4", "Ø36 mm Knurled M8 Hand-Knob (Tool-Free Lock)")
    c.callout(cx - 22 * s, cy + 23 * s, cx - 44 * s, cy + 72 * s, "5", "Ø8 Index Pin", align="end")

    vx, vy, vs = 870.0, 145.0, 1.50
    c.view_header(vx, 62, "DETAIL B — 3-STEP TOOL-FREE USER INSTALLATION & REMOVAL (365 mm UNIVERSAL PITCH)", "Zero Crawling Behind Desk: Hook Rear Captive Flange -> Swing Up -> Hand-Tighten Front Knobs")
    c.rect(vx, vy, 470 * vs, 22 * vs, fill=C_WOOD, stroke=C_WOOD_STROKE, sw=2.0)
    fr_x, rr_x = vx + 55 * vs, vx + 420 * vs
    for rx_c, rlbl in [(fr_x, "FRONT RAIL (USER SIDE)"), (rr_x, "REAR RAIL (365 mm PITCH)")]:
        c.rect(rx_c - 22.5 * vs, vy + 22 * vs, 45 * vs, 35 * vs, fill="url(#hatchSteel)", stroke=C_BORDER, sw=1.8)
        c.line(rx_c, vy + 10 * vs, rx_c, vy + 70 * vs, stroke=C_CENTER, sw=0.8, dash="6,3,2,3")
        c.text(rx_c, vy + 12 * vs, rlbl, size=8.5, fill=C_WOOD_STROKE, weight="700", anchor="middle", mono=True)
    c.rect(fr_x - 20 * vs, vy + 59 * vs, 405 * vs, 6 * vs, fill="#475569", stroke=C_BORDER, sw=1.6)
    c.polygon([(rr_x + 15 * vs, vy + 59 * vs), (rr_x + 26 * vs, vy + 59 * vs), (rr_x + 26 * vs, vy + 40 * vs), (rr_x + 12 * vs, vy + 40 * vs), (rr_x + 12 * vs, vy + 45 * vs), (rr_x + 21 * vs, vy + 45 * vs), (rr_x + 21 * vs, vy + 59 * vs)], fill="#1D4ED8", stroke=C_BORDER, sw=1.3)
    c.rect(fr_x - 14 * vs, vy + 65 * vs, 28 * vs, 12 * vs, fill="#0F172A", stroke=C_BORDER, sw=1.5, rx=2)
    c.text(fr_x, vy + 92 * vs, "STEP 2: HAND-TIGHTEN 2× M8 KNOBS", size=9.2, fill=C_DIM, weight="700", anchor="middle", mono=True)
    c.text(rr_x - 25 * vs, vy + 92 * vs, "STEP 1: HOOK REAR J-FLANGE", size=9.2, fill=C_DIM, weight="700", anchor="middle", mono=True)
    c.dim_h(fr_x, rr_x, vy + 57 * vs, vy + 115 * vs, "365.0 mm UNIVERSAL RAIL PITCH (ALL 4 DESK MODELS)", color=C_CENTER)

    mx, my = 70.0, 620.0
    c.view_header(mx, 565, "DETAIL C — TABLETOP MATERIAL CROSS-SECTIONS & DATUM EQUALIZATION", "All 5 Finishes Maintain Identical 30.0 mm Effective Structural Stack & 650–1,250 mm Height")
    cards = [
        ("1. SOLID WALNUT / SMOKED OAK", "#7C4A22", "#EFE5D8", "30 mm Full-Stave Hardwood", ["• 65–95 mm staves, alternating rings", "• 8–10% kiln MC, D4 PVA lamination", "• 2–3× routed 38×12×3 C-channels", "• Slotted frame mounts (±5 mm move)", "• Matte hardwax oil / 0-gloss lacquer"]),
        ("2. NATURAL MOSO BAMBOO", "#B45309", "#FEF3C7", "30 mm Carbonized Vertical-Grain", ["• High-density strand/vertical ply", "• Cross-banded 3-ply stable core", "• Naturally low seasonal movement", "• M6×15 mm brass inserts @ Ø8.8 mm", "• Water-based satin PU seal"]),
        ("3. MATTE OBSIDIAN FENIX NTM", "#1E293B", "#E2E8F0", "30 mm Balanced Composite", ["• 28.2 mm BB/BB Baltic Birch core", "• 0.9 mm Fenix NTM top + 0.9 mm", "  balancing backing sheet (NO WARP)", "• Laser-welded ABS zero-line edge", "• M6×15 mm inserts into birch core"]),
        ("4. MATTE SINTERED STONE (24 mm)", "#475569", "#F1F5F9", "12 mm Stone + 12 mm Sub-Deck + 6 mm Pad", ["• 12 mm honed sintered porcelain slab", "• MS-polymer elastic full-bed bond to", "  12 mm phenolic birch / Al-honeycomb", "• 6 mm steel datum spacer above rails", "  -> Matches exact 30 mm top datum!"]),
    ]
    for i, (ctitle, col, fill, sub, bullets) in enumerate(cards):
        bx = mx + i * 388
        c.rect(bx, my, 370, 295, fill="#FFFFFF", stroke="#CBD5E1", sw=1.3, rx=5)
        c.rect(bx, my, 370, 32, fill=col, stroke=col, sw=1.0, rx=4)
        c.text(bx + 12, my + 20, ctitle, size=10.5, fill="#FFFFFF", weight="700", mono=True)
        c.rect(bx + 20, my + 48, 330, 34, fill=fill, stroke=col, sw=1.8)
        if i == 3:
            c.line(bx + 20, my + 65, bx + 350, my + 65, stroke=col, sw=1.2, dash="4,2")
            c.rect(bx + 70, my + 82, 70, 10, fill="#334155", stroke=C_BORDER, sw=1.0)
            c.rect(bx + 230, my + 82, 70, 10, fill="#334155", stroke=C_BORDER, sw=1.0)
            c.text(bx + 185, my + 105, "+6 mm Steel Datum Spacer -> 30 mm Effective", size=8.5, fill=C_CENTER, weight="700", anchor="middle", mono=True)
        else:
            c.text(bx + 185, my + 69, sub, size=9.5, fill=C_OBJ, weight="700", anchor="middle", mono=True)
        for j, b in enumerate(bullets):
            c.text(bx + 14, my + 128 + j * 22, b, size=10, fill=C_OBJ)

    c.note_box(70.0, 940.0, 895.0, "STRUCTURAL & SAFETY VERIFICATION SUMMARY — MODULAR RAIL SYSTEM", [
        "• BEAM SECTION: Twin 45×35×3.0 mm CRCA lipped C-rails (I_xx = 70,000 mm⁴ each, 140,000 mm⁴ pair) in IS 2062 E250 / S355 steel.",
        "• WORST-CASE LOAD (1800 XL @ 140 kg): Max bending stress σ = 31.3 MPa -> Yield Safety Factor = 8.0×; Deflection δ = 1.89 mm (L/772).",
        "• FAIL-SAFE RETENTION: Even if both M8 thumbwheels are loosened completely, rear steel J-hook + captive T-shoe prevents vertical drop.",
        "• ZERO WOOD DRILLING: Customer can add, slide left/right in 50 mm steps, or completely remove CPU Rack, File Rack & Drawer in <30 sec.",
    ])
    return c.render()


def draw_addons_sheet() -> str:
    c = CadCanvas("06", "VNT-BP-06", "Modular Add-Ons Production Schematics (All 5 Modules)", "CPU Rack · Rail-Mounted File Organizer · Sliding Drawer · Monitor Arms · Diffused RGB", "1:4 / 1:5 (A3)")
    x1, y1, s = 65.0, 80.0, 0.48
    c.rect(x1, y1, 495, 515, fill="#FFFFFF", stroke="#CBD5E1", sw=1.4, rx=5)
    c.rect(x1, y1, 495, 30, fill="#0F172A", stroke="#0F172A", sw=1.0, rx=4)
    c.text(x1 + 12, y1 + 19, "01 · UNDER-DESK CPU RACK (MOD-CPU-BLK · 25 kg RATED)", size=10.5, fill="#FFFFFF", weight="700", mono=True)
    fx, fy = x1 + 95, y1 + 85
    c.rect(fx - 15, fy, 260 * s + 30, 14, fill="#CBD5E1", stroke=C_BORDER, sw=1.5)
    c.rect(fx, fy + 14, 260 * s, 10, fill="#475569", stroke=C_BORDER, sw=1.4)
    c.rect(fx, fy + 24, 10, 540 * s, fill="#64748B", stroke=C_BORDER, sw=1.4)
    c.rect(fx + 260 * s - 10, fy + 24, 10, 540 * s, fill="#64748B", stroke=C_BORDER, sw=1.4)
    c.rect(fx, fy + 24 + 540 * s - 12, 260 * s, 12, fill="#475569", stroke=C_BORDER, sw=1.5)
    c.rect(fx + 14, fy + 40, 232 * s, 495 * s, fill="#FEF3C7", stroke="#B45309", sw=1.2, dash="5,3")
    c.text(fx + 130 * s, fy + 145, "PC TOWER", size=9.5, fill="#B45309", weight="700", anchor="middle", mono=True)
    c.text(fx + 130 * s, fy + 160, "W: 120–240 mm", size=8.5, fill="#B45309", anchor="middle", mono=True)
    c.text(fx + 130 * s, fy + 174, "H: 300–540 mm", size=8.5, fill="#B45309", anchor="middle", mono=True)
    c.dim_h(fx, fx + 260 * s, fy + 24 + 540 * s, fy + 24 + 540 * s + 22, "260 MAX EXT")
    c.dim_v(fx, fx - 26, fy + 24, fy + 24 + 540 * s, "300–540 ADJ")
    sx1, sy1 = x1 + 295, y1 + 85
    c.rect(sx1, sy1, 395 * 0.42, 12, fill="#334155", stroke=C_BORDER, sw=1.4)
    c.circle(sx1 + 14, sy1 + 16, 6, fill="#0F172A", stroke=C_BORDER, sw=1.1)
    c.rect(sx1 + 150, sy1 - 6, 12, 12, fill="#1D4ED8", stroke=C_BORDER, sw=1.1)
    c.rect(sx1 + 20, sy1 + 12, 130, 540 * s, fill="none", stroke=C_STEEL_DARK, sw=1.6)
    c.text(sx1 + 85, sy1 + 135, "SIDE PROFILE", size=8.5, fill=C_MUTED, weight="700", anchor="middle", mono=True)
    c.text(sx1 + 85, sy1 + 150, "395 mm Carrier", size=8, fill=C_DIM, anchor="middle", mono=True)
    c.text(sx1 + 85, sy1 + 164, "38 mm Floor Gap", size=8, fill=C_ZONE_STROKE, weight="700", anchor="middle", mono=True)
    c.text(sx1 + 85, sy1 + 177, "@ 650 mm Min H", size=7.8, fill=C_ZONE_STROKE, anchor="middle", mono=True)
    for i, ln in enumerate(["• Material: 2.5 mm CRCA steel, powder-coated Matte Black.", "• Mount: Twin-rail bridge (365 mm pitch) + 2× front M8 hand-knobs.", "• Safety: Rear captive J-hook + 3 mm silicone pads; 25 kg load tested.", "• Removal: Unscrew 2 front hand-knobs -> slide off in <20 sec."]):
        c.text(x1 + 14, y1 + 425 + i * 18, ln, size=9.5, fill=C_OBJ)

    x2, y2, s2 = 582.0, 80.0, 0.56
    c.rect(x2, y2, 495, 515, fill="#FFFFFF", stroke="#CBD5E1", sw=1.4, rx=5)
    c.rect(x2, y2, 495, 30, fill="#0F172A", stroke="#0F172A", sw=1.0, rx=4)
    c.text(x2 + 12, y2 + 19, "02 · RAIL-MOUNTED FILE RACK (MOD-FILE-BLK · 15 kg RATED)", size=10.5, fill="#FFFFFF", weight="700", mono=True)
    f2x, f2y = x2 + 80, y2 + 95
    c.rect(f2x - 10, f2y, 260 * s2 + 20, 12, fill="#334155", stroke=C_BORDER, sw=1.4)
    c.rect(f2x, f2y + 12, 260 * s2, 310 * s2, fill="#EFF6FF", stroke="#1D4ED8", sw=1.8)
    for d_off in [86.6, 173.3]:
        c.line(f2x + d_off * s2, f2y + 12, f2x + d_off * s2, f2y + 12 + 310 * s2, stroke="#1D4ED8", sw=1.5)
    c.rect(f2x + 2, f2y + 12 + 310 * s2 - 6, 260 * s2 - 4, 5, fill="#475569", stroke="none")
    c.text(f2x + 130 * s2, f2y + 90, "3× 82 mm SLOTS", size=9, fill="#1D4ED8", weight="700", anchor="middle", mono=True)
    c.text(f2x + 130 * s2, f2y + 106, "A4 / FOOLSCAP", size=8, fill="#1D4ED8", anchor="middle", mono=True)
    c.text(f2x + 130 * s2, f2y + 120, "+ 16\" LAPTOP", size=8, fill="#1D4ED8", anchor="middle", mono=True)
    c.dim_h(f2x, f2x + 260 * s2, f2y + 12 + 310 * s2, f2y + 12 + 310 * s2 + 24, "260 mm W")
    c.dim_v(f2x, f2x - 24, f2y + 12, f2y + 12 + 310 * s2, "310 mm H")
    s2x, s2y = x2 + 280, y2 + 95
    c.rect(s2x - 8, s2y, 395 * 0.48, 12, fill="#334155", stroke=C_BORDER, sw=1.4)
    c.circle(s2x + 10, s2y + 16, 6, fill="#0F172A", stroke=C_BORDER, sw=1.1)
    c.rect(s2x + 172, s2y - 6, 12, 12, fill="#1D4ED8", stroke=C_BORDER, sw=1.1)
    c.rect(s2x + 4, s2y + 12, 366 * 0.48, 310 * s2, fill="#EFF6FF", stroke="#1D4ED8", sw=1.6)
    c.text(s2x + 92, s2y + 95, "SIDE VIEW", size=9, fill=C_MUTED, weight="700", anchor="middle", mono=True)
    c.text(s2x + 92, s2y + 111, "360 CLEAR INT.", size=8.5, fill="#1D4ED8", weight="700", anchor="middle", mono=True)
    c.text(s2x + 92, s2y + 126, "Same Rail Clamp", size=8, fill=C_ZONE_STROKE, weight="700", anchor="middle", mono=True)
    c.text(s2x + 92, s2y + 139, "as CPU Rack!", size=8, fill=C_ZONE_STROKE, weight="700", anchor="middle", mono=True)
    c.dim_h(s2x + 4, s2x + 4 + 366 * 0.48, s2y + 12 + 310 * s2, s2y + 12 + 310 * s2 + 24, "366 mm D (360 INT)")
    for i, ln in enumerate(["• IDENTICAL MOUNTING TO CPU RACK: Uses exact same 395 mm twin-rail", "  quick-release carrier (rear J-hook + 2× front knurled M8 hand-knobs).", "• Capacity: 3 vertical slots w/ removable dividers + 3 mm felt base (15 kg).", "• Interchangeable Left/Right/Return Wing; user-removable in 15 sec."]):
        c.text(x2 + 14, y2 + 425 + i * 18, ln, size=9.5, fill=C_OBJ)

    x3, y3, ds = 1099.0, 80.0, 0.56
    c.rect(x3, y3, 520, 515, fill="#FFFFFF", stroke="#CBD5E1", sw=1.4, rx=5)
    c.rect(x3, y3, 520, 30, fill="#0F172A", stroke="#0F172A", sw=1.0, rx=4)
    c.text(x3 + 12, y3 + 19, "03 · SLIDING UTILITY DRAWER (MOD-DRW-BLK · 8 kg RATED)", size=10.5, fill="#FFFFFF", weight="700", mono=True)
    d3x, d3y = x3 + 108, y3 + 80
    c.rect(d3x, d3y, 540 * ds, 310 * ds, fill="#ECFDF5", stroke="#047857", sw=1.8)
    c.line(d3x + 180 * ds, d3y + 8, d3x + 180 * ds, d3y + 310 * ds - 8, stroke="#047857", sw=1.0, dash="3,2")
    c.line(d3x + 360 * ds, d3y + 8, d3x + 360 * ds, d3y + 310 * ds - 8, stroke="#047857", sw=1.0, dash="3,2")
    c.text(d3x + 270 * ds, d3y + 86, "ULTRA-SLIM FELT-LINED TRAY", size=9.5, fill="#047857", weight="700", anchor="middle", mono=True)
    c.text(d3x + 270 * ds, d3y + 102, "540 × 310 × 52 mm H (BALL-BEARING)", size=8.5, fill="#047857", anchor="middle", mono=True)
    c.rect(d3x - 8, d3y + 6, 8, 300 * ds, fill="#475569", stroke=C_BORDER, sw=1.0)
    c.rect(d3x + 540 * ds, d3y + 6, 8, 300 * ds, fill="#475569", stroke=C_BORDER, sw=1.0)
    c.rect(d3x, d3y + 310 * ds, 540 * ds, 95 * ds, fill="none", stroke="#047857", sw=1.1, dash="5,3")
    c.text(d3x + 270 * ds, d3y + 362 * ds, "220 mm FULL-EXTENSION TRAVEL (CLEARS 35 mm RAIL)", size=8, fill="#047857", weight="700", anchor="middle", mono=True)
    c.dim_h(d3x, d3x + 540 * ds, d3y, d3y - 20, "540 mm W")
    c.dim_v(d3x, d3x - 28, d3y, d3y + 310 * ds, "310 mm D")
    c.rect(x3 + 45, y3 + 335, 430, 16, fill="#CBD5E1", stroke=C_BORDER, sw=1.3)
    c.rect(x3 + 55, y3 + 351, 410, 26, fill="#ECFDF5", stroke="#047857", sw=1.5)
    c.text(x3 + 260, y3 + 368, "35 RAIL + 52 DRAWER = 87 mm DROP (623 mm KNEE CLEAR @ 740H)", size=8.2, fill="#047857", weight="700", anchor="middle", mono=True)
    for i, ln in enumerate(["• Mount: Quick-release twin-rail hanging brackets (zero wood screws).", "• Slides cleanly forward BELOW the 35 mm steel rails -> zero collision!", "• Profile: 52 mm ultra-slim tray retains 623 mm knee clearance @ 740H.", "• Interior: Removable 3 mm charcoal felt divider insert; 8 kg rated."]):
        c.text(x3 + 14, y3 + 425 + i * 18, ln, size=9.5, fill=C_OBJ)

    x4, y4 = 65.0, 620.0
    c.rect(x4, y4, 515, 425, fill="#FFFFFF", stroke="#CBD5E1", sw=1.4, rx=5)
    c.rect(x4, y4, 515, 30, fill="#0F172A", stroke="#0F172A", sw=1.0, rx=4)
    c.text(x4 + 12, y4 + 19, "04 · SINGLE & DUAL MONITOR ARMS (MOD-MON-SINGLE / DUAL)", size=10.5, fill="#FFFFFF", weight="700", mono=True)
    mx, my = x4 + 70, y4 + 245
    c.rect(mx, my, 210, 22, fill=C_WOOD, stroke=C_WOOD_STROKE, sw=1.8)
    c.rect(mx + 10, my + 22, 85, 58, fill="#E2E8F0", stroke=C_STEEL_DARK, sw=1.3)
    c.text(mx + 52, my + 55, "TRAY", size=8, fill=C_STEEL_DARK, weight="700", anchor="middle", mono=True)
    c.rect(mx + 95, my + 24, 12, 12, fill=C_AMBER, stroke=C_AMBER_STROKE, sw=1.2)
    c.rect(mx + 145, my - 10, 65, 10, fill="#1E293B", stroke=C_BORDER, sw=1.4)
    c.rect(mx + 202, my - 10, 12, 72, fill="#1E293B", stroke=C_BORDER, sw=1.4)
    c.rect(mx + 150, my + 48, 64, 14, fill="#334155", stroke=C_BORDER, sw=1.4)
    c.rect(mx + 168, my + 22, 10, 26, fill="#94A3B8", stroke=C_BORDER, sw=1.1)
    c.line(mx + 180, my - 10, mx + 180, my - 65, stroke=C_BORDER, sw=8)
    c.line(mx + 180, my - 65, mx + 110, my - 135, stroke="#334155", sw=7)
    c.line(mx + 110, my - 135, mx + 155, my - 175, stroke="#475569", sw=6)
    c.rect(mx + 152, my - 205, 14, 58, fill="#0F172A", stroke=C_BORDER, sw=1.5)
    c.text(mx + 260, my - 180, "VESA 75×75 / 100×100", size=9.5, fill=C_BORDER, weight="700", mono=True)
    c.text(mx + 260, my - 163, "Up to 34\" / 10 kg per arm", size=9, fill=C_MUTED, mono=True)
    c.text(mx + 260, my - 146, "360° Rot · ±90° Swivel", size=9, fill=C_MUTED, mono=True)
    c.text(mx + 260, my - 129, "Internal Cable Channel", size=9, fill=C_DIM, weight="600", mono=True)
    c.dim_h(mx + 145, mx + 210, my + 62, my + 82, "75 mm MAX CLAMP", color=C_ZONE_STROKE)
    for i, ln in enumerate(["• Clamp Range: 15–55 mm slabs (fits 30 mm timber/Fenix & 24 mm stone).", "• Verified Rear Clearance: 85 mm (Studio L) to 185 mm (XL) behind RGB bar.", "• Dual Arm mounts on single shared heavy-duty reinforced rear clamp base."]):
        c.text(x4 + 14, y4 + 358 + i * 18, ln, size=9.5, fill=C_OBJ)

    x5, y5 = 602.0, 620.0
    c.rect(x5, y5, 455, 425, fill="#FFFFFF", stroke="#CBD5E1", sw=1.4, rx=5)
    c.rect(x5, y5, 455, 30, fill="#0F172A", stroke="#0F172A", sw=1.0, rx=4)
    c.text(x5 + 12, y5 + 19, "05 · DIFFUSED AMBIENT RGB BAR (MOD-RGB-BAR)", size=10.5, fill="#FFFFFF", weight="700", mono=True)
    rx, ry = x5 + 65, y5 + 115
    c.rect(rx, ry, 135, 115, fill="#E2E8F0", stroke=C_STEEL_DARK, sw=1.8)
    c.text(rx + 67, ry + 62, "REAR FACE OF", size=9, fill=C_STEEL_DARK, weight="700", anchor="middle", mono=True)
    c.text(rx + 67, ry + 76, "STEEL CABLE TRAY", size=9, fill=C_STEEL_DARK, weight="700", anchor="middle", mono=True)
    c.polygon([(rx + 135, ry + 20), (rx + 173, ry + 20), (rx + 173, ry + 62), (rx + 135, ry + 75)], fill=C_AMBER, stroke=C_AMBER_STROKE, sw=1.8)
    for ang_y in [-25, 0, 25, 50]:
        c.line(rx + 177, ry + 42, rx + 295, ry + 42 + ang_y, stroke="#D97706", sw=1.2, dash="5,3")
    c.line(rx + 302, ry - 30, rx + 302, ry + 135, stroke=C_BORDER, sw=2.2)
    c.text(rx + 314, ry + 55, "WALL WASH", size=9, fill="#B45309", weight="700", mono=True, rotate=-90)
    c.text(rx + 185, ry + 104, "30° OPTICAL DIFFUSER", size=8.5, fill="#B45309", weight="700", anchor="middle", mono=True)
    for i, ln in enumerate(["• Length: 1,400 mm track (15 × 14 mm); magnetic snap-on steel channel.", "• Zero adhesive residue — magnetically attaches to steel cable tray rear.", "• Power: 5V / 2A USB-C tapped directly inside concealed cable tray.", "• Modes: 2700K–6500K CRI>90 architectural white + 16M dot-free RGB.", "• Control: Inline tactile rotary dimmer + mobile app sync."]):
        c.text(x5 + 14, y5 + 318 + i * 18, ln, size=9.5, fill=C_OBJ)
    return c.render()


def draw_hydraulic_electrical_sheet(audit: Dict[str, Any]) -> str:
    c = CadCanvas("07", "VNT-BP-07", "Hydraulic-Smooth Lift, Sync Wiring & QC Audit", "3-Stage Telescoping Cutaway · 2/3-Leg Hall Sync · Verification Certificate", "SCHEMATIC / NTS (A3)")
    x1, y1, s = 65.0, 100.0, 0.40
    c.view_header(x1, 62, "VIEW A — 3-STAGE LIFT COLUMN (650–1,250 mm)", "Stack: 30 + 555 + 35 + 30 = 650 · 600 Stroke")
    c.rect(x1, y1 + 15, 420, 620, fill="#F8FAFC", stroke="#CBD5E1", sw=1.3, rx=5)
    fy, rx_c, ex_c = y1 + 595, x1 + 125, x1 + 295
    c.line(x1 + 30, fy, x1 + 390, fy, stroke=C_BORDER, sw=2.0)

    c.rect(rx_c - 42, fy - 30 * s, 84, 30 * s, fill=C_STEEL_DARK, stroke=C_BORDER, sw=1.4)
    c.rect(rx_c - 18, fy - 585 * s, 36, 555 * s, fill="#94A3B8", stroke=C_BORDER, sw=1.5)
    c.rect(rx_c - 16, fy - 585 * s, 32, 65 * s, fill="#1E293B", stroke=C_BORDER, sw=1.4)
    c.rect(rx_c - 30, fy - 620 * s, 60, 35 * s, fill="#CBD5E1", stroke=C_BORDER, sw=1.4)
    c.rect(rx_c - 55, fy - 650 * s, 110, 30 * s, fill=C_WOOD, stroke=C_WOOD_STROKE, sw=1.6)
    c.line(rx_c, fy - 30 * s, rx_c, fy - 585 * s, stroke=C_CENTER, sw=1.3, dash="4,2")
    c.dim_v(rx_c - 55, rx_c - 75, fy - 650 * s, fy, "650 MIN")
    c.text(rx_c, fy + 16, "RETRACTED", size=9, fill=C_BORDER, weight="700", anchor="middle", mono=True)

    c.rect(ex_c - 42, fy - 30 * s, 84, 30 * s, fill=C_STEEL_DARK, stroke=C_BORDER, sw=1.4)
    c.rect(ex_c - 14, fy - 520 * s, 28, 490 * s, fill="#CBD5E1", stroke=C_BORDER, sw=1.3)
    c.rect(ex_c - 16.5, fy - 820 * s, 33, 490 * s, fill="#94A3B8", stroke=C_BORDER, sw=1.4)
    c.rect(ex_c - 19, fy - 1120 * s, 38, 490 * s, fill="#64748B", stroke=C_BORDER, sw=1.5)
    c.rect(ex_c - 19, fy - 1185 * s, 38, 65 * s, fill="#1E293B", stroke=C_BORDER, sw=1.5)
    c.rect(ex_c - 30, fy - 1220 * s, 60, 35 * s, fill="#CBD5E1", stroke=C_BORDER, sw=1.4)
    c.rect(ex_c - 55, fy - 1250 * s, 110, 30 * s, fill=C_WOOD, stroke=C_WOOD_STROKE, sw=1.6)
    c.rect(ex_c - 15, fy - 520 * s, 30, 190 * s, fill="none", stroke=C_ZONE_STROKE, sw=1.8, dash="3,2")
    c.rect(ex_c - 17, fy - 820 * s, 34, 190 * s, fill="none", stroke=C_ZONE_STROKE, sw=1.8, dash="3,2")
    c.line(ex_c, fy - 30 * s, ex_c, fy - 1185 * s, stroke=C_CENTER, sw=1.2, dash="4,2")
    c.dim_v(ex_c + 55, ex_c + 78, fy - 1250 * s, fy, "1,250 MAX")
    c.text(ex_c, fy + 16, "EXTENDED (190 OVERLAP)", size=8.5, fill=C_ZONE_STROKE, weight="700", anchor="middle", mono=True)

    wx, wy = 515.0, 100.0
    c.view_header(wx, 62, "VIEW B — 2-LEG & 3-LEG CLOSED-LOOP SYNCHRONIZATION & POWER SCHEMATIC", "Brushless Spindle + POM Fluid-Glide (Zero Oil Leaks, ±0.5 mm Sync, Zero Drift @ 160 kg)")
    c.rect(wx, wy + 15, 1110, 325, fill="#FFFFFF", stroke="#CBD5E1", sw=1.4, rx=5)

    def block(bx, by, bw, bh, title, sub, fill="#F8FAFC", stroke=C_BORDER, tcol=C_BORDER):
        c.rect(bx, by, bw, bh, fill=fill, stroke=stroke, sw=1.6, rx=5)
        c.text(bx + bw / 2, by + bh / 2 - 4, title, size=10, fill=tcol, weight="700", anchor="middle", mono=True)
        c.text(bx + bw / 2, by + bh / 2 + 12, sub, size=8.8, fill=C_MUTED, anchor="middle")

    block(wx + 25, wy + 45, 165, 64, "WALL MAINS", "230V AC 50Hz (1 Cord)", fill="#FEF2F2", stroke=C_CENTER, tcol=C_CENTER)
    block(wx + 235, wy + 38, 210, 80, "CABLE TRAY SURGE STRIP", "6-Socket + USB-C (Hidden)", fill="#F1F5F9", stroke=C_STEEL_DARK)
    c.rect(wx + 495, wy + 36, 250, 96, fill="#0F172A", stroke="#0F172A", sw=1.6, rx=5)
    c.text(wx + 620, wy + 60, "CENTRAL SMPS CONTROL BOX", size=10.2, fill="#FFFFFF", weight="700", anchor="middle", mono=True)
    c.text(wx + 620, wy + 78, "300W (2-Leg) · 420W (3-Leg L)", size=8.8, fill="#CBD5E1", anchor="middle", mono=True)
    c.text(wx + 620, wy + 95, "24V DC PWM Soft-Start / Soft-Stop", size=8.8, fill="#93C5FD", anchor="middle")
    c.text(wx + 620, wy + 112, "3-Axis MEMS Gyro Anti-Collision", size=8.8, fill="#6EE7B7", anchor="middle")
    block(wx + 820, wy + 45, 260, 70, "FLUSH EDGE OLED KEYPAD", "RJ45 Bus · 0.1 cm · 4 Presets", fill="#EFF6FF", stroke=C_DIM, tcol=C_DIM)
    block(wx + 235, wy + 205, 210, 64, "DIFFUSED RGB BAR", "5V/2A USB-C Tap (In Tray)", fill=C_AMBER, stroke=C_AMBER_STROKE, tcol=C_AMBER_STROKE)
    block(wx + 495, wy + 195, 175, 80, "MOTOR M1 (LEFT)", "24V DC + Dual Hall Sync", fill="#ECFDF5", stroke=C_ZONE_STROKE, tcol=C_ZONE_STROKE)
    block(wx + 695, wy + 195, 175, 80, "MOTOR M2 (RIGHT)", "24V DC + Dual Hall Sync", fill="#ECFDF5", stroke=C_ZONE_STROKE, tcol=C_ZONE_STROKE)
    block(wx + 895, wy + 195, 185, 80, "MOTOR M3 (L-RETURN)", "L-Desk Only (2.2 m Lead)", fill="#F8FAFC", stroke=C_MUTED, tcol=C_MUTED)

    c.line(wx + 190, wy + 78, wx + 235, wy + 78, stroke=C_CENTER, sw=2.2)
    c.line(wx + 445, wy + 78, wx + 495, wy + 78, stroke=C_CENTER, sw=2.2)
    c.line(wx + 340, wy + 118, wx + 340, wy + 205, stroke=C_AMBER_STROKE, sw=1.8)
    c.line(wx + 745, wy + 80, wx + 820, wy + 80, stroke=C_DIM, sw=2.0)
    c.line(wx + 580, wy + 132, wx + 580, wy + 195, stroke=C_ZONE_STROKE, sw=2.0)
    c.line(wx + 620, wy + 132, wx + 620, wy + 165, stroke=C_ZONE_STROKE, sw=2.0)
    c.line(wx + 620, wy + 165, wx + 782, wy + 165, stroke=C_ZONE_STROKE, sw=2.0)
    c.line(wx + 782, wy + 165, wx + 782, wy + 195, stroke=C_ZONE_STROKE, sw=2.0)
    c.line(wx + 782, wy + 165, wx + 987, wy + 165, stroke=C_MUTED, sw=1.6, dash="5,3")
    c.line(wx + 987, wy + 165, wx + 987, wy + 195, stroke=C_MUTED, sw=1.6, dash="5,3")
    c.text(wx + 24, wy + 306, "MECHANICAL NOTE: Sealed brushless spindle columns w/ POM oil-impregnated glides & PWM soft-ramp deliver silent (<45 dB) hydraulic-smooth motion", size=9.2, fill=C_BORDER, weight="700")
    c.text(wx + 24, wy + 322, "with ZERO oil leakage, ZERO drift under 160 kg static load (self-locking worm gear), and ±0.5 mm closed-loop multi-leg synchronization.", size=9.2, fill=C_MUTED)

    ax, ay = 515.0, 505.0
    c.view_header(ax, 475, f"VIEW C — AUTOMATED ENGINEERING VERIFICATION CERTIFICATE ({audit['total_checks']}/{audit['total_checks']} PASSED)", "Machine-Checked Dimensional, Structural, Ergonomic & Collision Proof (Zero Discrepancies)")
    tw, row_h = 1110, 29
    c.rect(ax, ay + 12, tw, 28, fill="#0F172A", stroke="#0F172A", sw=1.0)
    for cx_t, lbl in [(ax + 10, "CODE"), (ax + 145, "VERIFICATION CHECK"), (ax + 540, "MEASURED / COMPUTED"), (ax + 820, "REQUIREMENT"), (ax + 1045, "STATUS")]:
        c.text(cx_t, ay + 30, lbl, size=9.2, fill="#FFFFFF", weight="700", mono=True)
    ry = ay + 40
    for idx, chk in enumerate(audit["checks"]):
        c.rect(ax, ry, tw, row_h, fill="#FFFFFF" if idx % 2 == 0 else "#F8FAFC", stroke="#E2E8F0", sw=0.8)
        c.text(ax + 10, ry + 18, chk["code"], size=8.4, fill=C_DIM, weight="700", mono=True)
        c.text(ax + 145, ry + 18, chk["title"][:52], size=8.8, fill=C_OBJ, weight="600")
        c.text(ax + 540, ry + 18, chk["measured"][:42], size=8.4, fill=C_OBJ, mono=True)
        c.text(ax + 820, ry + 18, chk["requirement"][:32], size=8.2, fill=C_MUTED)
        c.rect(ax + 1040, ry + 5, 58, 18, fill="#DCFCE7", stroke="#16A34A", sw=1.0, rx=3)
        c.text(ax + 1069, ry + 17.5, chk["status"], size=8.5, fill="#15803D", weight="700", anchor="middle", mono=True)
        ry += row_h

    c.note_box(65.0, 765.0, 420.0, "WORKSHOP QC & TEST PROTOCOL", [
        "1. STEEL: ISO 2768-m (±0.5 mm cut, ±0.2 mm laser slots).",
        "   Powder coat 70–90 µm, adhesion ASTM D3359 5B.",
        "2. TIMBER: Kiln 8–10% MC; flatness <= 0.5 mm over 1800 mm;",
        "   All M6 brass inserts flush-recessed 0.5 mm below underside.",
        "3. MODULAR RAIL FIT TEST: CPU Rack, File Rack & Drawer",
        "   hook, slide smoothly & hand-lock on BOTH rails in <30 sec.",
        "4. LIFT CYCLING: 10× full 650–1,250 mm cycles under 100%",
        "   dynamic load; <= 45 dB @ 1 m & gyro stop <= 120 N.",
        "5. COMPLETE BOQ: Refer Sheets 08 & 09 + CSV Spreadsheets.",
    ])
    return c.render()


def wrap_two_lines(text: str, max_chars: int) -> Tuple[str, str]:
    if len(text) <= max_chars:
        return text, ""
    cut = text.rfind(" ", 0, max_chars)
    if cut <= 0:
        cut = max_chars
    l1 = text[:cut].strip()
    l2 = text[cut:].strip()
    if len(l2) > max_chars:
        cut2 = l2.rfind(" ", 0, max_chars - 1)
        l2 = (l2[:cut2] if cut2 > 0 else l2[:max_chars - 1]).strip() + "…"
    return l1, l2


def draw_boq_sheet(boq: Dict[str, Any], sheet_num: str, code: str, shape_filter: str) -> str:
    models = [d for d in boq["deskBoqs"] if d["shape"] == shape_filter]
    is_std = shape_filter == "standard"
    title = "Complete BOQ — Standard Desks (Base to Fully Fitted)" if is_std else "Complete BOQ — L-Shaped Desks & Finish Modifiers"
    subtitle = "Regular (1500×750) & Executive XL (1800×800) Base Desk + All 5 Modular Add-On Kits" if is_std else "Studio L (1600×1400) & Executive L (1800×1600) + 5 Desktop Finish Material Specs"
    c = CadCanvas(sheet_num, code, title, subtitle, "BOQ SCHEDULE (A3)")

    for idx, dm in enumerate(models):
        bx = 55.0 + idx * 800.0
        by = 62.0
        tw = 775.0
        c.view_header(bx, by, f"BOQ {idx+1} — {dm['name'].upper()} ({dm['dimensionsLabel']})",
                      f"Base Net Wt: {dm['baseNetWeightKg']} kg  ·  Fully Fitted Net Wt (All 5 Add-Ons): {dm['fullyFittedNetWeightKg']} kg")
        ty = by + 32
        c.rect(bx, ty, tw, 24, fill="#0F172A", stroke="#0F172A", sw=1.0)
        for ox, lbl in [(bx + 8, "CODE"), (bx + 98, "TRADE"), (bx + 185, "COMPONENT & SPECIFICATION"), (bx + 625, "QTY"), (bx + 678, "UNIT"), (bx + 722, "WT kg")]:
            c.text(ox, ty + 16, lbl, size=8.3, fill="#FFFFFF", weight="700", mono=True)
        ry = ty + 24
        rh = 27.5
        for r_i, it in enumerate(dm["baseItems"]):
            c.rect(bx, ry, tw, rh, fill="#FFFFFF" if r_i % 2 == 0 else "#F8FAFC", stroke="#E2E8F0", sw=0.7)
            c.text(bx + 8, ry + 13, it["code"], size=7.8, fill=C_DIM, weight="700", mono=True)
            c.text(bx + 98, ry + 13, it["trade"].replace("Carpentry/Steel", "Timber/Stl").replace("Carpentry/Hdw", "Joinery"), size=7.8, fill=C_MUTED, weight="600")
            d1, _ = wrap_two_lines(it["desc"], 66)
            s1, _ = wrap_two_lines(it["spec"], 74)
            c.text(bx + 185, ry + 11.5, d1, size=8.0, fill=C_OBJ, weight="600")
            c.text(bx + 185, ry + 23.0, s1, size=7.2, fill=C_MUTED)
            c.text(bx + 638, ry + 17, str(it["qty"]), size=8.3, fill=C_OBJ, weight="700", anchor="middle", mono=True)
            c.text(bx + 690, ry + 17, it["unit"], size=7.8, fill=C_MUTED, anchor="middle", mono=True)
            c.text(bx + 762, ry + 17, f"{it['qty'] * it['unitWtKg']:.1f}", size=8.1, fill=C_OBJ, anchor="end", mono=True)
            ry += rh
        py_bar = ry + 8
        c.rect(bx, py_bar, tw, 24, fill="#ECFDF5", stroke="#047857", sw=1.0, rx=3)
        short_names = ["Base", "+CPU", "+File", "+Drw", "+Arms", "FULL"]
        prog_str = " → ".join(f"{short_names[i]}: {st['cumNetWeightKg']}kg" for i, st in enumerate(dm["progressiveBuildSummary"]))
        c.text(bx + 10, py_bar + 15.5, f"PROGRESSIVE BUILD WEIGHTS:  {prog_str}", size=7.8, fill="#047857", weight="700", mono=True)

    by2 = 572.0
    if is_std:
        c.view_header(55.0, by2, "MODULAR ADD-ON KITS BOQ (INCREMENTAL — ADD TO ANY STANDARD OR L-SHAPED BASE DESK)", "Total All 5 Add-Ons (w/ Dual Arm): +18.9 kg · Tool-Free User Installation & Removal")
        ty2 = by2 + 30
        col_w = 775.0
        cur_y = [ty2, ty2]
        for k_i, kit in enumerate(boq["addonKits"]):
            col = 0 if k_i < 3 else 1
            kx = 55.0 + col * 800.0
            ky = cur_y[col]
            c.rect(kx, ky, col_w, 22, fill="#1E293B", stroke="#1E293B", sw=1.0)
            c.text(kx + 10, ky + 14.5, f"{kit['stage'].upper()} ({kit['sku']}) — {kit['title']} · +{kit['totalWeightKg']} kg", size=8.3, fill="#FFFFFF", weight="700", mono=True)
            ry = ky + 22
            for r_i, it in enumerate(kit["items"]):
                c.rect(kx, ry, col_w, 23, fill="#FFFFFF" if r_i % 2 == 0 else "#F8FAFC", stroke="#E2E8F0", sw=0.6)
                c.text(kx + 8, ry + 15, it["code"], size=7.6, fill=C_DIM, weight="700", mono=True)
                d1, _ = wrap_two_lines(it["desc"], 55)
                sp1, _ = wrap_two_lines(it["spec"], 34)
                c.text(kx + 95, ry + 15, d1, size=7.8, fill=C_OBJ, weight="600")
                c.text(kx + 495, ry + 15, sp1, size=7.2, fill=C_MUTED)
                c.text(kx + 720, ry + 15, f"{it['qty']} {it['unit']}", size=7.8, fill=C_OBJ, weight="700", anchor="end", mono=True)
                c.text(kx + 768, ry + 15, f"{it['qty']*it['unitWtKg']:.2f}kg", size=7.6, fill=C_MUTED, anchor="end", mono=True)
                ry += 23
            cur_y[col] = ry + 10
    else:
        c.view_header(55.0, by2 + 30, "TABLETOP FINISH MATERIAL MODIFIER BOQ (APPLIES TO ALL 4 DESK SIZES)", "Exact Staves, Coatings, Anti-Warp C-Channels & Stone Datum Spacer Pads")
        ty2 = by2 + 60
        tw_l = 980.0
        c.rect(55.0, ty2, tw_l, 24, fill="#0F172A", stroke="#0F172A", sw=1.0)
        for ox, lbl in [(63, "FINISH"), (255, "SLAB / CORE SPECIFICATION"), (605, "COATING / EDGING"), (805, "ANTI-WARP / DATUM")]:
            c.text(ox, ty2 + 16, lbl, size=8.4, fill="#FFFFFF", weight="700", mono=True)
        ry = ty2 + 24
        for idx, fm in enumerate(boq["finishModifiers"]):
            c.rect(55.0, ry, tw_l, 44, fill="#FFFFFF" if idx % 2 == 0 else "#F8FAFC", stroke="#E2E8F0", sw=0.7)
            n1, n2 = wrap_two_lines(fm["name"], 26)
            s1, s2 = wrap_two_lines(fm["slabSpec"], 52)
            co1, co2 = wrap_two_lines(fm["coating"], 30)
            aw1, aw2 = wrap_two_lines(fm["datumPads"] if fm["finishId"] == "stone" else fm["antiWarp"], 32)
            c.text(63, ry + 17, n1, size=8.0, fill=C_WOOD_STROKE, weight="700")
            if n2: c.text(63, ry + 32, n2, size=7.6, fill=C_WOOD_STROKE)
            c.text(255, ry + 17, s1, size=7.8, fill=C_OBJ)
            if s2: c.text(255, ry + 32, s2, size=7.4, fill=C_MUTED)
            c.text(605, ry + 17, co1, size=7.8, fill=C_OBJ)
            if co2: c.text(605, ry + 32, co2, size=7.4, fill=C_MUTED)
            c.text(805, ry + 17, aw1, size=7.7, fill=C_DIM, weight="600")
            if aw2: c.text(805, ry + 32, aw2, size=7.3, fill=C_MUTED)
            ry += 44

        mx, my = 1055.0, by2 + 30
        c.view_header(mx, my, "MASTER BUILD MATRIX (BASE -> FULLY FITTED)", "Payload Margin Proven Across All 4 Models")
        ty3 = my + 30
        tw_r = 570.0
        c.rect(mx, ty3, tw_r, 24, fill="#0F172A", stroke="#0F172A", sw=1.0)
        for ox, lbl in [(mx + 8, "DESK MODEL"), (mx + 225, "BASE WT"), (mx + 300, "FULL WT"), (mx + 380, "RATED"), (mx + 455, "USER PAYLOAD")]:
            c.text(ox, ty3 + 16, lbl, size=8.2, fill="#FFFFFF", weight="700", mono=True)
        ry3 = ty3 + 24
        short_model_labels = {
            "std-regular": "Standard Regular",
            "std-xl": "Standard Executive XL",
            "lshape-studio": "L-Shaped Studio L",
            "lshape-xl": "L-Shaped Executive L",
        }
        for idx, dm in enumerate(boq["deskBoqs"]):
            c.rect(mx, ry3, tw_r, 36, fill="#FFFFFF" if idx % 2 == 0 else "#F8FAFC", stroke="#E2E8F0", sw=0.7)
            c.text(mx + 8, ry3 + 16, short_model_labels.get(dm["modelId"], dm["name"]), size=8.4, fill=C_OBJ, weight="700")
            c.text(mx + 8, ry3 + 29, dm["dimensionsLabel"], size=7.5, fill=C_MUTED, mono=True)
            c.text(mx + 225, ry3 + 22, f"{dm['baseNetWeightKg']} kg", size=8.4, fill=C_OBJ, mono=True)
            c.text(mx + 300, ry3 + 22, f"{dm['fullyFittedNetWeightKg']} kg", size=8.4, fill=C_DIM, weight="700", mono=True)
            c.text(mx + 380, ry3 + 22, f"{int(dm['progressiveBuildSummary'][0]['ratedCapacityKg'])} kg", size=8.4, fill=C_OBJ, mono=True)
            rem = dm["progressiveBuildSummary"][-1]["remainingPayloadKg"]
            c.text(mx + 455, ry3 + 22, f"{rem:.1f} kg free", size=8.4, fill=C_ZONE_STROKE, weight="700", mono=True)
            ry3 += 36

    return c.render()


# ==============================================================================
# 6. TRUE 1:1 MILLIMETER AUTOCAD / CNC DXF R12 GENERATOR
# ==============================================================================

class DxfWriter:
    def __init__(self):
        self.entities: List[str] = []
        self.layers = {"DESKTOP_OUTLINE": 30, "STEEL_RAILS": 5, "CNC_INSERTS_M6": 1, "C_CHANNELS": 2, "LEG_COLUMNS": 8, "CABLE_TRAY": 4, "ADDON_ZONES": 3, "CONTROLLER_POCKET": 6, "ANNOTATIONS": 7}

    def line(self, layer: str, x1: float, y1: float, x2: float, y2: float):
        self.entities.append(f"0\nLINE\n8\n{layer}\n10\n{x1:.3f}\n20\n{y1:.3f}\n30\n0.0\n11\n{x2:.3f}\n21\n{y2:.3f}\n31\n0.0\n")

    def rect(self, layer: str, x: float, y: float, w: float, h: float):
        self.line(layer, x, y, x + w, y)
        self.line(layer, x + w, y, x + w, y + h)
        self.line(layer, x + w, y + h, x, y + h)
        self.line(layer, x, y + h, x, y)

    def circle(self, layer: str, cx: float, cy: float, r: float):
        self.entities.append(f"0\nCIRCLE\n8\n{layer}\n10\n{cx:.3f}\n20\n{cy:.3f}\n30\n0.0\n40\n{r:.3f}\n")

    def text(self, layer: str, x: float, y: float, h: float, txt: str):
        self.entities.append(f"0\nTEXT\n8\n{layer}\n10\n{x:.3f}\n20\n{y:.3f}\n30\n0.0\n40\n{h:.2f}\n1\n{txt.replace(chr(10), ' ')}\n")

    def render(self) -> str:
        header = "0\nSECTION\n2\nHEADER\n9\n$ACADVER\n1\nAC1009\n9\n$INSUNITS\n70\n4\n0\nENDSEC\n"
        tables = ["0\nSECTION\n2\nTABLES\n0\nTABLE\n2\nLAYER\n70\n" + str(len(self.layers)) + "\n"]
        for name, color in self.layers.items():
            tables.append(f"0\nLAYER\n2\n{name}\n70\n0\n62\n{color}\n6\nCONTINUOUS\n")
        tables.append("0\nENDTAB\n0\nENDSEC\n")
        return header + "".join(tables) + "0\nSECTION\n2\nENTITIES\n" + "".join(self.entities) + "0\nENDSEC\n0\nEOF\n"


def generate_dxf_files() -> List[Dict[str, str]]:
    files = []
    for m in [d for d in DESK_MODELS if d["shape"] == "standard"]:
        dxf = DxfWriter()
        W, D = m["width_mm"], m["depth_mm"]
        dxf.rect("DESKTOP_OUTLINE", 0, 0, W, D)
        dxf.rect("STEEL_RAILS", 90, m["front_rail_y_mm"][0], W - 180, 45)
        dxf.rect("STEEL_RAILS", 90, m["rear_rail_y_mm"][0], W - 180, 45)
        tx0, tx1 = m["cable_tray_x_mm"]
        dxf.rect("CABLE_TRAY", tx0, m["cable_tray_y_mm"][0], tx1 - tx0, 115)
        dxf.rect("CABLE_TRAY", tx0, m["rgb_y_mm"][0], tx1 - tx0, 15)
        for lx in m["leg_x_centers_mm"]:
            ly = m["leg_y_from_front_mm"]
            dxf.rect("LEG_COLUMNS", lx - 35, ly - 35, 70, 70)
            dxf.rect("STEEL_RAILS", lx - 42, 60, 84, 445)
        for ix in [135.0, 450.0, W / 2.0, W - 450.0, W - 135.0]:
            for iy in [97.5, 462.5]:
                dxf.circle("CNC_INSERTS_M6", ix, iy, 4.4)
        for cx_mm in m["c_channel_x_centers_mm"]:
            dxf.rect("C_CHANNELS", cx_mm - 19, 55, 38, m["c_channel_length_mm"])
        kx0, kx1 = m["controller_x_mm"]
        dxf.rect("CONTROLLER_POCKET", kx0, 0, kx1 - kx0, 28)
        fz, dz, cz = m["addon_zones"]["file_rack_x"], m["addon_zones"]["drawer_x"], m["addon_zones"]["cpu_rack_x"]
        dxf.rect("ADDON_ZONES", fz[0], 102, fz[1] - fz[0], 366)
        dxf.rect("ADDON_ZONES", dz[0], 100, dz[1] - dz[0], 310)
        dxf.rect("ADDON_ZONES", cz[0], 85, cz[1] - cz[0], 395)
        dxf.text("ANNOTATIONS", 20, D + 30, 22, f"{m['sku_prefix']} 1:1 MM UNDERSIDE CNC & FRAME LAYOUT")
        fname = f"{m['id']}-{int(W)}x{int(D)}.dxf"
        (DXF_DIR / fname).write_text(dxf.render(), encoding="utf-8")
        files.append({"filename": fname, "label": f"{m['name']} (1:1 mm CNC/CAD DXF)", "sheet": m["sheet_code"]})

    for m in [d for d in DESK_MODELS if d["shape"] == "lshape"]:
        dxf = DxfWriter()
        MW, MD, RW, RL, TD = m["main_width_mm"], m["main_depth_mm"], m["return_width_mm"], m["return_length_mm"], m["total_depth_mm"]
        rx0 = MW - RW
        dxf.rect("DESKTOP_OUTLINE", 0, 0, MW, MD)
        dxf.rect("DESKTOP_OUTLINE", rx0, MD, RW, RL)
        dxf.rect("STEEL_RAILS", 90, m["main_rear_rail_y_mm"][0], MW - 180, 45)
        dxf.rect("STEEL_RAILS", 90, m["main_front_rail_y_mm"][0], MW - 180, 45)
        for rx_a, _ in [m["ret_inner_rail_x_mm"], m["ret_outer_rail_x_mm"]]:
            dxf.rect("STEEL_RAILS", rx_a, m["main_rear_rail_y_mm"][1], 45, TD - 90 - m["main_rear_rail_y_mm"][1])
        dxf.rect("CABLE_TRAY", 210, m["main_cable_tray_y_mm"][0], MW - 420, 115)
        dxf.rect("CABLE_TRAY", m["ret_cable_tray_x_mm"][0], MD + 40, m["ret_cable_tray_x_mm"][1] - m["ret_cable_tray_x_mm"][0], RL - 180)
        for lg in m["leg_coords_xy_mm"]:
            dxf.rect("LEG_COLUMNS", lg["x"] - 35, lg["y"] - 35, 70, 70)
        for base_x in [0.0, rx0]:
            for frac in [0.22, 0.50, 0.78]:
                bx = base_x + RW * frac
                dxf.circle("CNC_INSERTS_M6", bx, MD - 45, 17.5)
                if base_x == rx0:
                    dxf.circle("CNC_INSERTS_M6", bx, MD + 45, 17.5)
        dxf.text("ANNOTATIONS", 20, -40, 22, f"{m['sku_prefix']} 1:1 MM L-SHAPE CNC & 3-LEG FRAME")
        fname = f"{m['id']}-{int(MW)}x{int(TD)}.dxf"
        (DXF_DIR / fname).write_text(dxf.render(), encoding="utf-8")
        files.append({"filename": fname, "label": f"{m['name']} (1:1 mm CNC/CAD DXF)", "sheet": m["sheet_code"]})

    dxf_r = DxfWriter()
    pts = [(-34, 0), (34, 0), (34, -3), (22.5, -3), (22.5, -35), (7.5, -35), (7.5, -32), (19.5, -32), (19.5, -3), (-19.5, -3), (-19.5, -32), (-7.5, -32), (-7.5, -35), (-22.5, -35), (-22.5, -3), (-34, -3), (-34, 0)]
    for i in range(len(pts) - 1):
        dxf_r.line("STEEL_RAILS", pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1])
    dxf_r.rect("DESKTOP_OUTLINE", -65, 0, 130, 30)
    dxf_r.rect("CNC_INSERTS_M6", -4.4, 0, 8.8, 17)
    dxf_r.text("ANNOTATIONS", -65, 38, 4.0, "VANTAGE 45x35x3.0 MM CRCA MODULAR RAIL 1:1 PROFILE")
    (DXF_DIR / "modular-rail-45x35x3-profile.dxf").write_text(dxf_r.render(), encoding="utf-8")
    files.append({"filename": "modular-rail-45x35x3-profile.dxf", "label": "Modular Steel Rail 45×35×3.0 Profile (1:1 mm DXF)", "sheet": "VNT-BP-05"})

    dxf_a = DxfWriter()
    dxf_a.rect("STEEL_RAILS", 0, 0, 260, 395)
    dxf_a.circle("CNC_INSERTS_M6", 45, 20, 4.5)
    dxf_a.circle("CNC_INSERTS_M6", 215, 20, 4.5)
    dxf_a.line("C_CHANNELS", 0, 385, 260, 385)
    for hx in [35, 225]:
        for hy in [95, 315]:
            dxf_a.circle("ADDON_ZONES", hx, hy, 3.3)
    dxf_a.text("ANNOTATIONS", 0, 415, 10, "UNIVERSAL QUICK-RELEASE CARRIER (260x395 MM, 365 MM RAIL PITCH, 3.0 MM CRCA)")
    (DXF_DIR / "universal-addon-carrier-260x395.dxf").write_text(dxf_a.render(), encoding="utf-8")
    files.append({"filename": "universal-addon-carrier-260x395.dxf", "label": "Universal Add-On Quick-Release Carrier Plate (Laser DXF)", "sheet": "VNT-BP-06"})
    return files


# ==============================================================================
# 7. PER-BUILD & MASTER COMPLETE BOQ CSV EXPORTS
# ==============================================================================

def generate_boq_csvs(boq: Dict[str, Any]) -> Tuple[str, List[Dict[str, str]]]:
    master_rows = [["Build Model", "Build Configuration Stage", "Part Code", "Trade", "Component Description", "Material & Dimensions Spec", "Qty", "Unit", "Unit Wt (kg)", "Ext. Wt (kg)"]]
    per_build_files = []

    for dm in boq["deskBoqs"]:
        b_rows = [["Build Stage", "Part Code", "Trade", "Component Description", "Material & Dimensions Spec", "Qty", "Unit", "Unit Wt (kg)", "Ext. Wt (kg)"]]
        for it in dm["baseItems"]:
            ext = round(it["qty"] * it["unitWtKg"], 2)
            row = ["0 · Base Desk", it["code"], it["trade"], it["desc"], it["spec"], it["qty"], it["unit"], it["unitWtKg"], ext]
            b_rows.append(row)
            master_rows.append([dm["name"], *row])
        for kit in boq["addonKits"]:
            for it in kit["items"]:
                ext = round(it["qty"] * it["unitWtKg"], 2)
                row = [f"{kit['stage']} ({kit['sku']})", it["code"], it["trade"], it["desc"], it["spec"], it["qty"], it["unit"], it["unitWtKg"], ext]
                b_rows.append(row)
                master_rows.append([dm["name"], *row])
        # Totals rows
        b_rows.append(["SUMMARY", "BASE-TOTAL", "All Trades", f"{dm['name']} — BASE DESK ONLY", dm["dimensionsLabel"], 1, "desk", dm["baseNetWeightKg"], dm["baseNetWeightKg"]])
        b_rows.append(["SUMMARY", "FULL-TOTAL", "All Trades", f"{dm['name']} — FULLY FITTED (Base + All 5 Add-Ons)", f"{dm['dimensionsLabel']} + CPU + File + Drawer + Dual Arm + RGB", 1, "desk", dm["fullyFittedNetWeightKg"], dm["fullyFittedNetWeightKg"]])

        fname = f"BOQ-{dm['modelId']}-Base-to-Fully-Fitted.csv"
        with open(BOQ_DIR / fname, "w", newline="", encoding="utf-8") as f:
            csv.writer(f).writerows(b_rows)
        per_build_files.append({"filename": fname, "modelId": dm["modelId"], "label": f"{dm['name']} — Complete BOQ (Base -> Fully Fitted .CSV)"})

    # Add Finish Modifiers section to Master BOQ
    master_rows.append([])
    master_rows.append(["FINISH MODIFIERS (ALL 4 DESK MODELS)", "Finish ID", "Finish Name", "Slab / Core Spec", "Coating / Edging", "Anti-Warp Hardware", "Datum Spacer Pads", "", "", ""])
    for fm in boq["finishModifiers"]:
        master_rows.append(["Finish Option", fm["finishId"], fm["name"], fm["slabSpec"], fm["coating"], fm["antiWarp"], fm["datumPads"], "", "", ""])

    master_name = "VANTAGE-Master-Complete-BOQ-All-Builds-Rev1.0.csv"
    with open(BOQ_DIR / master_name, "w", newline="", encoding="utf-8") as f:
        csv.writer(f).writerows(master_rows)
    return master_name, per_build_files


# ==============================================================================
# 8. CHROME HEADLESS A3 LANDSCAPE VECTOR PDF RENDERER
# ==============================================================================

def render_pdf_from_svgs(svg_paths: List[Path], pdf_out: Path):
    pages_html = []
    for sp in svg_paths:
        svg_text = sp.read_text(encoding="utf-8")
        if svg_text.startswith("<?xml"):
            svg_text = svg_text.split("?>", 1)[1].strip()
        pages_html.append(f'<div class="sheet">{svg_text}</div>')
    html = f"""<!DOCTYPE html><html><head><meta charset="utf-8"><style>
@page {{ size: 420mm 297mm; margin: 0; }}
html, body {{ margin: 0; padding: 0; background: #ffffff; }}
.sheet {{ width: 420mm; height: 297mm; page-break-after: always; break-after: page; overflow: hidden; }}
.sheet:last-child {{ page-break-after: auto; break-after: auto; }}
.sheet svg {{ width: 420mm; height: 297mm; display: block; }}
</style></head><body>{"".join(pages_html)}</body></html>"""
    tmp_html = HTML_TMP / f"{pdf_out.stem}.html"
    tmp_html.write_text(html, encoding="utf-8")
    res = subprocess.run([
        "/usr/bin/google-chrome", "--headless=new", "--no-sandbox", "--disable-gpu",
        "--disable-dev-shm-usage", "--no-pdf-header-footer", f"--print-to-pdf={pdf_out}", tmp_html.as_uri()
    ], capture_output=True, text=True, timeout=60)
    if res.returncode != 0 or not pdf_out.exists():
        raise RuntimeError(f"Chrome PDF generation failed for {pdf_out.name}: {res.stderr}")


def main():
    print("1/7 Running Automated Engineering & Carpentry Verification Audit...")
    audit = run_engineering_audit()
    print(f"    PASSED {audit['total_checks']}/{audit['total_checks']} strict mechanical, structural & ergonomic checks!")

    print("2/7 Building Complete Per-Build Bill of Quantities (Base Desk -> Fully Fitted)...")
    boq = build_boq_catalog()

    print("3/7 Generating 9 ISO A3 Landscape Vector Blueprints & BOQ Sheets (SVG)...")
    sheets_meta = [
        {"id": "VNT-BP-01", "sheetNo": "01", "category": "Standard Desk", "title": "Standard Desk — Regular (1500 × 750 mm)", "subtitle": "2-Leg Hydraulic Frame, CNC Insert Grid, Elevations & Section A-A", "sku": "VNT-STD-REGULAR", "svg": "VNT-BP-01-Standard-Regular-1500x750.svg", "pdf": "VNT-BP-01-Standard-Regular-1500x750.pdf", "dxf": "std-regular-1500x750.dxf", "content": draw_standard_desk_sheet(DESK_MODELS[0], "01")},
        {"id": "VNT-BP-02", "sheetNo": "02", "category": "Standard Desk", "title": "Standard Desk — Executive XL (1800 × 800 mm)", "subtitle": "2-Leg 1460 mm Span, 3× Anti-Warp C-Channels & 910 mm Knee Bay", "sku": "VNT-STD-XL", "svg": "VNT-BP-02-Standard-XL-1800x800.svg", "pdf": "VNT-BP-02-Standard-XL-1800x800.pdf", "dxf": "std-xl-1800x800.dxf", "content": draw_standard_desk_sheet(DESK_MODELS[1], "02")},
        {"id": "VNT-BP-03", "sheetNo": "03", "category": "L-Shaped Desk", "title": "L-Shaped Desk — Studio L (1600 × 1400 mm)", "subtitle": "3-Column Reversible 90° Butt Joinery, CG Triangle & Dual-Wing 365 mm Rails", "sku": "VNT-LSH-REGULAR", "svg": "VNT-BP-03-LShape-Studio-1600x1400.svg", "pdf": "VNT-BP-03-LShape-Studio-1600x1400.pdf", "dxf": "lshape-studio-1600x1400.dxf", "content": draw_lshape_desk_sheet(DESK_MODELS[2], "03")},
        {"id": "VNT-BP-04", "sheetNo": "04", "category": "L-Shaped Desk", "title": "L-Shaped Desk — Executive L (1800 × 1600 mm)", "subtitle": "3-Column 160 kg Corner Chassis, Cantilever Corner & Reversible Joinery", "sku": "VNT-LSH-XL", "svg": "VNT-BP-04-LShape-Executive-1800x1600.svg", "pdf": "VNT-BP-04-LShape-Executive-1800x1600.pdf", "dxf": "lshape-xl-1800x1600.dxf", "content": draw_lshape_desk_sheet(DESK_MODELS[3], "04")},
        {"id": "VNT-BP-05", "sheetNo": "05", "category": "Modular Rail", "title": "Quick-Release Steel Under-Frame & Clamp (1:1 Detail)", "subtitle": "45×35×3.0 CRCA Rail, Captive J-Hook, Knurled M8 Knob & Wood Slotting", "sku": "FRM-RAIL-4535", "svg": "VNT-BP-05-Modular-Steel-Rail-Detail.svg", "pdf": "VNT-BP-05-Modular-Steel-Rail-Detail.pdf", "dxf": "modular-rail-45x35x3-profile.dxf", "content": draw_modular_rail_detail_sheet()},
        {"id": "VNT-BP-06", "sheetNo": "06", "category": "Modular Add-Ons", "title": "All 5 Modular Add-Ons — Fabrication Schematics", "subtitle": "CPU Rack, Rail File Rack, Utility Drawer, Monitor Arms & Diffused RGB", "sku": "MOD-ADDONS-ALL", "svg": "VNT-BP-06-Modular-AddOns-Schematics.svg", "pdf": "VNT-BP-06-Modular-AddOns-Schematics.pdf", "dxf": "universal-addon-carrier-260x395.dxf", "content": draw_addons_sheet()},
        {"id": "VNT-BP-07", "sheetNo": "07", "category": "Hydraulics & QC", "title": "Hydraulic-Smooth Lift, Sync Wiring & QC Audit", "subtitle": "3-Stage Telescoping Cutaway, 2/3-Leg Hall Sync & Verification Certificate", "sku": "LIFT-SYNC-650-1250", "svg": "VNT-BP-07-Hydraulic-Lift-Wiring-QC.svg", "pdf": "VNT-BP-07-Hydraulic-Lift-Wiring-QC.pdf", "dxf": None, "content": draw_hydraulic_electrical_sheet(audit)},
        {"id": "VNT-BP-08", "sheetNo": "08", "category": "Complete BOQ", "title": "Complete BOQ — Standard Desks & Add-On Kits", "subtitle": "Standard Regular & XL Base Desk -> Progressive Add-Ons -> Fully Fitted", "sku": "BOQ-STANDARD", "svg": "VNT-BP-08-BOQ-Standard-and-AddOns.svg", "pdf": "VNT-BP-08-BOQ-Standard-and-AddOns.pdf", "dxf": None, "content": draw_boq_sheet(boq, "08", "VNT-BP-08", "standard")},
        {"id": "VNT-BP-09", "sheetNo": "09", "category": "Complete BOQ", "title": "Complete BOQ — L-Shaped Desks & Finish Modifiers", "subtitle": "Studio L & Executive L Base -> Fully Fitted + All 5 Finish Material Specs", "sku": "BOQ-LSHAPE", "svg": "VNT-BP-09-BOQ-LShape-and-Finishes.svg", "pdf": "VNT-BP-09-BOQ-LShape-and-Finishes.pdf", "dxf": None, "content": draw_boq_sheet(boq, "09", "VNT-BP-09", "lshape")},
    ]

    svg_paths = []
    for s in sheets_meta:
        p = SVG_DIR / s["svg"]
        p.write_text(s["content"], encoding="utf-8")
        # Copy crisp SVG preview into public/blueprints/ for the front-end "For the Geeks" viewer
        shutil.copy2(p, PUBLIC_BP_DIR / s["svg"])
        svg_paths.append(p)
        del s["content"]

    print("4/7 Generating 6 True 1:1 mm AutoCAD / CNC DXF R12 Files...")
    dxf_files = generate_dxf_files()

    print("5/7 Exporting Master + Per-Build BOQ CSVs & AI-Verifiable Spec JSON...")
    master_boq_csv, per_build_boqs = generate_boq_csvs(boq)
    full_spec = {
        "brand": "VANTAGE Architectural Workspaces",
        "revision": SPEC_REV,
        "date": SPEC_DATE,
        "units": {"length": "mm", "mass": "kg", "force": "N", "stress": "MPa"},
        "verticalStackUp": VERTICAL_STACK,
        "modularSteelRailSystem": RAIL_SYSTEM,
        "deskModels": DESK_MODELS,
        "modularAddons": ADDONS,
        "completeBillOfQuantities": boq,
        "engineeringVerificationAudit": audit,
    }
    spec_json_name = "VANTAGE-Production-Engineering-Spec-and-BOQ-Rev1.0.json"
    (SPEC_DIR / spec_json_name).write_text(json.dumps(full_spec, indent=2), encoding="utf-8")

    print("6/7 Rendering 9 Individual A3 PDFs + Combined 9-Sheet Production Blueprint & BOQ Dossier PDF...")
    for s, sp in zip(sheets_meta, svg_paths):
        render_pdf_from_svgs([sp], PDF_DIR / s["pdf"])
    combined_pdf_name = "VANTAGE-Complete-Production-Blueprints-and-BOQ-9-Sheets-A3-Rev1.0.pdf"
    render_pdf_from_svgs(svg_paths, PDF_DIR / combined_pdf_name)

    print("7/7 Bundling Complete Production Package (.zip) & Manifest...")
    zip_name = "VANTAGE-Complete-Production-Pack-Rev1.0.zip"
    zip_path = OUT_DIR / zip_name
    with zipfile.ZipFile(zip_path, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        zf.write(PDF_DIR / combined_pdf_name, f"01-PDF-Blueprints-and-BOQ-A3/{combined_pdf_name}")
        for s in sheets_meta:
            zf.write(PDF_DIR / s["pdf"], f"01-PDF-Blueprints-and-BOQ-A3/Individual-Sheets/{s['pdf']}")
            zf.write(SVG_DIR / s["svg"], f"03-Vector-SVG/{s['svg']}")
        for df in dxf_files:
            zf.write(DXF_DIR / df["filename"], f"02-AutoCAD-CNC-DXF-1to1-mm/{df['filename']}")
        zf.write(BOQ_DIR / master_boq_csv, f"04-Complete-BOQ-CSV/{master_boq_csv}")
        for pb in per_build_boqs:
            zf.write(BOQ_DIR / pb["filename"], f"04-Complete-BOQ-CSV/Per-Build/{pb['filename']}")
        zf.write(SPEC_DIR / spec_json_name, f"05-AI-Verification-Spec-JSON/{spec_json_name}")

    for f in HTML_TMP.glob("*"):
        f.unlink()
    HTML_TMP.rmdir()

    file_registry = {
        zip_name: {"rel": zip_name, "mime": "application/zip"},
        combined_pdf_name: {"rel": f"pdf/{combined_pdf_name}", "mime": "application/pdf"},
        master_boq_csv: {"rel": f"boq/{master_boq_csv}", "mime": "text/csv; charset=utf-8"},
        spec_json_name: {"rel": f"spec/{spec_json_name}", "mime": "application/json; charset=utf-8"},
    }
    for s in sheets_meta:
        file_registry[s["svg"]] = {"rel": f"svg/{s['svg']}", "mime": "image/svg+xml"}
        file_registry[s["pdf"]] = {"rel": f"pdf/{s['pdf']}", "mime": "application/pdf"}
    for df in dxf_files:
        file_registry[df["filename"]] = {"rel": f"dxf/{df['filename']}", "mime": "application/dxf"}
    for pb in per_build_boqs:
        file_registry[pb["filename"]] = {"rel": f"boq/{pb['filename']}", "mime": "text/csv; charset=utf-8"}

    manifest = {
        "revision": SPEC_REV,
        "generatedAt": SPEC_DATE,
        "completeZip": {"filename": zip_name, "sizeBytes": zip_path.stat().st_size, "label": "Complete Production Pack (.ZIP — 9 A3 PDFs, 6 CNC DXFs, 9 SVGs, All BOQ CSVs & AI Spec JSON)"},
        "combinedPdf": {"filename": combined_pdf_name, "sizeBytes": (PDF_DIR / combined_pdf_name).stat().st_size, "label": "Complete 9-Sheet Blueprint & BOQ Dossier (Print-Ready A3 Vector PDF)"},
        "masterBoqCsv": {"filename": master_boq_csv, "sizeBytes": (BOQ_DIR / master_boq_csv).stat().st_size, "label": "Master Complete BOQ — All 4 Builds Base to Fully Fitted (.CSV)"},
        "perBuildBoqs": per_build_boqs,
        "specJson": {"filename": spec_json_name, "sizeBytes": (SPEC_DIR / spec_json_name).stat().st_size, "label": "AI-Verifiable Engineering Spec, Coordinates & BOQ (.JSON)"},
        "sheets": sheets_meta,
        "dxfFiles": dxf_files,
        "boq": boq,
        "audit": audit,
        "fileRegistry": file_registry,
    }
    (OUT_DIR / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")

    # Also write lightweight public metadata for front-end "For the Geeks" viewer (SVGs + audit summary + BOQ summary)
    public_geek_meta = {
        "revision": SPEC_REV,
        "sheets": [{"id": s["id"], "sheetNo": s["sheetNo"], "category": s["category"], "title": s["title"], "subtitle": s["subtitle"], "svgUrl": f"/blueprints/{s['svg']}"} for s in sheets_meta],
        "audit": audit,
        "boqSummary": [
            {
                "modelId": dm["modelId"],
                "name": dm["name"],
                "dimensionsLabel": dm["dimensionsLabel"],
                "baseNetWeightKg": dm["baseNetWeightKg"],
                "fullyFittedNetWeightKg": dm["fullyFittedNetWeightKg"],
                "baseItems": dm["baseItems"],
                "progressiveBuildSummary": dm["progressiveBuildSummary"],
            }
            for dm in boq["deskBoqs"]
        ],
        "addonKits": boq["addonKits"],
        "finishModifiers": boq["finishModifiers"],
    }
    (PUBLIC_BP_DIR / "public-schematics.json").write_text(json.dumps(public_geek_meta, indent=2), encoding="utf-8")
    print(f"DONE! Generated 9 A3 Blueprint & BOQ sheets, 6 DXFs, 5 BOQ CSVs & {zip_path.stat().st_size // 1024} KB production ZIP.")


if __name__ == "__main__":
    main()
