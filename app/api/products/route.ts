import { NextResponse } from "next/server"
import { products as sampleProducts } from "@/lib/pos/sample-data"

// Mock API endpoint for products sync
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const since = searchParams.get("since")

    // If requesting changes since a timestamp, return incremental changes
    if (since) {
      const timestamp = Number.parseInt(since)
      // In a real app, filter products updated after timestamp
      // For demo, return empty array (no changes)
      return NextResponse.json([])
    }

    // Return all products for full sync
    return NextResponse.json(sampleProducts)
  } catch (error) {
    console.error("[v0] Products API error:", error)
    return NextResponse.json({ error: "Failed to fetch products" }, { status: 500 })
  }
}

// Handle product creation
export async function POST(request: Request) {
  try {
    const product = await request.json()
    // In a real app, save to database
    // For demo, just return the product with a timestamp
    return NextResponse.json({
      ...product,
      updatedAt: Date.now(),
    })
  } catch (error) {
    console.error("[v0] Products POST error:", error)
    return NextResponse.json({ error: "Failed to create product" }, { status: 500 })
  }
}
