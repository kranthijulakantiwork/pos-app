// Offline-first data store with automatic sync queueing

import { db } from "./indexed-db";
import { posEvents } from "./event-emitter";
import type {
  Order,
  Product,
  SyncQueueItem,
  SyncStatus,
  CartItem,
  InventoryTransaction,
} from "./types";

interface WriteOperation {
  type: "create" | "update" | "delete";
  entity: "order" | "product" | "inventory";
  id: string;
  data?: unknown;
  timestamp: number;
}

interface ConflictResolution {
  strategy: "server-wins" | "client-wins" | "merge" | "manual";
  resolver?: (local: unknown, remote: unknown) => unknown;
}

export class OfflineDataStore {
  private isOnline: boolean =
    typeof window !== "undefined" ? navigator.onLine : true;
  private deviceId: string;
  private pendingWrites: Map<string, WriteOperation> = new Map();
  private conflictResolution: ConflictResolution = { strategy: "merge" };

  constructor() {
    this.deviceId = this.getOrCreateDeviceId();
    if (typeof window !== "undefined") {
      this.setupOnlineListener();
    }
  }

  private getOrCreateDeviceId(): string {
    if (typeof window === "undefined") {
      return `device-ssr-${Date.now()}`;
    }

    let deviceId = localStorage.getItem("pos-device-id");
    if (!deviceId) {
      deviceId = `device-${Date.now()}-${Math.random()
        .toString(36)
        .substr(2, 9)}`;
      localStorage.setItem("pos-device-id", deviceId);
    }
    return deviceId;
  }

  private setupOnlineListener(): void {
    window.addEventListener("online", () => {
      this.isOnline = true;
      posEvents.emit("online-status-changed", true);
      this.processSyncQueue();
    });

    window.addEventListener("offline", () => {
      this.isOnline = false;
      posEvents.emit("online-status-changed", false);
    });
  }

  // Initialize the store
  async init(): Promise<void> {
    await db.init();
    posEvents.emit("store-initialized");
  }

  // ============ Order Operations ============

