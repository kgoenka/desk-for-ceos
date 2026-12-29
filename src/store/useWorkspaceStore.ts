import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  ChairId,
  ChatushSetId,
  MaterialId,
  ModuleId,
  PillarId,
} from '../data/catalog';

export type StudioLightingMood = 'jaipur-morning' | 'mumbai-dusk' | 'inspection-studio';
export type CameraPresetId = 'perspective' | 'top' | 'underside' | 'macro';
export type WingSpanCm = 0 | 30 | 40 | 50 | 60;

export interface ChatushTileCell {
  index: number;
  gx: number;
  gz: number;
  moduleId: ModuleId;
  materialId: MaterialId;
}

export interface CartBomItem {
  uid: string;
  pillar: PillarId;
  skuCode: string;
  name: string;
  subtitle: string;
  dimensions: string;
  hsn: '940330' | '940130';
  unitPriceInr: number;
  quantity: number;
  crateWeightKg: number;
  specsSummary: string[];
  configPayload: Record<string, unknown>;
  snapshotDataUrl?: string;
}

export interface BespokeBriefDraft {
  step: 1 | 2 | 3 | 4;
  scope: 'custom-desk' | 'executive-suite' | 'leadership-fleet' | 'accessory-loadout';
  cabinWidthCm: number;
  cabinDepthCm: number;
  preferredShape: 'linear-monolith' | 'l-command-wing' | 'u-cockpit' | 'partner-double';
  preferredMaterial: MaterialId;
  monitorCount: 1 | 2 | 3 | 4;
  monitorSizeInches: number;
  needsSitStand: boolean;
  powerModulesCount: number;
  chairPairing: ChairId | 'none';
  fleetQuantity: number;
  deliveryCity: string;
  timeline: 'standard-4w' | 'priority-2w' | 'architect-schedule';
  clientName: string;
  companyName: string;
  gstin: string;
  email: string;
  phone: string;
  notes: string;
  ergonomicAuditReport: string;
}

export function generateDefaultChatushTiles(
  setId: ChatushSetId,
  defaultMaterial: MaterialId = 'cp-teak'
): ChatushTileCell[] {
  const coords: Array<[number, number]> = [];
  if (setId === 'solo') {
    for (let z = 0; z < 2; z++) for (let x = 0; x < 3; x++) coords.push([x - 1, z - 0.5]);
  } else if (setId === 'ceo') {
    for (let z = 0; z < 2; z++) for (let x = 0; x < 4; x++) coords.push([x - 1.5, z - 0.5]);
  } else if (setId === 'counsel') {
    for (let z = 0; z < 2; z++) for (let x = 0; x < 6; x++) coords.push([x - 2.5, z - 0.5]);
  } else {
    for (let z = 0; z < 2; z++) for (let x = 0; x < 4; x++) coords.push([x - 1.5, z - 1.5]);
    for (let z = 2; z < 4; z++) for (let x = 2; x < 4; x++) coords.push([x - 1.5, z - 1.5]);
  }

  return coords.map(([gx, gz], index) => {
    let moduleId: ModuleId = 'sama';
    let materialId: MaterialId = defaultMaterial;
    if (index === 0) moduleId = 'vidyut';
    else if (index === 1) moduleId = 'darpan';
    else if (index === 2) {
      moduleId = 'urja';
      materialId = 'makrana-marble';
    } else if (index === coords.length - 1) {
      moduleId = 'vakra';
    } else if (index === Math.floor(coords.length / 2) + 1) {
      moduleId = 'lekhani';
    }
    return { index, gx, gz, moduleId, materialId };
  });
}

interface WorkspaceStoreState {
  persistedAt: number;
  includeGst: boolean;
  setIncludeGst: (v: boolean) => void;
  cartOpen: boolean;
  setCartOpen: (v: boolean) => void;
  privacyToastDismissed: boolean;
  dismissPrivacyToast: () => void;

  lightingMood: StudioLightingMood;
  setLightingMood: (m: StudioLightingMood) => void;
  cameraPreset: CameraPresetId;
  setCameraPreset: (c: CameraPresetId) => void;
  showDimensionsMm: boolean;
  setShowDimensionsMm: (v: boolean) => void;
  showScaleProps: boolean;
  setShowScaleProps: (v: boolean) => void;
  darkStudioBg: boolean;
  setDarkStudioBg: (v: boolean) => void;

