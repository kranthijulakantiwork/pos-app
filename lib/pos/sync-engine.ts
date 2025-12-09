// Bidirectional sync engine with conflict resolution

import { db } from "./indexed-db"
import { posEvents } from "./event-emitter"
import type { Order, Product, SyncQueueItem, SyncStatus } from "./types"

type SyncType = "full" | "incremental" | "force-push" | "force-pull"

interface SyncResult {
  success: boolean
  synced: number
  failed: number
  conflicts: number
}

export class SyncEngine {
  private config = {
    baseUrl: "/api",
    pollInterval: 30000,
    maxRetries: 3,
    batchSize: 50,
  }

  private pollTimer: ReturnType<typeof setInterval> | null = null
  private isSyncing = false

  startSync(): void {
    if (this.pollTimer) return
    this.performFullSync()
    this.pollTimer = setInterval(() => {
      if (typeof window !== "undefined" && navigator.onLine) this.performIncrementalSync()
    }, this.config.pollInterval)
  }

  stopSync(): void {
    if (this.pollTimer) {
      clearInterval(this.pollTimer)
      this.pollTimer = null
    }
  }

  async performFullSync(): Promise<SyncResult> {
    if (this.isSyncing || (typeof window !== "undefined" && !navigator.onLine)) {
      return { success: false, synced: 0, failed: 0, conflicts: 0 }
    }

    this.isSyncing = true
    posEvents.emit("sync-started", { type: "full" as SyncType })

    const result: SyncResult = { success: true, synced: 0, failed: 0, conflicts: 0 }

    try {
      const pushResult = await this.pushLocalChanges()
      result.synced += pushResult.synced
      result.failed += pushResult.failed

      const pullResult = await this.pullServerData()
      result.synced += pullResult.synced
      result.conflicts = pullResult.conflicts

      await db.setMeta("lastSyncTime", Date.now())
      posEvents.emit("sync-completed", result)
    } catch (error) {
      result.success = false
      posEvents.emit("sync-error", error)
    } finally {
      this.isSyncing = false
    }

    return result
  }

  async performIncrementalSync(): Promise<SyncResult> {
    if (this.isSyncing || (typeof window !== "undefined" && !navigator.onLine)) {
      return { success: false, synced: 0, failed: 0, conflicts: 0 }
    }

    this.isSyncing = true
    posEvents.emit("sync-started", { type: "incremental" as SyncType })

    const result: SyncResult = { success: true, synced: 0, failed: 0, conflicts: 0 }

    try {
      const lastSync = (await db.getMeta<number>("lastSyncTime")) || 0
      const pushResult = await this.pushLocalChanges()
      result.synced += pushResult.synced
      result.failed += pushResult.failed

      const pullResult = await this.pullChangesSince(lastSync)
      result.synced += pullResult.synced
      result.conflicts = pullResult.conflicts

      await db.setMeta("lastSyncTime", Date.now())
      posEvents.emit("sync-completed", result)
    } catch (error) {
      result.success = false
      posEvents.emit("sync-error", error)
    } finally {
      this.isSyncing = false
    }

    return result
  }

  private async pushLocalChanges(): Promise<{ synced: number; failed: number }> {
    const queue = await db.getAll("syncQueue")
    let synced = 0
    let failed = 0

    for (let i = 0; i < queue.length; i += this.config.batchSize) {
      const batch = queue.slice(i, i + this.config.batchSize)
      for (const item of batch) {
        const success = await this.syncQueueItem(item)
        success ? (synced++, await db.delete("syncQueue", item.id)) : failed++
      }
    }

    return { synced, failed }
  }

  private async syncQueueItem(item: SyncQueueItem): Promise<boolean> {
    try {
      const endpoint = `${this.config.baseUrl}/${item.entity}s`
      const data = item.data as { id?: string }
      const url = item.type === "create" ? endpoint : `${endpoint}/${data.id}`
      const method = item.type === "create" ? "POST" : item.type === "update" ? "PUT" : "DELETE"

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: method !== "DELETE" ? JSON.stringify(item.data) : undefined,
      })

      if (!response.ok) throw new Error(`Sync failed: ${response.status}`)

      if (item.type !== "delete") {
        const serverData = await response.json()
        await this.handleServerResponse(item, serverData)
      }

