"use client";

import { useState, useCallback, useRef, Suspense } from "react";
import { usePOSStore } from "@/hooks/use-pos-store";
import { ProductGrid } from "@/components/pos/product-grid";
import { CartPanel } from "@/components/pos/cart-panel";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ShoppingCart, ClipboardList, Loader2 } from "lucide-react";
import type { PaymentMethod } from "@/lib/pos/types";
import {
  useKeyboardShortcuts,
  useAnnouncer,
} from "@/hooks/use-keyboard-shortcuts";
import { LiveRegion } from "@/components/pos/live-region";
import { VisualAnnouncer } from "@/components/pos/visual-announcer";
import type { CartItem } from "@/lib/pos/types";

const OrderQueue = dynamic(
  () =>
    import("@/components/pos/order-queue").then((mod) => ({
      default: mod.OrderQueue,
    })),
  {
    loading: () => (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    ),
    ssr: false,
  }
);

const StatusBar = dynamic(
  () =>
    import("@/components/pos/status-bar").then((mod) => ({
      default: mod.StatusBar,
    })),
  {
    ssr: false,
  }
);

const KeyboardShortcutsDialog = dynamic(
  () =>
    import("@/components/pos/keyboard-shortcuts-dialog").then((mod) => ({
      default: mod.KeyboardShortcutsDialog,
    })),
  { ssr: false }
);

const InventoryDashboard = dynamic(
  () =>
    import("@/components/pos/inventory-dashboard").then((mod) => ({
      default: mod.InventoryDashboard,
    })),
  { ssr: false }
);