  // 01 Chatush
  chatush: {
    setId: ChatushSetId;
    baseMaterial: MaterialId;
    legSystem: 'teak-tapered' | 'deccan-steel' | 'sit-stand-l';
    explodedXray: boolean;
    selectedTileIndex: number;
    tiles: ChatushTileCell[];
  };
  setChatushSet: (setId: ChatushSetId) => void;
  setChatushBaseMaterial: (mat: MaterialId) => void;
  setChatushLegSystem: (leg: 'teak-tapered' | 'deccan-steel' | 'sit-stand-l') => void;
  setChatushExploded: (v: boolean) => void;
  selectChatushTile: (idx: number) => void;
  updateChatushTile: (
    idx: number,
    patch: Partial<Pick<ChatushTileCell, 'moduleId' | 'materialId'>>
  ) => void;

  // 02 Sthapatya
  sthapatya: {
    widthCm: number;
    depthCm: number;
    surfaceMaterial: MaterialId;
    legSystem: 'vriksha-teak' | 'vriksha-steel' | 'sit-stand';
    elevationCm: number;
    stanchionUp: boolean;
    briefcasePinOut: boolean;
    vidyutOpen: boolean;
    hasGuptiDrawer: boolean;
    hasJhulaHammock: boolean;
  };
  updateSthapatya: (patch: Partial<WorkspaceStoreState['sthapatya']>) => void;

  // 03 Vistara (Phase 2 Telescopic Expandable Wing & Corner Desk)
  vistara: {
    coreWidthCm: 120;
    leftWingCm: WingSpanCm;
    rightWingCm: WingSpanCm;
    cornerReturn: 'off' | 'left' | 'right';
    surfaceMaterial: MaterialId;
    elevationMode: 'pin-lock' | 'sit-stand';
    pinHeightCm: 70 | 75 | 80 | 85 | 90;
    sitStandCm: number;
    chashakDeployed: boolean;
    stambhaHookDeployed: boolean;
    prabhaPosition: 'rear-center' | 'left-wing' | 'right-wing' | 'detached';
    prabhaTiltDeg: number;
    prabhaKelvin: 2200 | 3500 | 5000;
    hasVistarTray: boolean;
  };
  updateVistara: (patch: Partial<WorkspaceStoreState['vistara']>) => void;

  // 04 Vyuh (Phase 2 Vertical Jali Compact Urban Study)
  vyuh: {
    surfaceMaterial: MaterialId;
    hasJaliSuperstructure: boolean;
    pegShelf: boolean;
    pegPenCup: boolean;
    pegHeadphoneCradle: boolean;
    pegCableHooks: boolean;
    hasSpeakerPlinths: boolean;
    hasFlushQi2AndUsbHub: boolean;
    lowerBayPosition: 'low-footrest' | 'mid-ups-bay' | 'high-workstation';
    showUpsScaleBlock: boolean;
  };
  updateVyuh: (patch: Partial<WorkspaceStoreState['vyuh']>) => void;

  // 05 Upakarana
  upakarana: {
    mode: 'macro-module' | 'cockpit-builder';
    inspectedModule: ModuleId;
    inspectedMaterial: MaterialId;
    vidyutOpen: boolean;
    chakraAngleDeg: number;
    undersideCutaway: boolean;
    cockpit: {
      deskSurface: MaterialId;
      aasana: boolean;
      aasanaLeather: 'kanpur-tan' | 'kanpur-espresso' | 'kanpur-obsidian';
      setu: boolean;
      setuKelvin: 2700 | 4500;
      bahu: 'none' | 'single' | 'dual';
      kosh: boolean;
      gupti: boolean;
      jhula: boolean;
      stambha: boolean;
      koshaCpu: boolean;
      prabha: boolean;
      chashak: boolean;
      vistarTray: boolean;
      bhadohiMat: boolean;
    };
  };
  updateUpakarana: (patch: Partial<Omit<WorkspaceStoreState['upakarana'], 'cockpit'>>) => void;
  updateUpakaranaCockpit: (patch: Partial<WorkspaceStoreState['upakarana']['cockpit']>) => void;

