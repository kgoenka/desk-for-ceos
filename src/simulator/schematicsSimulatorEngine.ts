// Real-World Human Biomechanics, Kinematic Clearance & Parametric CAD Schematics Simulator Engine
// Units: millimeters (mm), kilograms (kg), Newtons (N), Megapascals (MPa), degrees (°)

export type SimDeskModelId = 'std-regular' | 'std-xl' | 'lshape-studio' | 'lshape-xl';
export type BodyBuild = 'slender' | 'average' | 'broad';
export type Handedness = 'right' | 'left';
export type PostureMode = 'seated' | 'standing' | 'installing-addon';
export type ChairArmrestMode = 'adjustable' | 'high-fixed' | 'none';

export type UndersideBaySlot =
  | 'off'
  | 'left'
  | 'center'
  | 'right'
  | 'return-corner'
  | 'return-end'
  | 'floor-disconnected';

export type CpuCaseProfileId = 'sff' | 'mid-tower' | 'full-tower' | 'super-tower';
export type DrawerSlot = 'off' | 'center' | 'left-shift' | 'right-shift' | 'return-wing';
export type MonitorSetupId =
  | 'laptop-only'
  | 'desk-stand-34'
  | 'single-arm'
  | 'dual-arm'
  | 'ultrawide-49-heavy';

export interface SchematicParams {
  deskModelId: SimDeskModelId;
  lReturnSide: 'right' | 'left';
  deskHeightMm: number;           // 650 - 1250
  frontRailSetbackMm: number;     // 40 - 140 (canonical: 75)
  railPitchMm: number;            // 270 - 430 (canonical: 365)
  railHeightMm: number;           // 25 - 55 (canonical: 35)
  legInsetMm: number;             // 90 - 210 (canonical: 135)
  cableTrayDepthMm: number;       // 85 - 145 (canonical: 115)
  drawerHeightMm: number;         // 38 - 90 (canonical: 52)
  keypadMounting: 'right' | 'left' | 'dual-prerout';
  firmwareMinStopMm: number;      // 650 - 720 (canonical: 650, or 680 w/ full-tower)
}

export interface HumanState {
  statureCm: number;              // 150 - 198
  build: BodyBuild;
  handedness: Handedness;
  posture: PostureMode;
  userXOffsetMm: number;          // -260 .. +260 from seated center
  chairSwivelDeg: number;         // 0 .. 90 (for L-desk rotation)
  chairPullInMm: number;          // 40 .. 220 (thigh overlap under front desk edge)
  chairArmrest: ChairArmrestMode;
  leanLoadKg: number;             // 0 .. 65 kg front/corner user lean
  floorObstacleMm: number;        // 0 .. 50 mm (rug, footrest, floor cable raceway)
}

export interface EquippedSimAddons {
  cpuSlot: UndersideBaySlot;
  cpuCase: CpuCaseProfileId;
  fileSlot: Exclude<UndersideBaySlot, 'floor-disconnected'>;
  secondFileSlot: 'off' | 'right' | 'return-end';
  drawerSlot: DrawerSlot;
  drawerOpenPct: number;          // 0 .. 100 (220 mm full slide)
  monitorSetup: MonitorSetupId;
  monitorClampOverTray: boolean;  // Stress-test clamping directly behind tray zone
  rgbEquipped: boolean;
}

export interface SimulationState {
  schematic: SchematicParams;
  human: HumanState;
  addons: EquippedSimAddons;
}

export interface DeskGeometrySpec {
  id: SimDeskModelId;
  name: string;
  isLShape: boolean;
  mainWidthMm: number;
  mainDepthMm: number;
  returnWidthMm: number;
  returnLengthMm: number;
  totalDepthMm: number;
  legs: number;
  ratedStaticKg: number;
  slabWeightKg: number;
  frameBaseWeightKg: number;
}

export const DESK_SPECS: Record<SimDeskModelId, DeskGeometrySpec> = {
  'std-regular': {
    id: 'std-regular',
    name: 'Standard Desk — Regular (1500 × 750 mm)',
    isLShape: false,
    mainWidthMm: 1500,
    mainDepthMm: 750,
    returnWidthMm: 0,
    returnLengthMm: 0,
    totalDepthMm: 750,
    legs: 2,
    ratedStaticKg: 140,
    slabWeightKg: 21.5,
    frameBaseWeightKg: 32.5,
  },
  'std-xl': {
    id: 'std-xl',
    name: 'Standard Desk — Executive XL (1800 × 800 mm)',
    isLShape: false,
    mainWidthMm: 1800,
    mainDepthMm: 800,
    returnWidthMm: 0,
    returnLengthMm: 0,
    totalDepthMm: 800,
    legs: 2,
    ratedStaticKg: 140,
    slabWeightKg: 28.0,
    frameBaseWeightKg: 36.0,
  },
  'lshape-studio': {
    id: 'lshape-studio',
    name: 'L-Shaped Desk — Studio L (1600 × 1400 mm)',
    isLShape: true,
    mainWidthMm: 1600,
    mainDepthMm: 700,
    returnWidthMm: 600,
    returnLengthMm: 700,
    totalDepthMm: 1400,
    legs: 3,
    ratedStaticKg: 160,
    slabWeightKg: 29.5,
    frameBaseWeightKg: 48.5,
  },
  'lshape-xl': {
    id: 'lshape-xl',
    name: 'L-Shaped Desk — Executive L (1800 × 1600 mm)',
    isLShape: true,
    mainWidthMm: 1800,
    mainDepthMm: 750,
    returnWidthMm: 650,
    returnLengthMm: 850,
    totalDepthMm: 1600,
    legs: 3,
    ratedStaticKg: 160,
    slabWeightKg: 36.5,
    frameBaseWeightKg: 51.5,
  },
};

export const CPU_PROFILES: Record<
  CpuCaseProfileId,
  { label: string; heightMm: number; widthMm: number; outerCradleWidthMm: number; weightKg: number }
> = {
  sff: { label: 'Compact SFF (320×150 mm · 10 kg)', heightMm: 320, widthMm: 150, outerCradleWidthMm: 190, weightKg: 10 },
  'mid-tower': { label: 'Mid-Tower ATX (450×210 mm · 16 kg)', heightMm: 450, widthMm: 210, outerCradleWidthMm: 240, weightKg: 16 },
  'full-tower': { label: 'Full-Tower Workstation (540×240 mm · 24 kg)', heightMm: 540, widthMm: 240, outerCradleWidthMm: 260, weightKg: 24 },
  'super-tower': { label: 'Oversized E-ATX Super-Tower (585×268 mm · 29 kg)', heightMm: 585, widthMm: 268, outerCradleWidthMm: 290, weightKg: 29 },
};

export const MONITOR_PROFILES: Record<
  MonitorSetupId,
  { label: string; usesRearClamp: boolean; clampDepthMm: number; screenPlaneFromRearMm: number; weightKg: number; screenCenterAboveTopMm: number }
> = {
  'laptop-only': {
    label: '16" Laptop on Surface (No Arm)',
    usesRearClamp: false,
    clampDepthMm: 0,
    screenPlaneFromRearMm: 340,
    weightKg: 2.2,
    screenCenterAboveTopMm: 155,
  },
  'desk-stand-34': {
    label: '34" Display on Stock Stand (No Arm)',
    usesRearClamp: false,
    clampDepthMm: 0,
    screenPlaneFromRearMm: 235,
    weightKg: 8.5,
    screenCenterAboveTopMm: 270,
  },
  'single-arm': {
    label: 'Single Gas-Spring Monitor Arm (34" · 8 kg)',
    usesRearClamp: true,
    clampDepthMm: 75,
    screenPlaneFromRearMm: 85,
    weightKg: 11.4,
    screenCenterAboveTopMm: 335,
  },
  'dual-arm': {
    label: 'Dual Gas-Spring Monitor Arms (2× 34" · 15 kg)',
    usesRearClamp: true,
    clampDepthMm: 75,
    screenPlaneFromRearMm: 90,
    weightKg: 21.1,
    screenCenterAboveTopMm: 340,
  },
  'ultrawide-49-heavy': {
    label: 'Heavy 49" Curved Super-Ultrawide on Arm (21 kg total)',
    usesRearClamp: true,
    clampDepthMm: 88,
    screenPlaneFromRearMm: 115,
    weightKg: 21.0,
    screenCenterAboveTopMm: 345,
  },
};

