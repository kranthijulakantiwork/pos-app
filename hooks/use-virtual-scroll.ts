"use client"

import type React from "react"

import { useState, useEffect, useRef, useCallback } from "react"

interface VirtualScrollOptions {
  itemHeight: number
  containerHeight: number
  itemCount: number
  overscan?: number // Number of items to render outside viewport
}

interface VirtualScrollResult {
  virtualItems: Array<{
    index: number
    start: number
    size: number
  }>
  totalHeight: number
  scrollToIndex: (index: number) => void
  containerRef: React.RefObject<HTMLDivElement>
}

/**
 * Custom hook for virtualized scrolling
 * Renders only visible items plus overscan buffer for smooth scrolling
 */
export function useVirtualScroll({
  itemHeight,
  containerHeight,
  itemCount,
  overscan = 3,
}: VirtualScrollOptions): VirtualScrollResult {
  const [scrollTop, setScrollTop] = useState(0)
  const containerRef = useRef<HTMLDivElement>(null)

  // Calculate visible range
  const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan)
  const endIndex = Math.min(itemCount - 1, Math.ceil((scrollTop + containerHeight) / itemHeight) + overscan)

  const virtualItems = []
  for (let i = startIndex; i <= endIndex; i++) {
    virtualItems.push({
      index: i,
      start: i * itemHeight,
      size: itemHeight,
    })
  }

  const totalHeight = itemCount * itemHeight

  const handleScroll = useCallback(() => {
    if (containerRef.current) {
      setScrollTop(containerRef.current.scrollTop)
    }
  }, [])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    container.addEventListener("scroll", handleScroll, { passive: true })
    return () => container.removeEventListener("scroll", handleScroll)
  }, [handleScroll])

  const scrollToIndex = useCallback(
    (index: number) => {
      if (containerRef.current) {
        containerRef.current.scrollTop = index * itemHeight
      }
    },
    [itemHeight],
  )

  return {
    virtualItems,
    totalHeight,
    scrollToIndex,
    containerRef,
  }
}