  // 06 Simhasana (Upgraded with Meru 8-Rib Spine, 50mm Seat Depth, 155° Frog Multiblock, Bhadohi Mat & Stature Fit)
  simhasana: {
    chairId: ChairId;
    shellTimber: 'cp-teak' | 'malabar-rosewood' | 'sheesham';
    upholstery:
      | 'kanpur-tan'
      | 'kanpur-espresso'
      | 'kanpur-obsidian'
      | 'malabar-cane'
      | 'kutch-wool';
    baseFinish: 'brushed-alu' | 'deccan-steel' | 'teak-clad';
    reclineDeg: number;
    seatHeightCm: number;
    seatDepthMm: number;
    lumbarSlot: 1 | 2 | 3;
    headrestTiltDeg: number;
    armOffsetCm: number;
    pairWithDeskPreview: boolean;
    showBhadohiMat: boolean;
    statureCm: number;
  };
  updateSimhasana: (patch: Partial<WorkspaceStoreState['simhasana']>) => void;

  cart: CartBomItem[];
  addToCart: (item: Omit<CartBomItem, 'uid'>) => void;
  updateCartQty: (uid: string, delta: number) => void;
  removeFromCart: (uid: string) => void;
  clearCart: () => void;

  bespokeDraft: BespokeBriefDraft;
  updateBespokeDraft: (patch: Partial<BespokeBriefDraft>) => void;
  resetBespokeDraft: () => void;
}

const DEFAULT_BESPOKE_DRAFT: BespokeBriefDraft = {
  step: 1,
  scope: 'executive-suite',
  cabinWidthCm: 420,
  cabinDepthCm: 360,
  preferredShape: 'l-command-wing',
  preferredMaterial: 'cp-teak',
  monitorCount: 2,
  monitorSizeInches: 32,
  needsSitStand: true,
  powerModulesCount: 2,
  chairPairing: 'apex',
  fleetQuantity: 1,
  deliveryCity: 'Mumbai',
  timeline: 'standard-4w',
  clientName: '',
  companyName: '',
  gstin: '',
  email: '',
  phone: '',
  notes: '',
  ergonomicAuditReport: '',
};

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

