// Core types for the POS system

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  image?: string;
  modifiers?: ProductModifier[];
  inStock: boolean;
  stockQuantity: number;
  lowStockThreshold?: number;
}

export interface InventoryTransaction {
  id: string;
  productId: string;
  type: "receive" | "adjustment" | "sale" | "return";
  quantity: number;
  timestamp: number;
  reason?: string;
}

export interface ProductModifier {
  id: string;
  name: string;
  options: ModifierOption[];
  required: boolean;
  multiSelect: boolean;
}

export interface ModifierOption {
  id: string;
  name: string;
  priceAdjustment: number;
}

export interface CartItem {
  id: string;
  productId: string;
  product: Product;
  quantity: number;
  selectedModifiers: SelectedModifier[];
  specialInstructions?: string;
  unitPrice: number;
  totalPrice: number;
}

export interface SelectedModifier {
  modifierId: string;
  optionIds: string[];
  priceAdjustment: number;
}

export interface Order {
  id: string;
  orderNumber: number;
  items: CartItem[];
  subtotal: number;
  tax: number;
  total: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod?: PaymentMethod;
  createdAt: number;
  updatedAt: number;
  syncStatus: SyncStatus;
  deviceId: string;
  customerId?: string;
  notes?: string;
}

export type OrderStatus =
  | "pending"
  | "preparing"
  | "ready"
  | "completed"
  | "cancelled";
export type PaymentStatus = "unpaid" | "paid" | "refunded" | "partial";
export type PaymentMethod = "cash" | "card" | "mobile";
export type SyncStatus = "pending" | "syncing" | "synced" | "failed";

export interface SyncQueueItem {
  id: string;
  type: "create" | "update" | "delete";
  entity: "order" | "product" | "inventory";
  data: unknown;
  timestamp: number;
  retryCount: number;
  lastError?: string;
  priority: number;
}

export interface PrintJob {
  id: string;
  type: "receipt" | "kitchen" | "bar";
  orderId: string;
  status: "queued" | "printing" | "completed" | "failed";
  priority: number;
  retryCount: number;
  createdAt: number;
  data: PrintJobData;
  destination: string;
}

export interface PrintJobData {
  orderNumber: number;
  items: PrintLineItem[];
  subtotal: number;
  tax: number;
  total: number;
  paymentMethod?: string;
  timestamp: number;
  notes?: string;
}

export interface PrintLineItem {
  name: string;
  quantity: number;
  price: number;
  modifiers?: string[];
}

export interface DeviceInfo {
  id: string;
  name: string;
  type: "cashier" | "kitchen" | "bar";
  lastSeen: number;
  isOnline: boolean;
}

export interface StoreState {
  products: Product[];
  orders: Order[];
  cart: CartItem[];
  syncQueue: SyncQueueItem[];
  printJobs: PrintJob[];
  lastSyncTime: number;
  isOnline: boolean;
  deviceId: string;
}
