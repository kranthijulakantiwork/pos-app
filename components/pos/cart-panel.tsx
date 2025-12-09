"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Icons } from "@/lib/pos/icons"
import type { CartItem, PaymentMethod } from "@/lib/pos/types"

interface CartPanelProps {
  items: CartItem[]
  onUpdateQuantity: (itemId: string, quantity: number) => void
  onRemoveItem: (itemId: string) => void
  onClearCart: () => void
  onCheckout: (paymentMethod: PaymentMethod, notes?: string) => void
  totals: { subtotal: number; tax: number; total: number }
}

function PaymentModal({
  total,
  onConfirm,
  onClose,
}: {
  total: number
  onConfirm: (method: PaymentMethod, notes?: string) => void
  onClose: () => void
}) {
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod | null>(null)
  const [notes, setNotes] = useState("")
  const [cashReceived, setCashReceived] = useState("")

  const handleConfirm = () => {
    if (!selectedMethod) return
    onConfirm(selectedMethod, notes || undefined)
  }

  const change = selectedMethod === "cash" && cashReceived ? Number.parseFloat(cashReceived) - total : 0

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-title"
    >
      <div className="bg-card rounded-xl max-w-sm w-full">
        <div className="p-4 border-b border-border">
          <h2 id="payment-title" className="text-lg font-semibold">
            Payment
          </h2>
          <p className="text-2xl font-bold text-primary mt-1" aria-label={`Total amount: ${total.toFixed(2)} dollars`}>
            ${total.toFixed(2)}
          </p>
        </div>

        <div className="p-4 space-y-4">
          {/* Payment Methods */}
          <fieldset>
            <legend className="sr-only">Select payment method</legend>
            <div className="grid grid-cols-3 gap-3" role="radiogroup" aria-label="Payment methods">
              <button
                onClick={() => setSelectedMethod("cash")}
                className={`flex flex-col items-center gap-2 p-4 rounded-lg border transition-colors touch-manipulation focus:outline-none focus:ring-2 focus:ring-ring ${
                  selectedMethod === "cash" ? "border-primary bg-primary/10" : "border-border hover:border-primary/50"
                }`}
                role="radio"
                aria-checked={selectedMethod === "cash"}
                aria-label="Pay with cash"
              >
                <Icons.Banknote />
                <span className="text-sm font-medium">Cash</span>
              </button>
              <button
                onClick={() => setSelectedMethod("card")}
                className={`flex flex-col items-center gap-2 p-4 rounded-lg border transition-colors touch-manipulation focus:outline-none focus:ring-2 focus:ring-ring ${
                  selectedMethod === "card" ? "border-primary bg-primary/10" : "border-border hover:border-primary/50"
                }`}
                role="radio"
                aria-checked={selectedMethod === "card"}
                aria-label="Pay with card"
              >
                <Icons.CreditCard />
                <span className="text-sm font-medium">Card</span>
              </button>
              <button
                onClick={() => setSelectedMethod("mobile")}
                className={`flex flex-col items-center gap-2 p-4 rounded-lg border transition-colors touch-manipulation focus:outline-none focus:ring-2 focus:ring-ring ${
                  selectedMethod === "mobile" ? "border-primary bg-primary/10" : "border-border hover:border-primary/50"
                }`}
                role="radio"
                aria-checked={selectedMethod === "mobile"}
                aria-label="Pay with mobile payment"
              >
                <Icons.Smartphone />
                <span className="text-sm font-medium">Mobile</span>
              </button>
            </div>
          </fieldset>

          {/* Cash Amount Input */}
          {selectedMethod === "cash" && (
            <div className="space-y-2">
              <label htmlFor="cash-received" className="text-sm font-medium">
                Cash Received
              </label>
              <Input
                id="cash-received"
                type="number"
                step="0.01"
                placeholder="0.00"
                value={cashReceived}
                onChange={(e) => setCashReceived(e.target.value)}
                className="text-xl font-mono"
                aria-describedby="cash-change"
                aria-invalid={Number.parseFloat(cashReceived) < total}
              />
              {change > 0 && (
                <div
                  id="cash-change"
                  className="flex justify-between text-lg font-medium text-green-600"
                  role="status"
                  aria-live="polite"
                >
                  <span>Change:</span>
                  <span aria-label={`Change: ${change.toFixed(2)} dollars`}>${change.toFixed(2)}</span>
                </div>
              )}
            </div>
          )}

          {/* Order Notes */}
          <div className="space-y-2">
            <label htmlFor="order-notes" className="text-sm font-medium">
              Order Notes (optional)
            </label>
            <Input
              id="order-notes"
              placeholder="Any special notes..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
        </div>

        <div className="p-4 border-t border-border flex gap-3">
          <Button
            variant="outline"
            className="flex-1 bg-transparent touch-manipulation"
            onClick={onClose}
            aria-label="Cancel payment"
          >
            Cancel
          </Button>
          <Button
            className="flex-1 touch-manipulation"
            onClick={handleConfirm}
            disabled={!selectedMethod || (selectedMethod === "cash" && Number.parseFloat(cashReceived) < total)}
            aria-label="Complete order"
          >
            Complete Order
          </Button>
        </div>
      </div>
    </div>
  )
}

