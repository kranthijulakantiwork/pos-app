import { NextResponse } from "next/server"

interface RouteContext {
  params: Promise<{ id: string }>
}

// Handle product updates
export async function PUT(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params
    const product = await request.json()

    // In a real app, update in database
    // For demo, return updated product with timestamp
    return NextResponse.json({
      ...product,
      id,
      updatedAt: Date.now(),
    })
  } catch (error) {
    console.error("[v0] Products PUT error:", error)
    return NextResponse.json({ error: "Failed to update product" }, { status: 500 })
  }
}

// Handle product deletion
export async function DELETE(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params

    // In a real app, delete from database
    // For demo, just return success
    return NextResponse.json({ success: true, id })
  } catch (error) {
    console.error("[v0] Products DELETE error:", error)
    return NextResponse.json({ error: "Failed to delete product" }, { status: 500 })
  }
}