      if (item.entity === "order") {
        await this.updateOrderSyncStatus((data as Order).id, "synced")
      }

      return true
    } catch (error) {
      await db.put("syncQueue", {
        ...item,
        retryCount: item.retryCount + 1,
        lastError: error instanceof Error ? error.message : "Unknown error",
      })
      return false
    }
  }

  private async handleServerResponse(item: SyncQueueItem, serverData: unknown): Promise<void> {
    if (!serverData) return

    const localData = item.data as { updatedAt?: number }
    const remoteData = serverData as { updatedAt?: number }

    if (remoteData.updatedAt && localData.updatedAt && remoteData.updatedAt > localData.updatedAt) {
      posEvents.emit("sync-conflict", { entity: item.entity, local: item.data, remote: serverData })
      if (item.entity === "order") await db.put("orders", serverData as Order)
    }
  }

  private async updateOrderSyncStatus(orderId: string, status: SyncStatus): Promise<void> {
    const order = await db.get("orders", orderId)
    if (order) {
      order.syncStatus = status
      await db.put("orders", order)
    }
  }

  private async pullServerData(): Promise<{ synced: number; conflicts: number }> {
    let synced = 0
    let conflicts = 0

    const productsResult = await this.pullEntity<Product>("products")
    synced += productsResult.synced
    conflicts += productsResult.conflicts

    const ordersResult = await this.pullEntity<Order>("orders")
    synced += ordersResult.synced
    conflicts += ordersResult.conflicts

    return { synced, conflicts }
  }

  private async pullChangesSince(timestamp: number): Promise<{ synced: number; conflicts: number }> {
    let synced = 0
    let conflicts = 0

    for (const entity of ["products", "orders"] as const) {
      try {
        const response = await fetch(`${this.config.baseUrl}/${entity}?since=${timestamp}`)
        if (!response.ok) continue

        const changes: Array<{ id: string; data: unknown; timestamp: number; deleted?: boolean }> =
          await response.json()

        for (const change of changes) {
          const result = await this.applyChange(entity, change)
          if (result.applied) synced++
          if (result.conflict) conflicts++
        }
      } catch (error) {
        console.error(`Failed to pull ${entity} changes:`, error)
      }
    }

    return { synced, conflicts }
  }

  private async pullEntity<T extends { id: string }>(
    entity: "products" | "orders",
  ): Promise<{ synced: number; conflicts: number }> {
    try {
      const response = await fetch(`${this.config.baseUrl}/${entity}`)
      if (!response.ok) return { synced: 0, conflicts: 0 }

      const items: T[] = await response.json()
      let synced = 0
      let conflicts = 0

      for (const item of items) {
        const existing = await db.get(entity, item.id)

        if (!existing) {
          await db.put(entity, item)
          synced++
        } else {
          const localTs = (existing as unknown as { updatedAt?: number }).updatedAt || 0
          const remoteTs = (item as unknown as { updatedAt?: number }).updatedAt || 0

          if (remoteTs > localTs) {
            await db.put(entity, item)
            synced++
          } else if (localTs > remoteTs) {
            conflicts++
          }
        }
      }

      return { synced, conflicts }
    } catch {
      return { synced: 0, conflicts: 0 }
    }
  }

  private async applyChange<T>(
    entity: "products" | "orders",
    change: { id: string; data: T; timestamp: number; deleted?: boolean },
  ): Promise<{ applied: boolean; conflict: boolean }> {
    if (change.deleted) {
      await db.delete(entity, change.id)
      return { applied: true, conflict: false }
    }

    const existing = await db.get(entity, change.id)
    if (!existing) {
      await db.put(entity, change.data)
      return { applied: true, conflict: false }
    }

    const localTs = (existing as unknown as { updatedAt?: number }).updatedAt || 0
    if (change.timestamp > localTs) {
      await db.put(entity, change.data)
      return { applied: true, conflict: false }
    }

    return { applied: false, conflict: true }
  }

  getSyncStatus(): { isSyncing: boolean; isOnline: boolean } {
    return {
      isSyncing: this.isSyncing,
      isOnline: typeof window !== "undefined" ? navigator.onLine : true,
    }
  }
}

export const syncEngine = new SyncEngine()