export const CANONICAL_SCHEMATIC: SchematicParams = {
  deskModelId: 'std-regular',
  lReturnSide: 'right',
  deskHeightMm: 720,
  frontRailSetbackMm: 75,
  railPitchMm: 365,
  railHeightMm: 35,
  legInsetMm: 135,
  cableTrayDepthMm: 115,
  drawerHeightMm: 52,
  keypadMounting: 'dual-prerout',
  firmwareMinStopMm: 650,
};

export interface SimFinding {
  id: string;
  severity: 'critical' | 'warning' | 'pass';
  pillar: 'Safety' | 'Comfort' | 'Efficiency' | 'Ease of Access';
  title: string;
  detail: string;
  schematicLesson: string;
  autoFix?: Partial<{
    schematic: Partial<SchematicParams>;
    human: Partial<HumanState>;
    addons: Partial<EquippedSimAddons>;
  }>;
  autoFixLabel?: string;
}

export interface PlacedModuleBox {
  id: string;
  label: string;
  wing: 'main' | 'return';
  // Main wing coordinates: X from left edge (0..mainWidth), Y from front user edge (0..mainDepth)
  // Return wing coordinates: mapped into global plan (X from 0..mainWidth, Y from Rear=0..totalDepth)
  x0: number;
  x1: number;
  y0: number; // global plan Y (0 = Rear wall of main slab, increases toward user / return end)
  y1: number;
  dropBelowTopMm: number; // total Z drop below desktop underside (30 mm)
  weightKg: number;
  color: string;
  colliding?: boolean;
}

export interface SimulationResult {
  desk: DeskGeometrySpec;
  effectiveHeightMm: number;
  undersideHeightMm: number;
  // Anthropometrics
  anthropometry: {
    statureMm: number;
    seatPanHeightMm: number;
    thighTopSeatedMm: number;
    idealSeatedDeskHeightMm: number;
    idealStandingDeskHeightMm: number;
    activeIdealHeightMm: number;
    eyeHeightMm: number;
    elbowHeightMm: number;
    hipBreadthMm: number;
    requiredKneeWidthMm: number;
    comfortableUnderReachMm: number;
    chairArmrestTopMm: number;
  };
  // Depth budget on main wing (measured from front user edge = 0 to rear wall = mainDepth)
  depthBudget: {
    frontRailOuterMm: number;
    frontRailCenterMm: number;
    rearRailCenterMm: number;
    rearRailOuterMm: number;
    cableTrayRearMm: number;
    rgbRearMm: number;
    rearClampClearMm: number;
    requiredClampMm: number;
    viewingDistanceMm: number;
    frontKnobReachMm: number;
    rearHookReachMm: number;
  };
  // Vertical clearances
  clearances: {
    thighToDrawerClearMm: number;
    thighToRailClearMm: number;
    armrestClearMm: number;
    cpuFloorClearCurrentMm: number;
    cpuFloorClearAtMinStopMm: number;
    fileFloorClearAtMinStopMm: number;
    kneeBayWidthMm: number;
    kneeBayCenterMm: number;
  };
  // Structural mechanics
  structural: {
    clearLegSpanMm: number;
    totalEquippedPayloadKg: number;
    totalGrossLoadWithLeanKg: number;
    railMomentOfInertiaPairMm4: number;
    midSpanDeflectionMm: number;
    bifmaDeflectionLimitMm: number;
    maxBendingStressMpa: number;
    yieldSafetyFactor: number;
    legLoadAsymmetryPct: number;
    cgInsideSupportPolygon: boolean;
  };
  // Placed modules & collisions
  modules: PlacedModuleBox[];
  collidingPairs: Array<[string, string, number]>;
  // 4 Pillar Scores (0-100) + Overall Readiness
  scores: {
    efficiency: number;
    safety: number;
    comfort: number;
    easeOfAccess: number;
    overall: number;
    deploymentReady: boolean;
  };
  findings: SimFinding[];
}

export interface PresetScenario {
  id: string;
  badge: string;
  category: 'workflow' | 'stress-test';
  title: string;
  summary: string;
  state: SimulationState;
}

