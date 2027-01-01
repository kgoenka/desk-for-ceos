import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { DeskFinishId, DeskShapeId, DeskSizeId } from '../data/vantageTypes';

export interface SelectedAddonEntry {
  productId: string;
  sku: string;
  qty: number;
}

export interface CartItem {
  uid: string;
  productId: string;
  sku: string;
  name: string;
  variantLabel: string;
  category: string;
  image: string;
  hsn: string;
  unitPriceInr: number;
  compareAtPriceInr?: number;
  quantity: number;
  weightKg: number;
  bundleSource?: string;
}

export interface SetupConfigState {
  shapeId: DeskShapeId;
  deskId: string;
  sizeId: DeskSizeId;
  finishId: DeskFinishId;
  lReturnSide: 'left' | 'right';
  addons: Record<string, SelectedAddonEntry>;
}

interface SetupStoreState {
  persistedAt: number;
  includeGst: boolean;
  setIncludeGst: (v: boolean) => void;
  cartOpen: boolean;
  setCartOpen: (v: boolean) => void;
  activeDetailProductId: string | null;
  openProductDetail: (id: string | null) => void;

  promoCode: string;
  setPromoCode: (code: string) => void;

  setup: SetupConfigState;
  updateSetup: (patch: Partial<SetupConfigState>) => void;
  toggleAddon: (productId: string, sku: string) => void;
  setAddonSku: (productId: string, sku: string) => void;
  resetSetup: () => void;
  loadSavedSetup: (config: Partial<SetupConfigState>) => void;

  cart: CartItem[];
  addCartItem: (item: Omit<CartItem, 'uid'>) => void;
  addCartBatch: (items: Array<Omit<CartItem, 'uid'>>) => void;
  updateCartQty: (uid: string, delta: number) => void;
  removeCartItem: (uid: string) => void;
  clearCart: () => void;
}

const DEFAULT_SETUP: SetupConfigState = {
  shapeId: 'standard',
  deskId: 'desk-standard',
  sizeId: 'regular',
  finishId: 'walnut',
  lReturnSide: 'right',
  addons: {},
};

export const useSetupStore = create<SetupStoreState>()(
  persist(
    (set) => ({
      persistedAt: Date.now(),
      includeGst: false,
      setIncludeGst: (includeGst) => set({ includeGst }),
      cartOpen: false,
      setCartOpen: (cartOpen) => set({ cartOpen }),
      activeDetailProductId: null,
      openProductDetail: (activeDetailProductId) => set({ activeDetailProductId }),
      promoCode: '',
      setPromoCode: (promoCode) => set({ promoCode: promoCode.toUpperCase() }),

      setup: DEFAULT_SETUP,
      updateSetup: (patch) =>
        set((state) => {
          const next = { ...state.setup, ...patch };
          if (patch.shapeId === 'lshape') {
            next.deskId = 'desk-lshape';
          } else if (patch.shapeId === 'standard') {
            next.deskId = 'desk-standard';
          } else if (patch.deskId === 'desk-lshape') {
            next.shapeId = 'lshape';
          } else if (patch.deskId === 'desk-standard') {
            next.shapeId = 'standard';
          }
          if (!['regular', 'xl'].includes(next.sizeId)) {
            next.sizeId = 'regular';
          }
          return { setup: next };
        }),

      toggleAddon: (productId, sku) =>
        set((state) => {
          const nextAddons = { ...state.setup.addons };
          if (nextAddons[productId]) {
            delete nextAddons[productId];
          } else {
            nextAddons[productId] = { productId, sku, qty: 1 };
          }
          return { setup: { ...state.setup, addons: nextAddons } };
        }),

      setAddonSku: (productId, sku) =>
        set((state) => {
          const nextAddons = { ...state.setup.addons };
          nextAddons[productId] = { productId, sku, qty: 1 };
          return { setup: { ...state.setup, addons: nextAddons } };
        }),

      resetSetup: () => set({ setup: DEFAULT_SETUP }),
      loadSavedSetup: (config) =>
        set((state) => ({ setup: { ...DEFAULT_SETUP, ...state.setup, ...config } })),

      cart: [],
      addCartItem: (item) =>
        set((state) => {
          const existing = state.cart.find((c) => c.sku === item.sku && c.unitPriceInr === item.unitPriceInr);
          if (existing) {
            return {
              cart: state.cart.map((c) =>
                c.uid === existing.uid ? { ...c, quantity: c.quantity + item.quantity } : c
              ),
              cartOpen: true,
            };
          }
          const uid = `${item.sku}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
          return { cart: [...state.cart, { ...item, uid }], cartOpen: true };
        }),

      addCartBatch: (items) =>
        set((state) => {
          const nextCart = [...state.cart];
          for (const item of items) {
            const existingIdx = nextCart.findIndex(
              (c) => c.sku === item.sku && c.unitPriceInr === item.unitPriceInr
            );
            if (existingIdx >= 0) {
              nextCart[existingIdx] = {
                ...nextCart[existingIdx],
                quantity: nextCart[existingIdx].quantity + item.quantity,
              };
            } else {
              nextCart.push({
                ...item,
                uid: `${item.sku}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              });
            }
          }
          return { cart: nextCart, cartOpen: true };
        }),

      updateCartQty: (uid, delta) =>
        set((state) => ({
          cart: state.cart
            .map((c) => (c.uid === uid ? { ...c, quantity: c.quantity + delta } : c))
            .filter((c) => c.quantity > 0),
        })),

      removeCartItem: (uid) =>
        set((state) => ({ cart: state.cart.filter((c) => c.uid !== uid) })),

      clearCart: () => set({ cart: [] }),
    }),
    {
      name: 'vantage-workspace-store-v3',
      partialize: (state) => ({
        persistedAt: state.persistedAt,
        includeGst: state.includeGst,
        promoCode: state.promoCode,
        setup: state.setup,
        cart: state.cart,
      }),
    }
  )
);