export default function POSPage() {
  const {
    products,
    orders,
    cart,
    isOnline,
    isInitialized,
    syncQueueLength,
    pendingPrintJobs,
    addToCart,
    updateCartItem,
    removeFromCart,
    clearCart,
    getCartTotal,
    createOrder,
    updateOrderStatus,
    updateProductStock,
    getInventoryTransactions,
  } = usePOSStore();

  const [searchQuery, setSearchQuery] = useState("");
  const [activeView, setActiveView] = useState<"menu" | "orders" | "inventory">(
    "menu"
  );
  const [showCart, setShowCart] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const announce = useAnnouncer();

  const handleUpdateQuantity = useCallback(
    (itemId: string, quantity: number) => {
      updateCartItem(itemId, {
        quantity,
        totalPrice:
          (cart.find((i) => i.id === itemId)?.unitPrice ?? 0) * quantity,
      });
    },
    [updateCartItem, cart]
  );

  const handleCheckout = useCallback(
    async (paymentMethod: PaymentMethod, notes?: string) => {
      await createOrder(paymentMethod, notes);
      setShowCart(false);
    },
    [createOrder]
  );

  const handleAddToCartWithAnnounce = useCallback(
    (item: CartItem) => {
      addToCart(item);
      announce(`Added ${item.product.name} to cart`, "polite");
    },
    [addToCart, announce]
  );

  useKeyboardShortcuts([
    {
      key: "f",
      action: () => {
        setActiveView("menu");
        setTimeout(() => searchInputRef.current?.focus(), 100);
        announce("Focused on search field", "polite");
      },
      description: "Focus search",
    },
    {
      key: "m",
      action: () => {
        setActiveView("menu");
        announce("Switched to menu view", "polite");
      },
      description: "Switch to menu",
    },
    {
      key: "o",
      action: () => {
        setActiveView("orders");
        announce("Switched to orders view", "polite");
      },
      description: "Switch to orders",
    },
    {
      key: "c",
      action: () => {
        if (cart.length > 0) {
          setShowCart(true);
          announce(`Cart opened with ${cart.length} items`, "polite");
        }
      },
      description: "View cart",
    },
    {
      key: "c",
      shift: true,
      action: () => {
        if (cart.length > 0) {
          clearCart();
          announce("Cart cleared", "assertive");
        }
      },
      description: "Clear cart",
    },
    {
      key: "?",
      action: () => {
        const dialog = document.querySelector(
          '[aria-label="View keyboard shortcuts"]'
        ) as HTMLButtonElement;
        dialog?.click();
      },
      description: "Show keyboard shortcuts",
    },
  ]);

  const totals = getCartTotal();
  const deviceId =
    typeof window !== "undefined"
      ? localStorage.getItem("pos-device-id") || "unknown"
      : "unknown";

  if (!isInitialized) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <div
          className="flex flex-col items-center gap-4"
          role="status"
          aria-live="polite"
        >
          <Loader2
            className="w-8 h-8 animate-spin text-primary"
            aria-hidden="true"
          />
          <p className="text-muted-foreground">Loading POS System...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-background">
      <LiveRegion />
      <VisualAnnouncer />

      {/* Status Bar */}
      <Suspense
        fallback={<div className="h-12 bg-card border-b border-border" />}
      >
        <StatusBar
          isOnline={isOnline}
          syncQueueLength={syncQueueLength}
          pendingPrintJobsCount={pendingPrintJobs.length}
          deviceId={deviceId}
        />
      </Suspense>

      <main className="flex-1 flex overflow-hidden" role="main">
        {/* Left Panel - Menu / Orders Toggle */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* View Tabs */}
          <div className="p-3 border-b border-border">
            <Tabs
              value={activeView}
              onValueChange={(v) =>
                setActiveView(v as "menu" | "orders" | "inventory")
              }
            >
              <TabsList className="w-full" aria-label="Main navigation">
                <TabsTrigger
                  value="menu"
                  className="flex-1"
                  aria-label="View menu"
                >
                  Menu
                </TabsTrigger>
                <TabsTrigger
                  value="orders"
                  className="flex-1"
                  aria-label="View orders"
                >
                  Orders
                  {orders.filter(
                    (o) => o.status !== "completed" && o.status !== "cancelled"
                  ).length > 0 && (
                    <span
                      className="ml-2 px-1.5 py-0.5 text-xs bg-primary text-primary-foreground rounded-full"
                      aria-label={`${
                        orders.filter(
                          (o) =>
                            o.status !== "completed" && o.status !== "cancelled"
                        ).length
                      } active orders`}
                    >
                      {
                        orders.filter(
                          (o) =>
                            o.status !== "completed" && o.status !== "cancelled"
                        ).length
                      }
                    </span>
                  )}
                </TabsTrigger>
                <TabsTrigger
                  value="inventory"
                  className="flex-1"
                  aria-label="View inventory"
                >
                  Inventory
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          {/* Content Area */}
          <div className="flex-1 overflow-hidden">
            {activeView === "menu" ? (
              <ProductGrid
                products={products}
                onAddToCart={handleAddToCartWithAnnounce}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                searchInputRef={searchInputRef}
              />
            ) : (
              <Suspense
                fallback={
                  <div className="flex items-center justify-center p-8">
                    <Loader2 className="w-6 h-6 animate-spin" />
                  </div>
                }
              >
                <OrderQueue
                  orders={orders}
                  onUpdateStatus={updateOrderStatus}
                />
              </Suspense>
            )}
            {activeView === "inventory" && (
              <Suspense
                fallback={
                  <div className="flex items-center justify-center p-8">
                    <Loader2 className="w-6 h-6 animate-spin" />
                  </div>
                }
              >
                <InventoryDashboard
                  products={products}
                  onUpdateStock={updateProductStock}
                  getTransactions={getInventoryTransactions}
                />
              </Suspense>
            )}
          </div>
        </div>

        {/* Right Panel - Cart (Desktop) */}
        <aside
          className="hidden lg:flex lg:w-80 xl:w-96 border-l border-border flex-col"
          aria-label="Shopping cart"
        >
          <CartPanel
            items={cart}
            onUpdateQuantity={handleUpdateQuantity}
            onRemoveItem={removeFromCart}
            onClearCart={clearCart}
            onCheckout={handleCheckout}
            totals={totals}
          />
        </aside>

        {/* Order Queue Panel (Desktop) */}
        <aside
          className="hidden lg:flex lg:w-80 xl:w-96 border-l border-border flex-col"
          aria-label="Order queue"
        >
          <div className="p-3 border-b border-border">
            <h2 className="font-semibold text-lg flex items-center gap-2">
              <ClipboardList className="w-5 h-5" aria-hidden="true" />
              Order Queue
            </h2>
          </div>
          <div className="flex-1 overflow-hidden">
            <Suspense
              fallback={
                <div className="flex items-center justify-center p-8">
                  <Loader2 className="w-6 h-6 animate-spin" />
                </div>
              }
            >
              <OrderQueue orders={orders} onUpdateStatus={updateOrderStatus} />
            </Suspense>
          </div>
        </aside>
      </main>

      {/* Mobile Cart Button */}
      <div className="lg:hidden p-3 border-t border-border bg-card">
        <Button
          className="w-full h-12 text-base relative touch-manipulation"
          onClick={() => setShowCart(true)}
          aria-label={`View cart with ${
            cart.length
          } items, total ${totals.total.toFixed(2)} dollars`}
        >
          <ShoppingCart className="w-5 h-5 mr-2" aria-hidden="true" />
          View Cart
          {cart.length > 0 && (
            <span
              className="absolute right-3 top-1/2 -translate-y-1/2 bg-primary-foreground text-primary px-2 py-0.5 rounded-full text-sm font-semibold"
              aria-hidden="true"
            >
              ${totals.total.toFixed(2)}
            </span>
          )}
        </Button>
      </div>

      {/* Mobile Cart Drawer */}
      {showCart && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Shopping cart"
        >
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setShowCart(false)}
            aria-hidden="true"
          />
          <div className="absolute right-0 top-0 bottom-0 w-full max-w-sm bg-card shadow-xl flex flex-col">
            <div className="flex items-center justify-between p-3 border-b border-border">
              <h2 className="font-semibold text-lg" id="cart-title">
                Your Cart
              </h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowCart(false)}
                aria-label="Close cart"
              >
                Close
              </Button>
            </div>
            <div className="flex-1 overflow-hidden">
              <CartPanel
                items={cart}
                onUpdateQuantity={handleUpdateQuantity}
                onRemoveItem={removeFromCart}
                onClearCart={clearCart}
                onCheckout={handleCheckout}
                totals={totals}
              />
            </div>
          </div>
        </div>
      )}

      <div className="fixed bottom-4 right-4 z-40">
        <Suspense fallback={null}>
          <KeyboardShortcutsDialog />
        </Suspense>
      </div>
    </div>
  );
}