export const PRESET_SCENARIOS: PresetScenario[] = [
  {
    id: 'persona-developer',
    badge: 'OPTIMAL WORKFLOW',
    category: 'workflow',
    title: 'Software Developer — Dual Arms + Rail CPU + Drawer',
    summary: '180 cm developer on 1800×800 XL desk cycling sit-to-stand with Dual 34" Arms, Full-Tower PC in right rail cradle, and Center Sliding Drawer.',
    state: {
      schematic: { ...CANONICAL_SCHEMATIC, deskModelId: 'std-xl', deskHeightMm: 735, firmwareMinStopMm: 680 },
      human: {
        statureCm: 180,
        build: 'average',
        handedness: 'right',
        posture: 'seated',
        userXOffsetMm: 0,
        chairSwivelDeg: 0,
        chairPullInMm: 155,
        chairArmrest: 'adjustable',
        leanLoadKg: 12,
        floorObstacleMm: 0,
      },
      addons: {
        cpuSlot: 'right',
        cpuCase: 'full-tower',
        fileSlot: 'left',
        secondFileSlot: 'off',
        drawerSlot: 'center',
        drawerOpenPct: 35,
        monitorSetup: 'dual-arm',
        monitorClampOverTray: false,
        rgbEquipped: true,
      },
    },
  },
  {
    id: 'persona-architect',
    badge: 'OPTIMAL L-DESK',
    category: 'workflow',
    title: 'Architect — Studio L Corner Swivel & Blueprint Folios',
    summary: '174 cm architect on 1600×1400 Studio L swiveling 40° between main CAD screen and return drafting wing, reaching A4/A3 folios in rail File Rack.',
    state: {
      schematic: { ...CANONICAL_SCHEMATIC, deskModelId: 'lshape-studio', deskHeightMm: 715 },
      human: {
        statureCm: 174,
        build: 'average',
        handedness: 'right',
        posture: 'seated',
        userXOffsetMm: 80,
        chairSwivelDeg: 40,
        chairPullInMm: 145,
        chairArmrest: 'adjustable',
        leanLoadKg: 18,
        floorObstacleMm: 0,
      },
      addons: {
        cpuSlot: 'return-end',
        cpuCase: 'mid-tower',
        fileSlot: 'left',
        secondFileSlot: 'off',
        drawerSlot: 'center',
        drawerOpenPct: 0,
        monitorSetup: 'single-arm',
        monitorClampOverTray: false,
        rgbEquipped: false,
      },
    },
  },
  {
    id: 'persona-gamer',
    badge: 'LOW-HEIGHT CHECK',
    category: 'workflow',
    title: 'Gamer — Low Seated Sweep + Full-Tower Over Floor Mat',
    summary: '172 cm gamer at low 680 mm height with 540 mm Full-Tower PC above a 25 mm plush rug — tests minimum floor clearance and OLED soft-stop.',
    state: {
      schematic: { ...CANONICAL_SCHEMATIC, deskModelId: 'std-regular', deskHeightMm: 680, firmwareMinStopMm: 650 },
      human: {
        statureCm: 172,
        build: 'average',
        handedness: 'right',
        posture: 'seated',
        userXOffsetMm: 0,
        chairSwivelDeg: 0,
        chairPullInMm: 160,
        chairArmrest: 'adjustable',
        leanLoadKg: 10,
        floorObstacleMm: 25,
      },
      addons: {
        cpuSlot: 'right',
        cpuCase: 'full-tower',
        fileSlot: 'off',
        secondFileSlot: 'off',
        drawerSlot: 'center',
        drawerOpenPct: 0,
        monitorSetup: 'single-arm',
        monitorClampOverTray: false,
        rgbEquipped: true,
      },
    },
  },
  {
    id: 'persona-addon-swap',
    badge: 'REACHABILITY LAB',
    category: 'workflow',
    title: 'Petite User (156 cm) — Tool-Free Module Swap & Footrest Insight',
    summary: 'Simulates a 156 cm user installing a rail-mounted File Rack from the front without tools, testing rear J-hook reach (485 mm) and seated elbow height.',
    state: {
      schematic: { ...CANONICAL_SCHEMATIC, deskModelId: 'std-regular', deskHeightMm: 660 },
      human: {
        statureCm: 156,
        build: 'slender',
        handedness: 'left',
        posture: 'installing-addon',
        userXOffsetMm: -120,
        chairSwivelDeg: 0,
        chairPullInMm: 135,
        chairArmrest: 'none',
        leanLoadKg: 5,
        floorObstacleMm: 0,
      },
      addons: {
        cpuSlot: 'off',
        cpuCase: 'mid-tower',
        fileSlot: 'left',
        secondFileSlot: 'off',
        drawerSlot: 'center',
        drawerOpenPct: 0,
        monitorSetup: 'single-arm',
        monitorClampOverTray: false,
        rgbEquipped: false,
      },
    },
  },
  {
    id: 'conflict-overloaded-1500',
    badge: 'INCOMPATIBILITY LAB 1',
    category: 'stress-test',
    title: 'Over-Packed 1500 mm Regular + High Armchair Clash',
    summary: 'Exposes physical X-axis rail collision when mounting 2× File Racks + CPU Rack + 540 mm Drawer on 1500 mm Regular, plus high fixed chair armrests hitting a deep 82 mm drawer.',
    state: {
      schematic: {
        ...CANONICAL_SCHEMATIC,
        deskModelId: 'std-regular',
        deskHeightMm: 710,
        drawerHeightMm: 82,
        legInsetMm: 165,
      },
      human: {
        statureCm: 184,
        build: 'broad',
        handedness: 'right',
        posture: 'seated',
        userXOffsetMm: 0,
        chairSwivelDeg: 0,
        chairPullInMm: 175,
        chairArmrest: 'high-fixed',
        leanLoadKg: 15,
        floorObstacleMm: 0,
      },
      addons: {
        cpuSlot: 'right',
        cpuCase: 'full-tower',
        fileSlot: 'left',
        secondFileSlot: 'right',
        drawerSlot: 'right-shift',
        drawerOpenPct: 0,
        monitorSetup: 'desk-stand-34',
        monitorClampOverTray: false,
        rgbEquipped: true,
      },
    },
  },
  {
    id: 'conflict-clamp-pitch',
    badge: 'INCOMPATIBILITY LAB 2',
    category: 'stress-test',
    title: 'Wide 420 mm Rail Pitch Crushing Monitor C-Clamp & RGB',
    summary: 'Demonstrates what happens on a 700 mm deep Studio L wing if rail pitch is widened to 420 mm with 95 mm front setback: Monitor C-Clamp collides with RGB Bar & Cable Tray!',
    state: {
      schematic: {
        ...CANONICAL_SCHEMATIC,
        deskModelId: 'lshape-studio',
        deskHeightMm: 730,
        frontRailSetbackMm: 95,
        railPitchMm: 420,
      },
      human: {
        statureCm: 175,
        build: 'average',
        handedness: 'right',
        posture: 'seated',
        userXOffsetMm: 0,
        chairSwivelDeg: 0,
        chairPullInMm: 150,
        chairArmrest: 'adjustable',
        leanLoadKg: 10,
        floorObstacleMm: 0,
      },
      addons: {
        cpuSlot: 'return-end',
        cpuCase: 'mid-tower',
        fileSlot: 'left',
        secondFileSlot: 'off',
        drawerSlot: 'center',
        drawerOpenPct: 0,
        monitorSetup: 'dual-arm',
        monitorClampOverTray: true,
        rgbEquipped: true,
      },
    },
  },
  {
    id: 'conflict-super-tower-floor',
    badge: 'INCOMPATIBILITY LAB 3',
    category: 'stress-test',
    title: 'Oversized 585 mm Super-Tower Floor Crash vs Standing Cable Snag',
    summary: 'Tests an out-of-spec 585 mm / 29 kg E-ATX Super-Tower lowered to 650 mm (crashes into floor & exceeds 25 kg cradle rating!).',
    state: {
      schematic: { ...CANONICAL_SCHEMATIC, deskModelId: 'std-regular', deskHeightMm: 650, firmwareMinStopMm: 650 },
      human: {
        statureCm: 178,
        build: 'average',
        handedness: 'right',
        posture: 'seated',
        userXOffsetMm: 0,
        chairSwivelDeg: 0,
        chairPullInMm: 150,
        chairArmrest: 'adjustable',
        leanLoadKg: 10,
        floorObstacleMm: 15,
      },
      addons: {
        cpuSlot: 'right',
        cpuCase: 'super-tower',
        fileSlot: 'left',
        secondFileSlot: 'off',
        drawerSlot: 'center',
        drawerOpenPct: 0,
        monitorSetup: 'dual-arm',
        monitorClampOverTray: false,
        rgbEquipped: true,
      },
    },
  },
  {
    id: 'conflict-l-corner-clash',
    badge: 'INCOMPATIBILITY LAB 4',
    category: 'stress-test',
    title: 'L-Desk 90° Inner-Corner Module Clash & Floor-PC Cable Pull',
    summary: 'Mounts a Return-Corner CPU Rack right against a Right-Shifted Main-Wing Drawer inside the 90° L-junction while standing at 1,190 mm.',
    state: {
      schematic: {
        ...CANONICAL_SCHEMATIC,
        deskModelId: 'lshape-studio',
        deskHeightMm: 1190,
        keypadMounting: 'right',
      },
      human: {
        statureCm: 185,
        build: 'average',
        handedness: 'left',
        posture: 'standing',
        userXOffsetMm: 140,
        chairSwivelDeg: 35,
        chairPullInMm: 110,
        chairArmrest: 'adjustable',
        leanLoadKg: 35,
        floorObstacleMm: 0,
      },
      addons: {
        cpuSlot: 'return-corner',
        cpuCase: 'full-tower',
        fileSlot: 'center',
        secondFileSlot: 'off',
        drawerSlot: 'right-shift',
        drawerOpenPct: 80,
        monitorSetup: 'dual-arm',
        monitorClampOverTray: false,
        rgbEquipped: true,
      },
    },
  },
];

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function boxesOverlap2D(a: PlacedModuleBox, b: PlacedModuleBox): number {
  const ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
  const oy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
  if (ox > 1 && oy > 1) return Math.round(Math.min(ox, oy));
  return 0;
}