  async createOrder(
    order: Omit<Order, "id" | "orderNumber" | "syncStatus" | "deviceId">
  ): Promise<Order> {
    const id = `order-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const orderNumber = await this.getNextOrderNumber();

    const newOrder: Order = {
      ...order,
      id,
      orderNumber,
      syncStatus: "pending",
      deviceId: this.deviceId,
    };

    await db.put("orders", newOrder);
    await this.queueForSync("create", "order", newOrder);

    posEvents.emit("order-created", newOrder);
    return newOrder;
  }

  async updateOrder(
    id: string,
    updates: Partial<Order>
  ): Promise<Order | undefined> {
    const existing = await db.get("orders", id);
    if (!existing) return undefined;

    const updated: Order = {
      ...existing,
      ...updates,
      updatedAt: Date.now(),
      syncStatus: "pending" as SyncStatus,
    };

    await db.put("orders", updated);
    await this.queueForSync("update", "order", updated);

    posEvents.emit("order-updated", updated);
    return updated;
  }

  async getOrder(id: string): Promise<Order | undefined> {
    return db.get("orders", id);
  }

  async getAllOrders(): Promise<Order[]> {
    return db.getAll("orders");
  }

  async getOrdersByStatus(status: Order["status"]): Promise<Order[]> {
    return db.getByIndex("orders", "status", status);
  }

  async getPendingSyncOrders(): Promise<Order[]> {
    return db.getByIndex("orders", "syncStatus", "pending");
  }

  private async getNextOrderNumber(): Promise<number> {
    const lastNumber = (await db.getMeta<number>("lastOrderNumber")) || 0;
    const nextNumber = lastNumber + 1;
    await db.setMeta("lastOrderNumber", nextNumber);
    return nextNumber;
  }

  // ============ Product Operations ============

  async getProducts(): Promise<Product[]> {
    return db.getAll("products");
  }

  async getProductsByCategory(category: string): Promise<Product[]> {
    return db.getByIndex("products", "category", category);
  }

  async getProduct(id: string): Promise<Product | undefined> {
    return db.get("products", id);
  }

  async updateProductStock(
    id: string,
    quantity: number,
    reason?: string
  ): Promise<void> {
    const product = await db.get("products", id);
    if (product) {
      const oldQuantity = product.stockQuantity;
      product.stockQuantity = quantity;
      product.inStock = quantity > 0;
      await db.put("products", product);
      await this.queueForSync("update", "inventory", {
        productId: id,
        quantity,
      });

      // Record transaction
      await this.recordInventoryTransaction({
        productId: id,
        type: quantity > oldQuantity ? "receive" : "adjustment",
        quantity: quantity - oldQuantity,
        timestamp: Date.now(),
        reason: reason || "Manual adjustment",
      });

      posEvents.emit("product-updated", product);
    }
  }

  async recordInventoryTransaction(
    transaction: Omit<InventoryTransaction, "id">
  ): Promise<void> {
    const newTransaction: InventoryTransaction = {
      ...transaction,
      id: `inv-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    };
    await db.put("inventoryTransactions", newTransaction);
  }

  async getInventoryTransactions(
    productId: string
  ): Promise<InventoryTransaction[]> {
    return db.getByIndex("inventoryTransactions", "productId", productId);
  }

  async bulkLoadProducts(products: Product[]): Promise<void> {
    await db.bulkPut("products", products);
    posEvents.emit("products-loaded", products.length);
  }

  // ============ Sync Queue Management ============

  private async queueForSync(
    type: "create" | "update" | "delete",
    entity: "order" | "product" | "inventory",
    data: unknown
  ): Promise<void> {
    const queueItem: SyncQueueItem = {
      id: `sync-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      type,
      entity,
      data,
      timestamp: Date.now(),
      retryCount: 0,
      priority: entity === "order" ? 1 : 2, // Orders have higher priority
    };

    await db.put("syncQueue", queueItem);
    posEvents.emit("sync-queued", queueItem);

    // Try immediate sync if online
    if (this.isOnline) {
      this.processSyncQueue();
    }
  }

  async processSyncQueue(): Promise<void> {
    if (!this.isOnline) return;

    const queue = await db.getAll("syncQueue");
    const sortedQueue = queue.sort((a, b) => {
      // Sort by priority first, then by timestamp
      if (a.priority !== b.priority) return a.priority - b.priority;
      return a.timestamp - b.timestamp;
    });

    for (const item of sortedQueue) {
      try {
        await this.syncItem(item);
        await db.delete("syncQueue", item.id);
        posEvents.emit("sync-completed", item);
      } catch (error) {
        // Exponential backoff
        const updatedItem: SyncQueueItem = {
          ...item,
          retryCount: item.retryCount + 1,
          lastError: error instanceof Error ? error.message : "Unknown error",
        };
        await db.put("syncQueue", updatedItem);

        if (updatedItem.retryCount >= 5) {
          posEvents.emit("sync-failed", updatedItem);
        }
      }
    }
  }

  private async syncItem(item: SyncQueueItem): Promise<void> {
    // Simulate API call - in production, this would hit actual endpoints
    const endpoint = `/api/${item.entity}s`;
    const method =
      item.type === "create"
        ? "POST"
        : item.type === "update"
        ? "PUT"
        : "DELETE";

    const response = await fetch(endpoint, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(item.data),
    });

    if (!response.ok) {
      throw new Error(`Sync failed: ${response.statusText}`);
    }

    // Handle conflict resolution if server returns updated data
    const serverData = await response.json().catch(() => null);
    if (serverData && item.type === "update") {
      await this.resolveConflict(item, serverData);
    }
  }

  private async resolveConflict(
    item: SyncQueueItem,
    serverData: unknown
  ): Promise<void> {
    const { strategy, resolver } = this.conflictResolution;

    switch (strategy) {
      case "server-wins":
        // Update local with server data
        if (item.entity === "order") {
          await db.put("orders", serverData as Order);
        }
        break;

      case "client-wins":
        // Keep local data, already synced
        break;

      case "merge":
        // Merge logic - newer timestamps win for each field
        if (resolver) {
          const merged = resolver(item.data, serverData);
          if (item.entity === "order") {
            await db.put("orders", merged as Order);
          }
        }
        break;

      case "manual":
        posEvents.emit("conflict-detected", {
          local: item.data,
          remote: serverData,
        });
        break;
    }
  }

  // ============ Cart Operations (in-memory with persistence) ============

  private cart: CartItem[] = [];

  async loadCart(): Promise<CartItem[]> {
    const savedCart = await db.getMeta<CartItem[]>("currentCart");
    this.cart = savedCart || [];
    return this.cart;
  }

  async addToCart(item: CartItem): Promise<CartItem[]> {
    // Check for existing item with same product and modifiers
    const existingIndex = this.cart.findIndex(
      (ci) =>
        ci.productId === item.productId &&
        JSON.stringify(ci.selectedModifiers) ===
          JSON.stringify(item.selectedModifiers)
    );

    if (existingIndex >= 0) {
      this.cart[existingIndex].quantity += item.quantity;
      this.cart[existingIndex].totalPrice =
        this.cart[existingIndex].quantity * this.cart[existingIndex].unitPrice;
    } else {
      this.cart.push(item);
    }

    await db.setMeta("currentCart", this.cart);
    posEvents.emit("cart-updated", this.cart);
    return this.cart;
  }

  async updateCartItem(
    itemId: string,
    updates: Partial<CartItem>
  ): Promise<CartItem[]> {
    const index = this.cart.findIndex((item) => item.id === itemId);
    if (index >= 0) {
      this.cart[index] = { ...this.cart[index], ...updates };
      this.cart[index].totalPrice =
        this.cart[index].quantity * this.cart[index].unitPrice;
      await db.setMeta("currentCart", this.cart);
      posEvents.emit("cart-updated", this.cart);
    }
    return this.cart;
  }

  async removeFromCart(itemId: string): Promise<CartItem[]> {
    this.cart = this.cart.filter((item) => item.id !== itemId);
    await db.setMeta("currentCart", this.cart);
    posEvents.emit("cart-updated", this.cart);
    return this.cart;
  }

  async clearCart(): Promise<void> {
    this.cart = [];
    await db.setMeta("currentCart", []);
    posEvents.emit("cart-cleared");
  }

  getCart(): CartItem[] {
    return this.cart;
  }

  getCartTotal(): { subtotal: number; tax: number; total: number } {
    const subtotal = this.cart.reduce((sum, item) => sum + item.totalPrice, 0);
    const tax = subtotal * 0.08; // 8% tax
    return { subtotal, tax, total: subtotal + tax };
  }

  // ============ Utility Methods ============

  getOnlineStatus(): boolean {
    return this.isOnline;
  }

  getDeviceId(): string {
    return this.deviceId;
  }

  async getSyncQueueLength(): Promise<number> {
    const queue = await db.getAll("syncQueue");
    return queue.length;
  }

  async getLastSyncTime(): Promise<number> {
    return (await db.getMeta<number>("lastSyncTime")) || 0;
  }
}

// Singleton instance
export const offlineStore = new OfflineDataStore();
