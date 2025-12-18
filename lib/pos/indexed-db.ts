// IndexedDB wrapper for efficient local storage

import type {
  Order,
  Product,
  SyncQueueItem,
  PrintJob,
  InventoryTransaction,
} from "./types";

const DB_NAME = "pos-database";
const DB_VERSION = 2;

interface DBSchema {
  products: Product;
  orders: Order;
  syncQueue: SyncQueueItem;
  printJobs: PrintJob;
  inventoryTransactions: InventoryTransaction;
  meta: { key: string; value: unknown };
}

type StoreName = keyof DBSchema;

export class IndexedDBManager {
  private db: IDBDatabase | null = null;
  private dbPromise: Promise<IDBDatabase> | null = null;

  async init(): Promise<void> {
    if (this.db) return;

    if (this.dbPromise) {
      await this.dbPromise;
      return;
    }

    // Skip initialization in non-browser environments
    if (typeof window === "undefined" || typeof indexedDB === "undefined") {
      console.warn("IndexedDB not available in this environment");
      return;
    }

    this.dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve(request.result);
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        // Products store with indexes
        if (!db.objectStoreNames.contains("products")) {
          const productStore = db.createObjectStore("products", {
            keyPath: "id",
          });
          productStore.createIndex("category", "category", { unique: false });
          productStore.createIndex("name", "name", { unique: false });
        }

        // Orders store with indexes
        if (!db.objectStoreNames.contains("orders")) {
          const orderStore = db.createObjectStore("orders", { keyPath: "id" });
          orderStore.createIndex("status", "status", { unique: false });
          orderStore.createIndex("syncStatus", "syncStatus", { unique: false });
          orderStore.createIndex("createdAt", "createdAt", { unique: false });
          orderStore.createIndex("orderNumber", "orderNumber", {
            unique: true,
          });
        }

        // Sync queue store
        if (!db.objectStoreNames.contains("syncQueue")) {
          const syncStore = db.createObjectStore("syncQueue", {
            keyPath: "id",
          });
          syncStore.createIndex("timestamp", "timestamp", { unique: false });
          syncStore.createIndex("priority", "priority", { unique: false });
        }

        // Print jobs store
        if (!db.objectStoreNames.contains("printJobs")) {
          const printStore = db.createObjectStore("printJobs", {
            keyPath: "id",
          });
          printStore.createIndex("status", "status", { unique: false });
          printStore.createIndex("priority", "priority", { unique: false });
        }

        // Inventory transactions store
        if (!db.objectStoreNames.contains("inventoryTransactions")) {
          const invStore = db.createObjectStore("inventoryTransactions", {
            keyPath: "id",
          });
          invStore.createIndex("productId", "productId", { unique: false });
          invStore.createIndex("timestamp", "timestamp", { unique: false });
        }

        // Meta store for app state
        if (!db.objectStoreNames.contains("meta")) {
          db.createObjectStore("meta", { keyPath: "key" });
        }
      };
    });

    await this.dbPromise;
  }

  private getStore(
    storeName: StoreName,
    mode: IDBTransactionMode = "readonly"
  ): IDBObjectStore | null {
    if (!this.db) {
      return null;
    }
    const transaction = this.db.transaction(storeName, mode);
    return transaction.objectStore(storeName);
  }

  // Generic CRUD operations
  async put<T extends StoreName>(
    storeName: T,
    data: DBSchema[T]
  ): Promise<void> {
    await this.init();
    if (!this.db) return; // Skip in non-browser environments
    return new Promise((resolve, reject) => {
      const store = this.getStore(storeName, "readwrite");
      if (!store) return resolve();
      const request = store.put(data);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async get<T extends StoreName>(
    storeName: T,
    id: string
  ): Promise<DBSchema[T] | undefined> {
    await this.init();
    if (!this.db) return undefined; // Return undefined in non-browser environments
    return new Promise((resolve, reject) => {
      const store = this.getStore(storeName);
      if (!store) return resolve(undefined);
      const request = store.get(id);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async getAll<T extends StoreName>(storeName: T): Promise<DBSchema[T][]> {
    await this.init();
    if (!this.db) return []; // Return empty array in non-browser environments
    return new Promise((resolve, reject) => {
      const store = this.getStore(storeName);
      if (!store) return resolve([]);
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async delete(storeName: StoreName, id: string): Promise<void> {
    await this.init();
    if (!this.db) return; // Skip in non-browser environments
    return new Promise((resolve, reject) => {
      const store = this.getStore(storeName, "readwrite");
      if (!store) return resolve();
      const request = store.delete(id);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async clear(storeName: StoreName): Promise<void> {
    await this.init();
    if (!this.db) return; // Skip in non-browser environments
    return new Promise((resolve, reject) => {
      const store = this.getStore(storeName, "readwrite");
      if (!store) return resolve();
      const request = store.clear();
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  // Indexed queries for efficient lookups
  async getByIndex<T extends StoreName>(
    storeName: T,
    indexName: string,
    value: IDBValidKey
  ): Promise<DBSchema[T][]> {
    await this.init();
    if (!this.db) return []; // Return empty array in non-browser environments
    return new Promise((resolve, reject) => {
      const store = this.getStore(storeName);
      if (!store) return resolve([]);
      const index = store.index(indexName);
      const request = index.getAll(value);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  // Range queries for efficient filtering
  async getByRange<T extends StoreName>(
    storeName: T,
    indexName: string,
    lower: IDBValidKey,
    upper: IDBValidKey
  ): Promise<DBSchema[T][]> {
    await this.init();
    if (!this.db) return []; // Return empty array in non-browser environments
    return new Promise((resolve, reject) => {
      const store = this.getStore(storeName);
      if (!store) return resolve([]);
      const index = store.index(indexName);
      const range = IDBKeyRange.bound(lower, upper);
      const request = index.getAll(range);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  // Bulk operations for performance
  async bulkPut<T extends StoreName>(
    storeName: T,
    items: DBSchema[T][]
  ): Promise<void> {
    await this.init();
    if (!this.db) return; // Skip in non-browser environments
    return new Promise((resolve, reject) => {
      if (!this.db) return resolve();

      const transaction = this.db.transaction(storeName, "readwrite");
      const store = transaction.objectStore(storeName);

      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);

      items.forEach((item) => store.put(item));
    });
  }

  // Transaction support for atomic operations
  async transaction<T>(
    storeNames: StoreName[],
    mode: IDBTransactionMode,
    callback: (stores: Map<StoreName, IDBObjectStore>) => Promise<T>
  ): Promise<T> {
    await this.init();
    if (!this.db) {
      return Promise.reject(
        new Error("Database not available in this environment")
      );
    }
    return new Promise((resolve, reject) => {
      if (!this.db) return reject(new Error("Database not initialized"));

      const transaction = this.db.transaction(storeNames, mode);
      const stores = new Map<StoreName, IDBObjectStore>();

      storeNames.forEach((name) => {
        stores.set(name, transaction.objectStore(name));
      });

      transaction.oncomplete = () => {
        callback(stores).then(resolve).catch(reject);
      };
      transaction.onerror = () => reject(transaction.error);
    });
  }

  // Meta operations
  async setMeta(key: string, value: unknown): Promise<void> {
    await this.put("meta", { key, value });
  }

  async getMeta<T>(key: string): Promise<T | undefined> {
    const result = await this.get("meta", key);
    return result?.value as T | undefined;
  }
}

export const db = new IndexedDBManager();