export function evaluateSchematicSimulation(state: SimulationState): SimulationResult {
  const { schematic, human, addons } = state;
  const desk = DESK_SPECS[schematic.deskModelId];
  const effectiveHeightMm = Math.max(schematic.deskHeightMm, schematic.firmwareMinStopMm);
  const desktopThicknessMm = 30;
  const undersideHeightMm = effectiveHeightMm - desktopThicknessMm;

  // 1. Human Biomechanical Anthropometry (ISO 7250 / Pheasant Bodyspace)
  const H = human.statureCm * 10;
  const buildFactor = human.build === 'slender' ? 0.90 : human.build === 'broad' ? 1.14 : 1.0;
  const shoeMm = 16;
  const seatPanHeightMm = Math.round(0.238 * H + shoeMm);
  const thighThicknessMm = Math.round(0.082 * H * buildFactor);
  const thighTopSeatedMm = seatPanHeightMm + thighThicknessMm;
  const seatedElbowAboveSeatMm = Math.round(0.145 * H);
  const idealSeatedDeskHeightMm = seatPanHeightMm + seatedElbowAboveSeatMm + 22; // +22 mm keyboard/palm datum
  const idealStandingDeskHeightMm = Math.round(0.625 * H + shoeMm);
  const activeIdealHeightMm =
    human.posture === 'standing' ? idealStandingDeskHeightMm : idealSeatedDeskHeightMm;

  const eyeHeightMm =
    human.posture === 'standing'
      ? Math.round(0.936 * H + shoeMm)
      : Math.round(seatPanHeightMm + 0.455 * H);

  const elbowHeightMm =
    human.posture === 'standing' ? idealStandingDeskHeightMm : idealSeatedDeskHeightMm;

  const hipBreadthMm = Math.round(0.208 * H * buildFactor);
  const requiredKneeWidthMm = Math.max(600, hipBreadthMm + 185);
  const functionalReachMm = 0.395 * H;
  const comfortableUnderReachMm = Math.round(0.84 * functionalReachMm);

  const chairArmrestTopMm =
    human.chairArmrest === 'none'
      ? 0
      : human.chairArmrest === 'adjustable'
      ? seatPanHeightMm + seatedElbowAboveSeatMm - 72
      : seatPanHeightMm + 258;

  // 2. Main-Wing Depth Budget (from Front User Edge = 0 toward Rear Edge = mainDepthMm)
  const railW = 45;
  const frontRailOuterMm = schematic.frontRailSetbackMm;
  const frontRailCenterMm = frontRailOuterMm + railW / 2;
  const rearRailCenterMm = frontRailCenterMm + schematic.railPitchMm;
  const rearRailOuterMm = rearRailCenterMm + railW / 2;
  const cableTrayRearMm = rearRailOuterMm + schematic.cableTrayDepthMm;
  const rgbRearMm = addons.rgbEquipped ? cableTrayRearMm + 15 : cableTrayRearMm;
  const rearClampClearMm = Math.round(desk.mainDepthMm - rgbRearMm);

  const mon = MONITOR_PROFILES[addons.monitorSetup];
  const requiredClampMm = mon.usesRearClamp ? mon.clampDepthMm : 0;

  // Eye-to-Screen Horizontal Viewing Distance (user eyes ~155 mm in front of desk edge when seated upright)
  const eyeFrontOffsetMm = human.posture === 'standing' ? 185 : 155;
  const screenFromFrontMm = desk.mainDepthMm - mon.screenPlaneFromRearMm;
  const viewingDistanceMm = Math.round(eyeFrontOffsetMm + screenFromFrontMm);

  const frontKnobReachMm = Math.round(frontRailCenterMm);
  const rearHookReachMm = Math.round(rearRailOuterMm);

  // 3. Place All Equipped Underside Modules in Global Top-Down Coordinates
  const MW = desk.mainWidthMm;
  const MD = desk.mainDepthMm;
  const RW = desk.returnWidthMm;
  const TD = desk.totalDepthMm;
  const leftLegInnerX = schematic.legInsetMm + 35;
  const rightLegInnerX = MW - schematic.legInsetMm - 35;

  const mainRailRearGlobalY = MD - rearRailOuterMm;

  const returnX0 = schematic.lReturnSide === 'right' ? MW - RW : 0;
  const returnX1 = schematic.lReturnSide === 'right' ? MW : RW;

  const modules: PlacedModuleBox[] = [];
  const cpuProf = CPU_PROFILES[addons.cpuCase];

  const makeSlotBox = (
    id: string,
    label: string,
    slot: string,
    wMm: number,
    dMm: number,
    dropMm: number,
    wtKg: number,
    color: string
  ): PlacedModuleBox | null => {
    if (slot === 'off' || slot === 'floor-disconnected') return null;
    if (slot === 'return-corner' || slot === 'return-end' || slot === 'return-wing') {
      if (!desk.isLShape) {
        const x1 = rightLegInnerX - 15;
        return {
          id,
          label,
          wing: 'main',
          x0: x1 - wMm,
          x1,
          y0: MD - frontRailOuterMm - dMm,
          y1: MD - frontRailOuterMm,
          dropBelowTopMm: dropMm,
          weightKg: wtKg,
          color,
        };
      }
      const xCenter = (returnX0 + returnX1) / 2;
      const yStart =
        slot === 'return-corner'
          ? MD - 45
          : slot === 'return-wing'
          ? MD + 95
          : TD - schematic.legInsetMm - 45 - wMm;
      return {
        id,
        label,
        wing: 'return',
        x0: xCenter - dMm / 2,
        x1: xCenter + dMm / 2,
        y0: yStart,
        y1: yStart + wMm,
        dropBelowTopMm: dropMm,
        weightKg: wtKg,
        color,
      };
    }

    let x0 = leftLegInnerX + 15;
    if (slot === 'center') {
      x0 = MW / 2 - wMm / 2;
    } else if (slot === 'right') {
      x0 = rightLegInnerX - 15 - wMm;
    } else if (slot === 'left-shift') {
      x0 = leftLegInnerX + 150;
    } else if (slot === 'right-shift') {
      x0 = rightLegInnerX - 110 - wMm;
    }

    const yFront = MD - frontRailOuterMm + (id === 'drawer' ? (addons.drawerOpenPct / 100) * 220 : 0);
    const yRear = MD - frontRailOuterMm - dMm;
    return {
      id,
      label,
      wing: 'main',
      x0,
      x1: x0 + wMm,
      y0: Math.max(mainRailRearGlobalY - 15, yRear),
      y1: yFront,
      dropBelowTopMm: dropMm,
      weightKg: wtKg,
      color,
    };
  };

  const cpuDrop = schematic.railHeightMm + 7 + cpuProf.heightMm;
  const cpuBox = makeSlotBox(
    'cpu',
    `CPU Rack (${cpuProf.widthMm}×${cpuProf.heightMm})`,
    addons.cpuSlot,
    cpuProf.outerCradleWidthMm,
    Math.min(395, schematic.railPitchMm + 30),
    cpuDrop,
    cpuProf.weightKg + 4.4,
    '#F59E0B'
  );
  if (cpuBox) modules.push(cpuBox);

  const fileDrop = schematic.railHeightMm + 5 + 310;
  const fileBox = makeSlotBox(
    'file1',
    'File Rack #1 (260×366)',
    addons.fileSlot,
    260,
    366,
    fileDrop,
    11.5,
    '#3B82F6'
  );
  if (fileBox) modules.push(fileBox);

  const file2Box = makeSlotBox(
    'file2',
    'File Rack #2 (260×366)',
    addons.secondFileSlot,
    260,
    366,
    fileDrop,
    11.5,
    '#60A5FA'
  );
  if (file2Box) modules.push(file2Box);

  // Flush-nested inter-rail 52 mm drawer nests BETWEEN the twin rails (total drop = max(railHeight, drawerHeight) + 6 mm runner lip),
  // whereas an oversized >60 mm deep drawer hangs stacked below the rails (railHeight + drawerHeight)!
  const drawerDrop =
    schematic.drawerHeightMm <= 58
      ? Math.max(schematic.railHeightMm, schematic.drawerHeightMm) + 6
      : schematic.railHeightMm + schematic.drawerHeightMm;

  const drawerBox = makeSlotBox(
    'drawer',
    `Utility Drawer (540×310×${schematic.drawerHeightMm})`,
    addons.drawerSlot,
    540,
    310,
    drawerDrop,
    8.5,
    '#10B981'
  );
  if (drawerBox) modules.push(drawerBox);

  // Detect 2D/3D Module-on-Module & Module-on-Leg Collisions
  const collidingPairs: Array<[string, string, number]> = [];
  for (let i = 0; i < modules.length; i++) {
    for (let j = i + 1; j < modules.length; j++) {
      const ov = boxesOverlap2D(modules[i], modules[j]);
      if (ov > 0) {
        modules[i].colliding = true;
        modules[j].colliding = true;
        collidingPairs.push([modules[i].label, modules[j].label, ov]);
      }
    }
    const m = modules[i];
    if (m.wing === 'main') {
      if (m.x0 < leftLegInnerX) {
        m.colliding = true;
        collidingPairs.push([m.label, 'Left Lift Column (L1)', Math.round(leftLegInnerX - m.x0)]);
      }
      if (m.x1 > rightLegInnerX && !desk.isLShape) {
        m.colliding = true;
        collidingPairs.push([m.label, 'Right Lift Column (L2)', Math.round(m.x1 - rightLegInnerX)]);
      }
    }
  }

  // Compute Available Seated Knee Bay Width on Main Wing
  // On L-shaped desks, the post-free cantilevered 90° inner corner adds +135 mm of unobstructed swivel legroom unless blocked by a return-corner module!
  const hasReturnCornerBlocker = modules.some((m) => m.wing === 'return' && m.y0 < MD + 80);
  const lCornerBonusMm = desk.isLShape && !hasReturnCornerBlocker ? 135 : 0;

  const defaultSeatCenter = desk.isLShape
    ? schematic.lReturnSide === 'right'
      ? (leftLegInnerX + (MW - RW + lCornerBonusMm)) / 2 + 40
      : (RW - lCornerBonusMm + rightLegInnerX) / 2 - 40
    : MW / 2;
  const userCenterX = clamp(defaultSeatCenter + human.userXOffsetMm, 260, MW - 260);

  const deepMainModules = modules.filter((m) => m.wing === 'main' && m.dropBelowTopMm > 140);
  let leftBound = leftLegInnerX;
  let rightBound =
    desk.isLShape && schematic.lReturnSide === 'right'
      ? MW - RW + lCornerBonusMm
      : rightLegInnerX;
  if (desk.isLShape && schematic.lReturnSide === 'left') {
    leftBound = Math.max(leftLegInnerX, RW - lCornerBonusMm);
  }
  let directCenterBlock = false;

  for (const dm of deepMainModules) {
    if (dm.x0 <= userCenterX && dm.x1 >= userCenterX) {
      directCenterBlock = true;
    } else if (dm.x1 <= userCenterX) {
      leftBound = Math.max(leftBound, dm.x1);
    } else if (dm.x0 >= userCenterX) {
      rightBound = Math.min(rightBound, dm.x0);
    }
  }
  const kneeBayWidthMm = directCenterBlock ? 0 : Math.max(0, Math.round(rightBound - leftBound));
  const kneeBayCenterMm = Math.round((leftBound + rightBound) / 2);

  // Vertical Clearances
  const hasDrawerOverThighs =
    drawerBox !== null &&
    drawerBox.wing === 'main' &&
    Math.abs((drawerBox.x0 + drawerBox.x1) / 2 - userCenterX) < 340;

  const lowestOverheadDropAtThighMm = hasDrawerOverThighs
    ? drawerDrop
    : human.chairPullInMm > schematic.frontRailSetbackMm
    ? schematic.railHeightMm
    : 0;

  const thighToDrawerClearMm = Math.round(undersideHeightMm - lowestOverheadDropAtThighMm - thighTopSeatedMm);
  const thighToRailClearMm = Math.round(undersideHeightMm - schematic.railHeightMm - thighTopSeatedMm);
  const armrestClearMm =
    human.chairArmrest === 'none'
      ? 999
      : Math.round(undersideHeightMm - lowestOverheadDropAtThighMm - chairArmrestTopMm);

  const cpuFloorClearCurrentMm =
    cpuBox !== null
      ? Math.round(undersideHeightMm - cpuDrop - human.floorObstacleMm)
      : 999;
  const minStopUndersideMm = schematic.firmwareMinStopMm - desktopThicknessMm;
  const cpuFloorClearAtMinStopMm =
    cpuBox !== null
      ? Math.round(minStopUndersideMm - cpuDrop - human.floorObstacleMm)
      : 999;
  const fileFloorClearAtMinStopMm =
    fileBox !== null
      ? Math.round(minStopUndersideMm - fileDrop - human.floorObstacleMm)
      : 999;

  // 4. Structural Beam Mechanics & Stability
  const clearLegSpanMm = Math.max(400, MW - 2 * schematic.legInsetMm - 70);
  // Scale rail I_xx with (railHeight / 35)^2.6 roughly matching thin-walled lipped C-channel
  const iSingleMm4 = Math.round(70000 * Math.pow(schematic.railHeightMm / 35, 2.65));
  const railMomentOfInertiaPairMm4 = 2 * iSingleMm4;

  const addonsTotalKg =
    modules.reduce((acc, m) => acc + m.weightKg, 0) +
    mon.weightKg +
    (addons.rgbEquipped ? 0.7 : 0);
  const totalEquippedPayloadKg = Math.round((addonsTotalKg + 6.5) * 10) / 10; // +6.5 kg keyboard/peripherals
  const totalGrossLoadWithLeanKg = Math.round((desk.slabWeightKg + totalEquippedPayloadKg + human.leanLoadKg) * 10) / 10;

  const wNewton = totalGrossLoadWithLeanKg * 9.81;
  const E = 210000; // MPa
  const midSpanDeflectionMm =
    Math.round(((5 * wNewton * Math.pow(clearLegSpanMm, 3)) / (384 * E * railMomentOfInertiaPairMm4)) * 100) / 100;
  const bifmaDeflectionLimitMm = Math.round((clearLegSpanMm / 360) * 100) / 100;
  const maxMomentNmm = (wNewton * clearLegSpanMm) / 8;
  const maxBendingStressMpa =
    Math.round(((maxMomentNmm * (schematic.railHeightMm / 2)) / railMomentOfInertiaPairMm4) * 10) / 10;
  const yieldSafetyFactor = Math.round((250 / Math.max(1, maxBendingStressMpa)) * 10) / 10;

  // Left-vs-Right load balance & CG
  let momentX = (desk.slabWeightKg + mon.weightKg) * (MW / 2);
  let totalM = desk.slabWeightKg + mon.weightKg;
  for (const m of modules) {
    const cx = (m.x0 + m.x1) / 2;
    momentX += m.weightKg * cx;
    totalM += m.weightKg;
  }
  if (human.leanLoadKg > 0) {
    momentX += human.leanLoadKg * userCenterX;
    totalM += human.leanLoadKg;
  }
  const cgX = momentX / Math.max(1, totalM);
  const legLoadAsymmetryPct = Math.round((Math.abs(cgX - MW / 2) / (MW / 2)) * 100);
  const cgInsideSupportPolygon =
    human.leanLoadKg <= 55 &&
    cgX > schematic.legInsetMm + 25 &&
    cgX < MW - schematic.legInsetMm - 25;

  // 5. Evaluate Real-World Findings, Incompatibilities & Actionable Schematic Lessons
  const findings: SimFinding[] = [];
  let penSafety = 0;
  let penComfort = 0;
  let penEfficiency = 0;
  let penAccess = 0;

  // A. Module-on-Module / Module-on-Leg Collisions
  if (collidingPairs.length > 0) {
    penSafety += 45;
    penAccess += 30;
    for (const [a, b, ov] of collidingPairs) {
      findings.push({
        id: `collision-${a}-${b}`,
        severity: 'critical',
        pillar: 'Safety',
        title: `Physical Underside Collision: ${a} ↔ ${b} (${ov} mm overlap)`,
        detail: `These two components occupy overlapping rail coordinates along the under-frame (${ov} mm mechanical interference) and cannot be assembled in these bays.`,
        schematicLesson: desk.isLShape
          ? 'Enforce a 220 mm Corner Keep-Out Index Stop on the return-wing inner rail and separate side-bay modules onto opposite wings.'
          : 'On the 1500 mm Regular desk (1,160 mm clear inter-leg span), cap underside rail slots to max 1 Left Module (260 mm) + 1 Center Drawer (540 mm) + 1 Right Module (260 mm) at 135 mm leg inset.',
        autoFix: {
          schematic: { legInsetMm: 135 },
          addons: {
            fileSlot: 'left',
            secondFileSlot: 'off',
            drawerSlot: 'center',
            cpuSlot: desk.isLShape ? 'return-end' : 'right',
          },
        },
        autoFixLabel: 'Auto-Index Add-Ons to Non-Colliding Bays',
      });
    }
  }

  // B. CPU Tower Floor Crash Check (Current or at Min-Height Travel)
  if (cpuBox) {
    if (cpuFloorClearCurrentMm <= 0) {
      penSafety += 50;
      findings.push({
        id: 'cpu-floor-crash-now',
        severity: 'critical',
        pillar: 'Safety',
        title: `CPU Tower Floor Crash (${cpuFloorClearCurrentMm} mm interference!)`,
        detail: `At ${effectiveHeightMm} mm desk height with a ${cpuProf.heightMm} mm tower${human.floorObstacleMm > 0 ? ` and ${human.floorObstacleMm} mm floor mat` : ''}, the suspended CPU rack strikes the floor before the lift reaches bottom.`,
        schematicLesson:
          addons.cpuCase === 'super-tower'
            ? 'Cap official MOD-CPU-BLK specification at 540 mm max tower height (25 kg) in product datasheet, AND program OLED controller min-height soft-stop to 695 mm for >540 mm towers.'
            : 'Ship OLED controller firmware with a 1-touch "Under-Desk CPU Mode" that raises the bottom soft-stop from 650 mm to 680 mm whenever a full-tower PC or floor rug is present.',
        autoFix:
          addons.cpuCase === 'super-tower'
            ? { addons: { cpuCase: 'full-tower' }, schematic: { firmwareMinStopMm: 680, deskHeightMm: Math.max(685, schematic.deskHeightMm) } }
            : { schematic: { firmwareMinStopMm: 685, deskHeightMm: Math.max(685, schematic.deskHeightMm) } },
        autoFixLabel: 'Set 685 mm Firmware Soft-Stop & Compliant Tower',
      });
    } else if (cpuFloorClearAtMinStopMm < 25) {
      penSafety += 18;
      findings.push({
        id: 'cpu-floor-tight-min',
        severity: 'warning',
        pillar: 'Safety',
        title: `Tight Min-Stroke Floor Margin (${cpuFloorClearAtMinStopMm} mm at ${schematic.firmwareMinStopMm} mm lowest stop)`,
        detail: `While clear right now (${cpuFloorClearCurrentMm} mm), lowering the desk all the way to ${schematic.firmwareMinStopMm} mm leaves only ${cpuFloorClearAtMinStopMm} mm above the floor/rug (<25 mm pinch threshold).`,
        schematicLesson:
          'Program the OLED keypad min-height soft-stop to 680 mm when Full-Tower PC + floor mat are combined so downward travel halts with >=40 mm safety clearance.',
        autoFix: { schematic: { firmwareMinStopMm: 680 } },
        autoFixLabel: 'Enable 680 mm Firmware Min-Height Stop',
      });
    }

    if (cpuProf.weightKg > 25) {
      penSafety += 22;
      findings.push({
        id: 'cpu-weight-overload',
        severity: 'critical',
        pillar: 'Safety',
        title: `CPU Weight Exceeds 25 kg Quick-Release Cradle Rating (${cpuProf.weightKg} kg)`,
        detail: `The ${cpuProf.label} exceeds the 25 kg dynamic rating of the 2.5 mm CRCA suspension straps under 1G anti-collision deceleration.`,
        schematicLesson:
          'Specify 25 kg max PC weight in configurator rules, or upgrade heavy workstation SKU straps from 2.5 mm to 3.2 mm CRCA with 4× M8 captive T-shoes.',
        autoFix: { addons: { cpuCase: 'full-tower' } },
        autoFixLabel: 'Switch to 24 kg Rated Full-Tower Spec',
      });
    }
  }

  // C. Disconnected Floor-PC Cable Pull Hazard at Standing Height
  if (addons.cpuSlot === 'floor-disconnected' && effectiveHeightMm >= 1020) {
    penSafety += 24;
    penEfficiency += 22;
    findings.push({
      id: 'floor-pc-cable-snag',
      severity: 'critical',
      pillar: 'Efficiency',
      title: `DisplayPort / Power Cable Snag Hazard (PC on Floor at ${effectiveHeightMm} mm Standing Height)`,
      detail: `Raising the monitors to ${effectiveHeightMm + 340} mm while the PC sits on the floor stretches standard 1.8 m DisplayPort/USB leads taut, risking port damage or anti-collision false trips.`,
      schematicLesson:
        'Suspending the PC in the rail-mounted Under-Desk CPU Rack keeps relative monitor-to-PC cable travel at 0 mm across the entire 600 mm hydraulic lift stroke.',
      autoFix: { addons: { cpuSlot: desk.isLShape ? 'return-end' : 'right' } },
      autoFixLabel: 'Mount PC in Quick-Release Under-Desk CPU Rack',
    });
  }

  // D. Monitor C-Clamp vs Concealed Cable Tray & Diffused RGB Bar Interference
  if (mon.usesRearClamp) {
    if (rearClampClearMm < requiredClampMm || addons.monitorClampOverTray) {
      const deficit = Math.max(12, requiredClampMm - rearClampClearMm);
      penSafety += 32;
      penAccess += 25;
      findings.push({
        id: 'monitor-clamp-collision',
        severity: 'critical',
        pillar: 'Ease of Access',
        title: `Monitor Arm C-Clamp Collides with ${addons.rgbEquipped ? 'Diffused RGB Bar & ' : ''}Cable Tray (${rearClampClearMm} mm clear vs ${requiredClampMm} mm needed)`,
        detail: `With ${schematic.frontRailSetbackMm} mm front setback + ${schematic.railPitchMm} mm rail pitch + ${schematic.cableTrayDepthMm} mm cable tray, only ${rearClampClearMm} mm remains at the rear edge — the ${requiredClampMm} mm C-clamp jaw crushes the rear channel (${deficit} mm interference).`,
        schematicLesson:
          'Lock schematic front setback = 75 mm, rail pitch = 365 mm, and cable tray depth = 115 mm -> guarantees >=85 mm (Studio L) to 185 mm (XL) unobstructed rear C-clamp zone even with RGB installed.',
        autoFix: {
          schematic: { frontRailSetbackMm: 75, railPitchMm: 365, cableTrayDepthMm: 115 },
          addons: { monitorClampOverTray: false },
        },
        autoFixLabel: 'Restore 75 mm Setback + 365 mm Universal Pitch',
      });
    }
  }

  // E. Rail Pitch vs File Rack Internal Fit (A4 / Foolscap / 16" Laptop = 360 mm)
  if ((addons.fileSlot !== 'off' || addons.secondFileSlot !== 'off') && schematic.railPitchMm < 345) {
    penEfficiency += 28;
    findings.push({
      id: 'rail-pitch-too-narrow-for-files',
      severity: 'critical',
      pillar: 'Efficiency',
      title: `Rail Pitch (${schematic.railPitchMm} mm) Too Narrow for 360 mm File & 16" Laptop Basket`,
      detail: `Narrowing twin-rail center pitch below 345 mm prevents the 366 mm File Rack carrier from spanning between Front and Rear captive lips.`,
      schematicLesson: 'Maintain 365.0 mm ±0.3 mm universal twin-rail center pitch across all 4 desk models and L-return wings.',
      autoFix: { schematic: { railPitchMm: 365 } },
      autoFixLabel: 'Reset Rail Pitch to 365 mm',
    });
  }

  // F. Seated Knee Bay Width & Thigh / Chair-Armrest Collision
  if (human.posture === 'seated') {
    if (directCenterBlock || kneeBayWidthMm < requiredKneeWidthMm) {
      const isCrit = directCenterBlock || kneeBayWidthMm < 520;
      penComfort += isCrit ? 42 : 20;
      findings.push({
        id: 'knee-width-squeezed',
        severity: isCrit ? 'critical' : 'warning',
        pillar: 'Comfort',
        title: directCenterBlock
          ? 'Deep Underside Module Blocking Seated Knee Zone!'
          : `Seated Knee Bay Width Squeezed (${kneeBayWidthMm} mm vs ${requiredKneeWidthMm} mm needed)`,
        detail: directCenterBlock
          ? 'A deep hanging rack (CPU or File Rack) is mounted directly in the user’s primary leg bay, forcing awkward straddling.'
          : `For a ${human.statureCm} cm (${human.build}) user, EN 527 recommends >=${requiredKneeWidthMm} mm unobstructed knee width for natural swivel and posture shifts.`,
        schematicLesson:
          'Never allow deep modules (CPU/File Rack) in the Center Bay; reserve Center Bay exclusively for the ultra-slim 52 mm Sliding Utility Drawer and push racks to outer 50 mm rail detents.',
        autoFix: {
          schematic: { legInsetMm: 135 },
          addons: {
            fileSlot: addons.fileSlot === 'center' ? 'left' : addons.fileSlot,
            cpuSlot: addons.cpuSlot === 'center' ? 'right' : addons.cpuSlot,
            secondFileSlot: 'off',
          },
          human: { userXOffsetMm: 0 },
        },
        autoFixLabel: 'Clear Center Knee Bay & Index Racks Outward',
      });
    }

    if (thighToDrawerClearMm < 20) {
      const isHit = thighToDrawerClearMm <= 0;
      penComfort += isHit ? 40 : 18;
      penSafety += isHit ? 15 : 0;
      findings.push({
        id: 'thigh-clearance-collision',
        severity: isHit ? 'critical' : 'warning',
        pillar: 'Comfort',
        title: isHit
          ? `Seated Thigh Collision Against Underside (${thighToDrawerClearMm} mm interference!)`
          : `Tight Seated Thigh Clearance (${thighToDrawerClearMm} mm < 25 mm comfort margin)`,
        detail: `At ${effectiveHeightMm} mm desk height with ${schematic.railHeightMm} mm rail${hasDrawerOverThighs ? ` + ${schematic.drawerHeightMm} mm drawer` : ''}, a ${human.statureCm} cm user’s thighs (${thighTopSeatedMm} mm top) have insufficient clearance.`,
        schematicLesson:
          schematic.drawerHeightMm > 56
            ? `Keep Sliding Utility Drawer profile strictly ultra-slim at 52 mm (instead of ${schematic.drawerHeightMm} mm) so total drop is 87 mm — preserving >=25 mm thigh clearance at ergonomic elbow height.`
            : `Raise desk to ${Math.max(effectiveHeightMm, thighTopSeatedMm + lowestOverheadDropAtThighMm + 32 + 30)} mm or keep drawer at 52 mm slim profile.`,
        autoFix: {
          schematic: {
            drawerHeightMm: 52,
            railHeightMm: 35,
            deskHeightMm: Math.max(effectiveHeightMm, thighTopSeatedMm + 35 + 52 + 30 + 28),
          },
        },
        autoFixLabel: 'Apply 52 mm Ultra-Slim Drawer & Ergonomic Height',
      });
    }

    if (armrestClearMm < 0 && human.chairPullInMm > 110) {
      penComfort += 22;
      penAccess += 15;
      findings.push({
        id: 'chair-armrest-clash',
        severity: 'warning',
        pillar: 'Comfort',
        title: `Fixed Chair Armrests Strike Drawer / Front Rail (${armrestClearMm} mm clash)`,
        detail: `High fixed executive chair armrests (${chairArmrestTopMm} mm) hit the ${lowestOverheadDropAtThighMm} mm under-desk structure when pulling within ${human.chairPullInMm} mm of the front edge, forcing the user to sit too far back.`,
        schematicLesson:
          'Recommend height-adjustable task chair armrests in buyer guide, and maintain 75 mm front rail setback + 52 mm chamfered drawer front.',
        autoFix: { human: { chairArmrest: 'adjustable' }, schematic: { drawerHeightMm: 52 } },
        autoFixLabel: 'Lower Adjustable Armrests & 52 mm Drawer',
      });
    }
  }

  // G. Ergonomic Elbow Height & Petite Footrest / Tall Stroke Insights
  if (human.posture !== 'installing-addon') {
    const heightDelta = effectiveHeightMm - activeIdealHeightMm;
    if (Math.abs(heightDelta) > 40) {
      penComfort += Math.min(28, Math.round(Math.abs(heightDelta) * 0.3));
      const needsFootrest = human.posture === 'seated' && activeIdealHeightMm < 650 && effectiveHeightMm === 650;
      findings.push({
        id: 'ergonomic-elbow-mismatch',
        severity: 'warning',
        pillar: 'Comfort',
        title: needsFootrest
          ? `Petite User Ergonomic Note (${human.statureCm} cm Ideal Seated Height = ${activeIdealHeightMm} mm)`
          : `Desk Height (${effectiveHeightMm} mm) Off Ideal ${human.posture === 'standing' ? 'Standing' : 'Seated'} Elbow Datum (${activeIdealHeightMm} mm)`,
        detail: needsFootrest
          ? `Because 3-stage 600 mm stroke columns retract to 650 mm min height, a ${human.statureCm} cm user sits ${650 - activeIdealHeightMm} mm below ideal 90° elbow height unless seat rises +25 mm with a footrest.`
          : `A ${Math.abs(heightDelta)} mm mismatch causes ${heightDelta > 0 ? 'shrugged shoulders / wrist extension' : 'hunched upper back / wrist flexion'} over multi-hour sessions.`,
        schematicLesson: needsFootrest
          ? 'Offer an optional 25 mm angled solid-wood footrest accessory for <160 cm users while preserving 650–1,250 mm 3-stage column stroke for 195 cm standing users.'
          : `Save ${clamp(activeIdealHeightMm, 650, 1250)} mm to OLED Memory Preset ${human.posture === 'standing' ? '#2 (Stand)' : '#1 (Sit)'}.`,
        autoFix: { schematic: { deskHeightMm: clamp(activeIdealHeightMm, 650, 1250) } },
        autoFixLabel: `Set Ideal ${clamp(activeIdealHeightMm, 650, 1250)} mm Ergonomic Height`,
      });
    }
  }

  // H. Monitor Viewing Distance (ISO 9241-5: 550–780 mm)
  if (viewingDistanceMm < 535) {
    penComfort += 22;
    penEfficiency += 15;
    findings.push({
      id: 'viewing-distance-short',
      severity: 'warning',
      pillar: 'Comfort',
      title: `Short Eye-to-Screen Distance (${viewingDistanceMm} mm < 550 mm ISO 9241 Minimum)`,
      detail: `A bulky stock monitor stand on a ${desk.mainDepthMm} mm deep desk pushes the display plane 235–340 mm forward, causing eye accommodation fatigue and losing usable desk space.`,
      schematicLesson:
        'Pairing 700–750 mm desks with the Gas-Spring Monitor Arm reclaims 150 mm of viewing distance (to ~630+ mm) and 100% of desktop surface area.',
      autoFix: { addons: { monitorSetup: 'single-arm', monitorClampOverTray: false } },
      autoFixLabel: 'Switch Stock Stand to Gas-Spring Monitor Arm',
    });
  }

  // I. Ease of Access: Tool-Free Quick-Release Reach & Handedness Keypad Placement
  if (rearHookReachMm > comfortableUnderReachMm) {
    penAccess += 26;
    findings.push({
      id: 'rear-hook-reach-exceeded',
      severity: 'warning',
      pillar: 'Ease of Access',
      title: `Rear Captive J-Hook Reach (${rearHookReachMm} mm) Exceeds Front-Kneeling Reach (${comfortableUnderReachMm} mm)`,
      detail: `A ${human.statureCm} cm user has to crawl completely underneath the desk to hook add-ons onto the rear rail because setback (${schematic.frontRailSetbackMm} mm) + pitch (${schematic.railPitchMm} mm) is too deep.`,
      schematicLesson:
        'Keeping front setback at 75 mm + 365 mm pitch puts the rear J-hook at 485 mm — reachable from the front edge while front M8 hand-knobs sit just 97.5 mm in!',
      autoFix: { schematic: { frontRailSetbackMm: 75, railPitchMm: 365 } },
      autoFixLabel: 'Optimize Rail Reach (97.5 mm Knob / 485 mm Hook)',
    });
  }

  if (frontRailOuterMm < 55) {
    penSafety += 15;
    penComfort += 15;
    findings.push({
      id: 'front-rail-too-close',
      severity: 'warning',
      pillar: 'Safety',
      title: `Front Steel Rail Too Close to Front Edge (${frontRailOuterMm} mm < 60 mm)`,
      detail: `Setting front rail setback below 60 mm exposes the steel rail visually from seated eye angles, risks knee strikes, and encroaches on the 28 mm deep Flush OLED Keypad mortise!`,
      schematicLesson: 'Maintain 75 mm front overhang from desktop front edge to Front Rail outer face.',
      autoFix: { schematic: { frontRailSetbackMm: 75 } },
      autoFixLabel: 'Restore 75 mm Front Overhang',
    });
  }

  if (
    (human.handedness === 'left' && schematic.keypadMounting === 'right') ||
    (human.handedness === 'right' && schematic.keypadMounting === 'left')
  ) {
    penAccess += 14;
    penEfficiency += 10;
    findings.push({
      id: 'keypad-handedness-mismatch',
      severity: 'warning',
      pillar: 'Ease of Access',
      title: `OLED Keypad Mounted Opposite Dominant Hand (${human.handedness}-handed user vs ${schematic.keypadMounting} mortise)`,
      detail: `Routing the flush OLED keypad mortise only on the ${schematic.keypadMounting} forces cross-body reach during height changes (especially awkward on L-shaped corner setups).`,
      schematicLesson:
        'CNC pre-rout the 122×28×18 mm OLED pocket on BOTH Left and Right front underside zones at the factory, supplying a color-matched flush blanking plate for the unused side!',
      autoFix: { schematic: { keypadMounting: 'dual-prerout' } },
      autoFixLabel: 'Upgrade CNC Spec to Dual-Side Pre-Routed Keypad',
    });
  }

  // J. Structural Beam Deflection, Leg Inset Timber Split & Load Rating
  if (midSpanDeflectionMm > bifmaDeflectionLimitMm) {
    penSafety += 35;
    findings.push({
      id: 'beam-deflection-exceeded',
      severity: 'critical',
      pillar: 'Safety',
      title: `Steel Rail Mid-Span Deflection (${midSpanDeflectionMm} mm) Exceeds BIFMA L/360 (${bifmaDeflectionLimitMm} mm)`,
      detail: `Reducing rail profile height to ${schematic.railHeightMm} mm drops section inertia to ${railMomentOfInertiaPairMm4.toLocaleString()} mm⁴, causing visible monitor wobble under ${totalGrossLoadWithLeanKg} kg load.`,
      schematicLesson: 'Maintain 45×35×3.0 mm CRCA lipped C-rail profile (I_xx = 140,000 mm⁴ pair, SF >= 6×).',
      autoFix: { schematic: { railHeightMm: 35 } },
      autoFixLabel: 'Restore 35 mm Structural Rail Height',
    });
  }

  if (schematic.legInsetMm < 100) {
    penSafety += 16;
    findings.push({
      id: 'leg-inset-endgrain-split',
      severity: 'warning',
      pillar: 'Safety',
      title: `Leg Column Inset (${schematic.legInsetMm} mm) Too Close to Solid Wood End-Grain`,
      detail: `Boring Ø8.8×17 mm M6 brass insert holes within 60 mm of solid Walnut/Oak end-grain risks seasonal end-checking cracks during dry winter cycles.`,
      schematicLesson: 'Keep outer leg & brass-insert datum at 135 mm from left/right slab ends.',
      autoFix: { schematic: { legInsetMm: 135 } },
      autoFixLabel: 'Restore 135 mm End-Grain Safe Inset',
    });
  }

  if (totalGrossLoadWithLeanKg > desk.ratedStaticKg) {
    penSafety += 35;
    findings.push({
      id: 'static-load-exceeded',
      severity: 'critical',
      pillar: 'Safety',
      title: `Combined Equipment + User Lean (${totalGrossLoadWithLeanKg} kg) Exceeds ${desk.ratedStaticKg} kg Rating`,
      detail: `Heavy peripherals plus ${human.leanLoadKg} kg front-edge lean overload the ${desk.legs}-column actuator holding specification.`,
      schematicLesson: 'Enforce Hall-current overload cutoff at 110% rated payload in SMPS controller firmware.',
      autoFix: { human: { leanLoadKg: 15 } },
      autoFixLabel: 'Reduce Front Lean Test Load to 15 kg',
    });
  }

  // Add positive verification badge when zero issues exist
  if (findings.length === 0) {
    findings.push({
      id: 'all-optimal',
      severity: 'pass',
      pillar: 'Safety',
      title: 'Zero Collisions · Full Ergonomic, Structural & Quick-Release Compliance',
      detail: `All equipped modules clear each other, the floor (${cpuBox ? `${cpuFloorClearAtMinStopMm} mm min gap` : 'open'}), user knees (${kneeBayWidthMm} mm W × ${thighToDrawerClearMm} mm thigh gap), and rear C-clamp (${rearClampClearMm} mm clear).`,
      schematicLesson:
        'Current schematic parameters satisfy BIFMA X5.5 deflection, EN 527 seated clearance, ISO 9241 viewing ergonomics, and <30 sec tool-free user reach.',
    });
  }

  const safety = clamp(100 - penSafety, 12, 100);
  const comfort = clamp(100 - penComfort, 15, 100);
  const efficiency = clamp(100 - penEfficiency, 20, 100);
  const easeOfAccess = clamp(100 - penAccess, 18, 100);
  const overall = Math.round(safety * 0.32 + comfort * 0.28 + easeOfAccess * 0.22 + efficiency * 0.18);
  const hasCritical = findings.some((f) => f.severity === 'critical');

  return {
    desk,
    effectiveHeightMm,
    undersideHeightMm,
    anthropometry: {
      statureMm: H,
      seatPanHeightMm,
      thighTopSeatedMm,
      idealSeatedDeskHeightMm,
      idealStandingDeskHeightMm,
      activeIdealHeightMm,
      eyeHeightMm,
      elbowHeightMm,
      hipBreadthMm,
      requiredKneeWidthMm,
      comfortableUnderReachMm,
      chairArmrestTopMm,
    },
    depthBudget: {
      frontRailOuterMm,
      frontRailCenterMm,
      rearRailCenterMm,
      rearRailOuterMm,
      cableTrayRearMm,
      rgbRearMm,
      rearClampClearMm,
      requiredClampMm,
      viewingDistanceMm,
      frontKnobReachMm,
      rearHookReachMm,
    },
    clearances: {
      thighToDrawerClearMm,
      thighToRailClearMm,
      armrestClearMm,
      cpuFloorClearCurrentMm,
      cpuFloorClearAtMinStopMm,
      fileFloorClearAtMinStopMm,
      kneeBayWidthMm,
      kneeBayCenterMm,
    },
    structural: {
      clearLegSpanMm,
      totalEquippedPayloadKg,
      totalGrossLoadWithLeanKg,
      railMomentOfInertiaPairMm4,
      midSpanDeflectionMm,
      bifmaDeflectionLimitMm,
      maxBendingStressMpa,
      yieldSafetyFactor,
      legLoadAsymmetryPct,
      cgInsideSupportPolygon,
    },
    modules,
    collidingPairs,
    scores: {
      efficiency,
      safety,
      comfort,
      easeOfAccess,
      overall,
      deploymentReady: !hasCritical && overall >= 85,
    },
    findings,
  };
}

