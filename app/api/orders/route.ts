import { NextResponse } from "next/server"

// Mock API endpoint for orders sync
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const since = searchParams.get("since")

    // If requesting changes since a timestamp, return incremental changes
    if (since) {
      const timestamp = Number.parseInt(since)
      // In a real app, filter orders updated after timestamp
      // For demo, return empty array (no changes)
      return NextResponse.json([])
    }

    // Return empty orders for full sync (orders are created locally first)
    return NextResponse.json([])
  } catch (error) {
    console.error("[v0] Orders API error:", error)
    return NextResponse.json({ error: "Failed to fetch orders" }, { status: 500 })
  }
}

// Handle order creation
export async function POST(request: Request) {
  try {
    const order = await request.json()

    // In a real app, save to database and trigger kitchen/bar printers
    // For demo, return order with synced timestamp
    return NextResponse.json({
      ...order,
      updatedAt: Date.now(),
      syncStatus: "synced",
    })
  } catch (error) {
    console.error("[v0] Orders POST error:", error)
    return NextResponse.json({ error: "Failed to create order" }, { status: 500 })
  }
}
