"use client"

import type React from "react"
import { Icons } from "@/lib/pos/icons"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import type { Order, OrderStatus } from "@/lib/pos/types"

interface OrderQueueProps {
  orders: Order[]
  onUpdateStatus: (orderId: string, status: OrderStatus) => void
}

const statusConfig: Record<OrderStatus, { label: string; color: string; icon: React.ReactNode }> = {
  pending: {
    label: "Pending",
    color: "bg-yellow-500/10 text-yellow-600 border-yellow-500/20",
    icon: <Icons.Clock />,
  },
  preparing: {
    label: "Preparing",
    color: "bg-blue-500/10 text-blue-600 border-blue-500/20",
    icon: <Icons.ChefHat />,
  },
  ready: {
    label: "Ready",
    color: "bg-green-500/10 text-green-600 border-green-500/20",
    icon: <Icons.CheckCircle />,
  },
  completed: {
    label: "Completed",
    color: "bg-muted text-muted-foreground border-border",
    icon: <Icons.CheckCircle />,
  },
  cancelled: {
    label: "Cancelled",
    color: "bg-destructive/10 text-destructive border-destructive/20",
    icon: <Icons.XCircle />,
  },
}

const nextStatus: Partial<Record<OrderStatus, OrderStatus>> = {
  pending: "preparing",
  preparing: "ready",
  ready: "completed",
}

export function OrderQueue({ orders, onUpdateStatus }: OrderQueueProps) {
  // Filter to show active orders (not completed or cancelled)
  const activeOrders = orders.filter((o) => o.status !== "completed" && o.status !== "cancelled").slice(0, 20) // Show latest 20 active orders

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp)
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  }

  const getElapsedTime = (timestamp: number) => {
    const elapsed = Date.now() - timestamp
    const minutes = Math.floor(elapsed / 60000)
    if (minutes < 1) return "Just now"
    if (minutes < 60) return `${minutes}m ago`
    return `${Math.floor(minutes / 60)}h ${minutes % 60}m ago`
  }

  if (activeOrders.length === 0) {
    return (
      <div
        className="flex flex-col items-center justify-center h-full text-muted-foreground p-6"
        role="status"
        aria-live="polite"
      >
        <div className="w-12 h-12 mb-3 opacity-50 flex items-center justify-center">
          <Icons.ChefHat />
        </div>
        <p className="font-medium">No active orders</p>
        <p className="text-sm mt-1">Orders will appear here when placed</p>
      </div>
    )
  }

  return (
    <ul className="space-y-3 p-3 overflow-y-auto scroll-smooth-touch" aria-label="Active orders" aria-live="polite">
      {activeOrders.map((order) => {
        const status = statusConfig[order.status]
        const next = nextStatus[order.status]

        return (
          <li
            key={order.id}
            className="bg-card border border-border rounded-lg overflow-hidden"
            role="article"
            aria-labelledby={`order-${order.id}-title`}
          >
            {/* Order Header */}
            <div className="flex items-center justify-between p-3 border-b border-border">
              <div className="flex items-center gap-3">
                <span id={`order-${order.id}-title`} className="text-xl font-bold">
                  #{order.orderNumber}
                </span>
                <Badge
                  className={`${status.color} flex items-center gap-1`}
                  aria-label={`Order status: ${status.label}`}
                >
                  <span aria-hidden="true">{status.icon}</span>
                  {status.label}
                </Badge>
              </div>
              <div className="text-right text-sm text-muted-foreground">
                <div>
                  <time dateTime={new Date(order.createdAt).toISOString()}>{formatTime(order.createdAt)}</time>
                </div>
                <div className="text-xs" aria-label={`Placed ${getElapsedTime(order.createdAt)}`}>
                  {getElapsedTime(order.createdAt)}
                </div>
              </div>
            </div>

            {/* Order Items */}
            <div className="p-3 space-y-1.5">
              <ul className="space-y-1.5" aria-label="Order items">
                {order.items.map((item, idx) => (
                  <li key={idx} className="flex justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-primary" aria-label={`Quantity: ${item.quantity}`}>
                        {item.quantity}x
                      </span>
                      <span>{item.product.name}</span>
                    </div>
                  </li>
                ))}
              </ul>
              {order.notes && (
                <p className="text-xs text-muted-foreground italic pt-1 border-t border-border mt-2">
                  <span className="font-medium">Note:</span> {order.notes}
                </p>
              )}
            </div>

            {/* Actions */}
            {next && (
              <div className="p-3 border-t border-border bg-muted/30">
                <Button
                  className="w-full touch-manipulation"
                  onClick={() => onUpdateStatus(order.id, next)}
                  aria-label={`Mark order ${order.orderNumber} as ${statusConfig[next].label}`}
                >
                  Mark as {statusConfig[next].label}
                </Button>
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}