// Permanent Production Learnings derived across all human percentiles & stress scenarios
export const PRODUCTION_DEPLOYMENT_LEARNINGS = [
  {
    code: 'LRN-01',
    area: 'Modular Rail Pitch (365.0 mm)',
    rule: 'Lock universal twin-rail center pitch at 365.0 ± 0.3 mm with 75.0 mm front setback across all 4 desk models and L-return wings.',
    why: 'Narrower (<345 mm) fails to fit 360 mm A4/Foolscap/16" laptop baskets; wider (>390 mm) pushes the 115 mm cable tray + 15 mm RGB bar into the 75 mm monitor C-clamp zone on 700 mm Studio L desks and forces <160 cm users to crawl underneath to hook the rear J-flange.',
  },
  {
    code: 'LRN-02',
    area: 'Ultra-Slim 52 mm Drawer Profile',
    rule: 'Cap Sliding Utility Drawer total chassis height at 52.0 mm below the 35.0 mm rails (87.0 mm total drop from desktop underside).',
    why: 'Deeper drawers (>65 mm) collide with seated thighs and chair armrests at ergonomic 90° elbow heights across 50th–95th percentile users.',
  },
  {
    code: 'LRN-03',
    area: 'Firmware 680 mm Full-Tower Soft-Stop',
    rule: 'Include 1-touch "CPU Tower Protection Mode" in OLED controller firmware raising min-height stop from 650 mm to 680 mm.',
    why: 'A 540 mm full-tower PC leaves 38 mm above bare floor at 650 mm height; adding a 25–35 mm plush rug or footrest creates a pinch/crash hazard without a 680 mm firmware floor stop.',
  },
  {
    code: 'LRN-04',
    area: 'Underside Bay Slot Guardrails',
    rule: 'Reserve Center Bay strictly for the 52 mm Drawer; enforce a 220 mm Corner Keep-Out Index Stop on L-desk return wings.',
    why: 'Prevents knee-zone blockage on 1500 mm Regular desks (retaining >=610 mm EN 527 knee width) and eliminates 3D inner-corner clashes between Main-wing and Return-wing modules.',
  },
  {
    code: 'LRN-05',
    area: 'Ambidextrous Dual-Side OLED Pre-Rout',
    rule: 'CNC pre-rout the 122×28×18 mm flush OLED pocket on BOTH Left and Right front underside edges (with flush trim cap on unused side).',
    why: 'Eliminates cross-body reach for left-handed users and keeps the keypad accessible regardless of Left vs Right L-return assembly.',
  },
];
