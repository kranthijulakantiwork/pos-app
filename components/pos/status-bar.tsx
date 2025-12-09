"use client"

import { Badge } from "@/components/ui/badge"
import { Icons } from "@/lib/pos/icons"

interface StatusBarProps {
  isOnline: boolean
  syncQueueLength: number
  pendingPrintJobsCount: number
  deviceId: string
}

export function StatusBar({ isOnline, syncQueueLength, pendingPrintJobsCount, deviceId }: StatusBarProps) {
  return (
    <header
      className="flex items-center justify-between px-4 py-2 bg-secondary/50 border-b border-border text-sm"
      role="banner"
    >
      <div className="flex items-center gap-4" role="status" aria-live="polite" aria-label="System status">
        {/* Online Status */}
        <div className="flex items-center gap-1.5">
          {isOnline ? (
            <>
              <div className="text-green-500">
                <Icons.Wifi />
              </div>
              <span className="text-green-600">
                <span className="sr-only">Network status: </span>Online
              </span>
            </>
          ) : (
            <>
              <div className="text-destructive">
                <Icons.WifiOff />
              </div>
              <span className="text-destructive">
                <span className="sr-only">Network status: </span>Offline
              </span>
            </>
          )}
        </div>

        {/* Sync Status */}
        <div className="flex items-center gap-1.5">
          {syncQueueLength > 0 ? (
            <>
              <div className="text-yellow-500">
                <Icons.Cloud />
              </div>
              <span className="text-yellow-600">
                <span className="sr-only">Sync status: </span>
                {syncQueueLength} pending
              </span>
            </>
          ) : (
            <>
              <div className="text-green-500">
                <Icons.Cloud />
              </div>
              <span className="text-muted-foreground">
                <span className="sr-only">Sync status: </span>Synced
              </span>
            </>
          )}
        </div>

        {/* Print Queue */}
        {pendingPrintJobsCount > 0 && (
          <div className="flex items-center gap-1.5">
            <div className="text-blue-500">
              <Icons.Printer />
            </div>
            <span className="text-blue-600">
              <span className="sr-only">Print queue: </span>
              {pendingPrintJobsCount} printing
            </span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2">
        <Badge variant="outline" className="text-xs font-mono" aria-label={`Device ID: ${deviceId}`}>
          {deviceId.slice(0, 16)}...
        </Badge>
      </div>
    </header>
  )
}