export function CartPanel({ items, onUpdateQuantity, onRemoveItem, onClearCart, onCheckout, totals }: CartPanelProps) {
  const [showPayment, setShowPayment] = useState(false)

  const handleCheckout = (method: PaymentMethod, notes?: string) => {
    onCheckout(method, notes)
    setShowPayment(false)
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col h-full">
        <div className="p-3 border-b border-border">
          <h2 className="font-semibold text-lg">Current Order</h2>
        </div>
        <div
          className="flex-1 flex flex-col items-center justify-center p-6 text-muted-foreground"
          role="status"
          aria-live="polite"
        >
          <p>Cart is empty</p>
          <p className="text-sm mt-1">Add items to start an order</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-3 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h2 className="font-semibold text-lg">Current Order</h2>
          <Badge variant="secondary" aria-label={`${items.length} items in cart`}>
            {items.length}
          </Badge>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={onClearCart}
          className="text-destructive hover:text-destructive touch-manipulation"
          aria-label="Clear all items from cart"
        >
          Clear
        </Button>
      </div>

      {/* Cart Items */}
      <ul className="flex-1 overflow-y-auto p-3 space-y-3 scroll-smooth-touch" aria-label="Cart items">
        {items.map((item) => (
          <li key={item.id} className="bg-secondary/50 rounded-lg p-3 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <h3 className="font-medium text-sm truncate">{item.product.name}</h3>
                {item.selectedModifiers.length > 0 && (
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {item.selectedModifiers.flatMap((m) => m.optionIds).join(", ")}
                  </p>
                )}
                {item.specialInstructions && (
                  <p className="text-xs text-muted-foreground italic mt-0.5">"{item.specialInstructions}"</p>
                )}
              </div>
              <span
                className="font-medium text-sm shrink-0"
                aria-label={`Item total: ${item.totalPrice.toFixed(2)} dollars`}
              >
                ${item.totalPrice.toFixed(2)}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <div
                className="flex items-center gap-2"
                role="group"
                aria-label={`Quantity controls for ${item.product.name}`}
              >
                <Button
                  variant="outline"
                  size="icon"
                  className="w-7 h-7 bg-transparent touch-manipulation"
                  onClick={() => {
                    if (item.quantity > 1) {
                      onUpdateQuantity(item.id, item.quantity - 1)
                    } else {
                      onRemoveItem(item.id)
                    }
                  }}
                  aria-label={item.quantity > 1 ? "Decrease quantity" : "Remove item"}
                >
                  <Icons.Minus />
                </Button>
                <span className="w-6 text-center text-sm font-medium" aria-live="polite" aria-atomic="true">
                  {item.quantity}
                </span>
                <Button
                  variant="outline"
                  size="icon"
                  className="w-7 h-7 bg-transparent touch-manipulation"
                  onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
                  aria-label="Increase quantity"
                >
                  <Icons.Plus />
                </Button>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="w-7 h-7 text-destructive hover:text-destructive touch-manipulation"
                onClick={() => onRemoveItem(item.id)}
                aria-label={`Remove ${item.product.name} from cart`}
              >
                <Icons.Trash />
              </Button>
            </div>
          </li>
        ))}
      </ul>

      {/* Totals & Checkout */}
      <div className="border-t border-border p-3 space-y-3 bg-card">
        <div className="space-y-1.5 text-sm" role="region" aria-label="Order totals" aria-live="polite">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Subtotal</span>
            <span aria-label={`Subtotal: ${totals.subtotal.toFixed(2)} dollars`}>${totals.subtotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Tax (8%)</span>
            <span aria-label={`Tax: ${totals.tax.toFixed(2)} dollars`}>${totals.tax.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-lg font-semibold pt-1.5 border-t border-border">
            <span>Total</span>
            <span className="text-primary" aria-label={`Total: ${totals.total.toFixed(2)} dollars`}>
              ${totals.total.toFixed(2)}
            </span>
          </div>
        </div>

        <Button
          className="w-full h-12 text-base font-medium touch-manipulation"
          onClick={() => setShowPayment(true)}
          aria-label={`Checkout, total ${totals.total.toFixed(2)} dollars`}
        >
          Checkout
        </Button>
      </div>

      {/* Payment Modal */}
      {showPayment && (
        <PaymentModal total={totals.total} onConfirm={handleCheckout} onClose={() => setShowPayment(false)} />
      )}
    </div>
  )
}