export const useWorkspaceStore = create<WorkspaceStoreState>()(
  persist(
    (set) => ({
      persistedAt: Date.now(),
      includeGst: false,
      setIncludeGst: (v) => set({ includeGst: v }),
      cartOpen: false,
      setCartOpen: (v) => set({ cartOpen: v }),
      privacyToastDismissed: false,
      dismissPrivacyToast: () => set({ privacyToastDismissed: true }),

      lightingMood: 'jaipur-morning',
      setLightingMood: (lightingMood) => set({ lightingMood }),
      cameraPreset: 'perspective',
      setCameraPreset: (cameraPreset) => set({ cameraPreset }),
      showDimensionsMm: true,
      setShowDimensionsMm: (showDimensionsMm) => set({ showDimensionsMm }),
      showScaleProps: false,
      setShowScaleProps: (showScaleProps) => set({ showScaleProps }),
      darkStudioBg: false,
      setDarkStudioBg: (darkStudioBg) => set({ darkStudioBg }),

      chatush: {
        setId: 'ceo',
        baseMaterial: 'cp-teak',
        legSystem: 'teak-tapered',
        explodedXray: false,
        selectedTileIndex: 0,
        tiles: generateDefaultChatushTiles('ceo', 'cp-teak'),
      },
      setChatushSet: (setId) =>
        set((state) => ({
          chatush: {
            ...state.chatush,
            setId,
            selectedTileIndex: 0,
            tiles: generateDefaultChatushTiles(setId, state.chatush.baseMaterial),
          },
        })),
      setChatushBaseMaterial: (baseMaterial) =>
        set((state) => ({
          chatush: {
            ...state.chatush,
            baseMaterial,
            tiles: state.chatush.tiles.map((t) =>
              t.moduleId === 'urja' && t.materialId === 'makrana-marble'
                ? t
                : { ...t, materialId: baseMaterial }
            ),
          },
        })),
      setChatushLegSystem: (legSystem) =>
        set((state) => ({ chatush: { ...state.chatush, legSystem } })),
      setChatushExploded: (explodedXray) =>
        set((state) => ({ chatush: { ...state.chatush, explodedXray } })),
      selectChatushTile: (selectedTileIndex) =>
        set((state) => ({ chatush: { ...state.chatush, selectedTileIndex } })),
      updateChatushTile: (idx, patch) =>
        set((state) => ({
          chatush: {
            ...state.chatush,
            tiles: state.chatush.tiles.map((t) => (t.index === idx ? { ...t, ...patch } : t)),
          },
        })),

      sthapatya: {
        widthCm: 180,
        depthCm: 82,
        surfaceMaterial: 'cp-teak',
        legSystem: 'vriksha-teak',
        elevationCm: 75,
        stanchionUp: true,
        briefcasePinOut: true,
        vidyutOpen: false,
        hasGuptiDrawer: true,
        hasJhulaHammock: true,
      },
      updateSthapatya: (patch) =>
        set((state) => ({
          sthapatya: {
            ...state.sthapatya,
            ...patch,
            elevationCm:
              patch.legSystem && patch.legSystem !== 'sit-stand'
                ? 75
                : (patch.elevationCm ?? state.sthapatya.elevationCm),
          },
        })),

      vistara: {
        coreWidthCm: 120,
        leftWingCm: 30,
        rightWingCm: 30,
        cornerReturn: 'off',
        surfaceMaterial: 'cp-teak',
        elevationMode: 'pin-lock',
        pinHeightCm: 75,
        sitStandCm: 75,
        chashakDeployed: true,
        stambhaHookDeployed: true,
        prabhaPosition: 'rear-center',
        prabhaTiltDeg: 35,
        prabhaKelvin: 3500,
        hasVistarTray: true,
      },
      updateVistara: (patch) =>
        set((state) => ({ vistara: { ...state.vistara, ...patch } })),

      vyuh: {
        surfaceMaterial: 'afx-anthracite',
        hasJaliSuperstructure: true,
        pegShelf: true,
        pegPenCup: true,
        pegHeadphoneCradle: true,
        pegCableHooks: true,
        hasSpeakerPlinths: true,
        hasFlushQi2AndUsbHub: true,
        lowerBayPosition: 'mid-ups-bay',
        showUpsScaleBlock: true,
      },
      updateVyuh: (patch) =>
        set((state) => ({ vyuh: { ...state.vyuh, ...patch } })),

      upakarana: {
        mode: 'cockpit-builder',
        inspectedModule: 'vidyut',
        inspectedMaterial: 'cp-teak',
        vidyutOpen: true,
        chakraAngleDeg: 28,
        undersideCutaway: false,
        cockpit: {
          deskSurface: 'cp-teak',
          aasana: true,
          aasanaLeather: 'kanpur-tan',
          setu: true,
          setuKelvin: 2700,
          bahu: 'single',
          kosh: true,
          gupti: true,
          jhula: true,
          stambha: true,
          koshaCpu: false,
          prabha: true,
          chashak: true,
          vistarTray: true,
          bhadohiMat: false,
        },
      },
      updateUpakarana: (patch) =>
        set((state) => ({ upakarana: { ...state.upakarana, ...patch } })),
      updateUpakaranaCockpit: (patch) =>
        set((state) => ({
          upakarana: {
            ...state.upakarana,
            cockpit: { ...state.upakarana.cockpit, ...patch },
          },
        })),

      simhasana: {
        chairId: 'meru',
        shellTimber: 'cp-teak',
        upholstery: 'malabar-cane',
        baseFinish: 'deccan-steel',
        reclineDeg: 108,
        seatHeightCm: 48,
        seatDepthMm: 25,
        lumbarSlot: 2,
        headrestTiltDeg: 8,
        armOffsetCm: 0,
        pairWithDeskPreview: false,
        showBhadohiMat: true,
        statureCm: 178,
      },
      updateSimhasana: (patch) =>
        set((state) => ({ simhasana: { ...state.simhasana, ...patch } })),

      cart: [],
      addToCart: (item) =>
        set((state) => ({
          cartOpen: true,
          cart: [
            ...state.cart,
            {
              ...item,
              uid: `dfc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            },
          ],
        })),
      updateCartQty: (uid, delta) =>
        set((state) => ({
          cart: state.cart
            .map((c) => (c.uid === uid ? { ...c, quantity: Math.max(1, c.quantity + delta) } : c))
            .filter((c) => c.quantity > 0),
        })),
      removeFromCart: (uid) =>
        set((state) => ({ cart: state.cart.filter((c) => c.uid !== uid) })),
      clearCart: () => set({ cart: [] }),

      bespokeDraft: DEFAULT_BESPOKE_DRAFT,
      updateBespokeDraft: (patch) =>
        set((state) => ({ bespokeDraft: { ...state.bespokeDraft, ...patch } })),
      resetBespokeDraft: () => set({ bespokeDraft: DEFAULT_BESPOKE_DRAFT }),
    }),
    {
      name: 'dfc-workspace-v2',
      onRehydrateStorage: () => (state) => {
        if (state && Date.now() - state.persistedAt > THIRTY_DAYS_MS) {
          state.clearCart();
          state.resetBespokeDraft();
        }
      },
    }
  )
);
