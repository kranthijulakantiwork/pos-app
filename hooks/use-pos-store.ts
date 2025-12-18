"use client";

import { useState, useEffect, useCallback } from "react";
import { offlineStore } from "@/lib/pos/offline-data-store";
import { printManager } from "@/lib/pos/print-job-manager";
import { syncEngine } from "@/lib/pos/sync-engine";
import { posEvents } from "@/lib/pos/event-emitter";
import { sampleProducts } from "@/lib/pos/sample-data";
import type {
  Product,
  Order,
  CartItem,
  PrintJob,
  OrderStatus,
  PaymentMethod,
  InventoryTransaction,
} from "@/lib/pos/types";

export function usePOSStore() {
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isOnline, setIsOnline] = useState(true);
  const [isInitialized, setIsInitialized] = useState(false);
  const [syncQueueLength, setSyncQueueLength] = useState(0);
  const [pendingPrintJobs, setPendingPrintJobs] = useState<PrintJob[]>([]);

  // Initialize store
  useEffect(() => {
    const init = async () => {
      await offlineStore.init();

      // Load sample products if empty
      const existingProducts = await offlineStore.getProducts();
      if (existingProducts.length === 0) {
        await offlineStore.bulkLoadProducts(sampleProducts);
        setProducts(sampleProducts);
      } else {
        setProducts(existingProducts);
      }

      // Load cart
      const savedCart = await offlineStore.loadCart();
      setCart(savedCart);

      // Load orders
      const savedOrders = await offlineStore.getAllOrders();
      setOrders(savedOrders);

      // Check sync queue
      const queueLength = await offlineStore.getSyncQueueLength();
      setSyncQueueLength(queueLength);

      // Load pending print jobs
      const printJobs = await printManager.getPendingJobs();
      setPendingPrintJobs(printJobs);

      // Start sync engine
      syncEngine.startSync();

      setIsInitialized(true);
    };

    init();

    return () => {
      syncEngine.stopSync();
    };
  }, []);

  // Event listeners
  useEffect(() => {
    const unsubscribers = [
      posEvents.on("online-status-changed", (status: boolean) => {
        setIsOnline(status);
      }),
      posEvents.on("cart-updated", (updatedCart: CartItem[]) => {
        setCart(updatedCart);
      }),
      posEvents.on("cart-cleared", () => {
        setCart([]);
      }),
      posEvents.on("order-created", (order: Order) => {
        setOrders((prev) => [order, ...prev]);
      }),
      posEvents.on("order-updated", (order: Order) => {
        setOrders((prev) => prev.map((o) => (o.id === order.id ? order : o)));
      }),
      posEvents.on("sync-queued", async () => {
        const length = await offlineStore.getSyncQueueLength();
        setSyncQueueLength(length);
      }),
      posEvents.on("sync-completed", async () => {
        const length = await offlineStore.getSyncQueueLength();
        setSyncQueueLength(length);
      }),
      posEvents.on("print-job-queued", (job: PrintJob) => {
        setPendingPrintJobs((prev) => [...prev, job]);
      }),
      posEvents.on("print-job-completed", (job: PrintJob) => {
        setPendingPrintJobs((prev) => prev.filter((j) => j.id !== job.id));
      }),
      posEvents.on("product-updated", (product: Product) => {
        setProducts((prev) =>
          prev.map((p) => (p.id === product.id ? product : p))
        );
      }),
      posEvents.on("sync-conflict", (data: { entity: string }) => {
        posEvents.emit("announcement", {
          message: `Sync conflict detected in ${data.entity}. Remote version kept.`,
          priority: "assertive",
        });
      }),
    ];

    return () => {
      unsubscribers.forEach((unsub) => unsub());
    };
  }, []);

  // Cart operations
  const addToCart = useCallback(async (item: CartItem) => {
    const updatedCart = await offlineStore.addToCart(item);
    setCart([...updatedCart]);
  }, []);

  const updateCartItem = useCallback(
    async (itemId: string, updates: Partial<CartItem>) => {
      const updatedCart = await offlineStore.updateCartItem(itemId, updates);
      setCart([...updatedCart]);
    },
    []
  );

  const removeFromCart = useCallback(async (itemId: string) => {
    const updatedCart = await offlineStore.removeFromCart(itemId);
    setCart([...updatedCart]);
  }, []);

  const clearCart = useCallback(async () => {
    await offlineStore.clearCart();
    setCart([]);
  }, []);

  const getCartTotal = useCallback(() => {
    return offlineStore.getCartTotal();
  }, []);

  // Order operations
  const createOrder = useCallback(
    async (paymentMethod: PaymentMethod, notes?: string) => {
      const totals = offlineStore.getCartTotal();
      const currentCart = offlineStore.getCart();

      const order = await offlineStore.createOrder({
        items: currentCart,
        subtotal: totals.subtotal,
        tax: totals.tax,
        total: totals.total,
        status: "pending",
        paymentStatus: "paid",
        paymentMethod,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        notes,
      });

      // Queue print jobs
      await printManager.queuePrintJob(order, "receipt");
      await printManager.queuePrintJob(order, "kitchen");

      // Clear cart
      await offlineStore.clearCart();

      return order;
    },
    []
  );

  const updateOrderStatus = useCallback(
    async (orderId: string, status: OrderStatus) => {
      await offlineStore.updateOrder(orderId, { status });
    },
    []
  );

  // Product operations
  const getProductsByCategory = useCallback(
    (category: string) => {
      return products.filter((p) => p.category === category);
    },
    [products]
  );

  const searchProducts = useCallback(
    (query: string) => {
      const lowerQuery = query.toLowerCase();
      return products.filter(
        (p) =>
          p.name.toLowerCase().includes(lowerQuery) ||
          p.description.toLowerCase().includes(lowerQuery)
      );
    },
    [products]
  );

  const updateProductStock = useCallback(
    async (productId: string, quantity: number, reason?: string) => {
      await offlineStore.updateProductStock(productId, quantity, reason);
    },
    []
  );

  const getInventoryTransactions = useCallback(async (productId: string) => {
    return offlineStore.getInventoryTransactions(productId);
  }, []);

  return {
    // State
    products,
    orders,
    cart,
    isOnline,
    isInitialized,
    syncQueueLength,
    pendingPrintJobs,

    // Cart operations
    addToCart,
    updateCartItem,
    removeFromCart,
    clearCart,
    getCartTotal,

    // Order operations
    createOrder,
    updateOrderStatus,

    // Product operations
    getProductsByCategory,
    searchProducts,
    updateProductStock,
    getInventoryTransactions,
  };
}
