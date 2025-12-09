// Print job manager with queue, retry logic, and ESC/POS support

import { db } from "./indexed-db"
import { posEvents } from "./event-emitter"
import type { PrintJob, PrintJobData, Order } from "./types"

// ESC/POS command constants
const ESC = "\x1B"
const GS = "\x1D"

const ESCPOS = {
  INIT: ESC + "@",
  BOLD_ON: ESC + "E" + "\x01",
  BOLD_OFF: ESC + "E" + "\x00",
  ALIGN_CENTER: ESC + "a" + "\x01",
  ALIGN_LEFT: ESC + "a" + "\x00",
  ALIGN_RIGHT: ESC + "a" + "\x02",
  DOUBLE_HEIGHT: GS + "!" + "\x10",
  NORMAL_SIZE: GS + "!" + "\x00",
  CUT: GS + "V" + "\x00",
  FEED: ESC + "d" + "\x03",
  LINE: "--------------------------------\n",
}

interface PrinterConfig {
  id: string
  name: string
  type: "receipt" | "kitchen" | "bar"
  connection: "usb" | "network" | "bluetooth"
  address?: string
  port?: number
}

interface PrintTemplate {
  type: "receipt" | "kitchen" | "bar"
  generate: (data: PrintJobData) => string
}

export class PrintJobManager {
  private printers: Map<string, PrinterConfig> = new Map()
  private templates: Map<string, PrintTemplate> = new Map()
  private isProcessing = false
  private processingInterval: ReturnType<typeof setInterval> | null = null

  constructor() {
    this.registerDefaultTemplates()
    this.startProcessing()
  }

  private registerDefaultTemplates(): void {
    // Receipt template
    this.templates.set("receipt", {
      type: "receipt",
      generate: (data) => this.generateReceiptTemplate(data),
    })

    // Kitchen ticket template
    this.templates.set("kitchen", {
      type: "kitchen",
      generate: (data) => this.generateKitchenTemplate(data),
    })

    // Bar ticket template
    this.templates.set("bar", {
      type: "bar",
      generate: (data) => this.generateBarTemplate(data),
    })
  }

  private generateReceiptTemplate(data: PrintJobData): string {
    const lines: string[] = []

    // Header
    lines.push(ESCPOS.INIT)
    lines.push(ESCPOS.ALIGN_CENTER)
    lines.push(ESCPOS.DOUBLE_HEIGHT)
    lines.push(ESCPOS.BOLD_ON)
    lines.push("FOOD TRUCK POS\n")
    lines.push(ESCPOS.NORMAL_SIZE)
    lines.push(ESCPOS.BOLD_OFF)
    lines.push("123 Street Name\n")
    lines.push("City, State 12345\n")
    lines.push(ESCPOS.LINE)
    lines.push(ESCPOS.ALIGN_LEFT)

    // Order info
    lines.push(ESCPOS.BOLD_ON)
    lines.push(`Order #${data.orderNumber}\n`)
    lines.push(ESCPOS.BOLD_OFF)
    lines.push(`Date: ${new Date(data.timestamp).toLocaleString()}\n`)
    lines.push(ESCPOS.LINE)

    // Items
    data.items.forEach((item) => {
      const itemLine = `${item.quantity}x ${item.name}`
      const priceLine = `$${item.price.toFixed(2)}`
      const padding = 32 - itemLine.length - priceLine.length
      lines.push(`${itemLine}${" ".repeat(Math.max(1, padding))}${priceLine}\n`)

      if (item.modifiers && item.modifiers.length > 0) {
        item.modifiers.forEach((mod) => {
          lines.push(`   + ${mod}\n`)
        })
      }
    })

    lines.push(ESCPOS.LINE)

    // Totals
    lines.push(ESCPOS.ALIGN_RIGHT)
    lines.push(`Subtotal: $${data.subtotal.toFixed(2)}\n`)
    lines.push(`Tax: $${data.tax.toFixed(2)}\n`)
    lines.push(ESCPOS.BOLD_ON)
    lines.push(`TOTAL: $${data.total.toFixed(2)}\n`)
    lines.push(ESCPOS.BOLD_OFF)

    if (data.paymentMethod) {
      lines.push(`Paid by: ${data.paymentMethod.toUpperCase()}\n`)
    }

    // Footer
    lines.push(ESCPOS.LINE)
    lines.push(ESCPOS.ALIGN_CENTER)
    lines.push("Thank you for your order!\n")
    lines.push("Please come again\n")
    lines.push(ESCPOS.FEED)
    lines.push(ESCPOS.CUT)

    return lines.join("")
  }

  private generateKitchenTemplate(data: PrintJobData): string {
    const lines: string[] = []

    lines.push(ESCPOS.INIT)
    lines.push(ESCPOS.ALIGN_CENTER)
    lines.push(ESCPOS.DOUBLE_HEIGHT)
    lines.push(ESCPOS.BOLD_ON)
    lines.push(`*** ORDER #${data.orderNumber} ***\n`)
    lines.push(ESCPOS.NORMAL_SIZE)
    lines.push(ESCPOS.BOLD_OFF)
    lines.push(`Time: ${new Date(data.timestamp).toLocaleTimeString()}\n`)
    lines.push(ESCPOS.LINE)
    lines.push(ESCPOS.ALIGN_LEFT)

    // Items with large text for kitchen visibility
    data.items.forEach((item) => {
      lines.push(ESCPOS.DOUBLE_HEIGHT)
      lines.push(ESCPOS.BOLD_ON)
      lines.push(`${item.quantity}x ${item.name}\n`)
      lines.push(ESCPOS.NORMAL_SIZE)
      lines.push(ESCPOS.BOLD_OFF)

      if (item.modifiers && item.modifiers.length > 0) {
        item.modifiers.forEach((mod) => {
          lines.push(`   >>> ${mod}\n`)
        })
      }
      lines.push("\n")
    })

    if (data.notes) {
      lines.push(ESCPOS.LINE)
      lines.push(ESCPOS.BOLD_ON)
      lines.push(`NOTES: ${data.notes}\n`)
      lines.push(ESCPOS.BOLD_OFF)
    }

    lines.push(ESCPOS.FEED)
    lines.push(ESCPOS.CUT)

    return lines.join("")
  }

  private generateBarTemplate(data: PrintJobData): string {
    const lines: string[] = []

    lines.push(ESCPOS.INIT)
    lines.push(ESCPOS.ALIGN_CENTER)
    lines.push(ESCPOS.BOLD_ON)
    lines.push(`BAR - ORDER #${data.orderNumber}\n`)
    lines.push(ESCPOS.BOLD_OFF)
    lines.push(`${new Date(data.timestamp).toLocaleTimeString()}\n`)
    lines.push(ESCPOS.LINE)
    lines.push(ESCPOS.ALIGN_LEFT)

    // Filter for beverage items only (simplified - would need category info)
    data.items.forEach((item) => {
      lines.push(ESCPOS.BOLD_ON)
      lines.push(`${item.quantity}x ${item.name}\n`)
      lines.push(ESCPOS.BOLD_OFF)

      if (item.modifiers && item.modifiers.length > 0) {
        item.modifiers.forEach((mod) => {
          lines.push(`   - ${mod}\n`)
        })
      }
    })

    lines.push(ESCPOS.FEED)
    lines.push(ESCPOS.CUT)

    return lines.join("")
  }

  // ============ Printer Management ============

  registerPrinter(config: PrinterConfig): void {
    this.printers.set(config.id, config)
    posEvents.emit("printer-registered", config)
  }

  unregisterPrinter(printerId: string): void {
    this.printers.delete(printerId)
    posEvents.emit("printer-unregistered", printerId)
  }

  getPrinters(): PrinterConfig[] {
    return Array.from(this.printers.values())
  }

  // ============ Job Queue Management ============

  async queuePrintJob(order: Order, type: "receipt" | "kitchen" | "bar"): Promise<PrintJob> {
    const printData: PrintJobData = {
      orderNumber: order.orderNumber,
      items: order.items.map((item) => ({
        name: item.product.name,
        quantity: item.quantity,
        price: item.totalPrice,
        modifiers: item.selectedModifiers.map((m) => m.optionIds.join(", ")),
      })),
      subtotal: order.subtotal,
      tax: order.tax,
      total: order.total,
      paymentMethod: order.paymentMethod,
      timestamp: order.createdAt,
      notes: order.notes,
    }

    const job: PrintJob = {
      id: `print-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      type,
      orderId: order.id,
      status: "queued",
      priority: type === "kitchen" ? 1 : type === "bar" ? 2 : 3,
      retryCount: 0,
      createdAt: Date.now(),
      data: printData,
      destination: this.getDefaultPrinterForType(type),
    }

    await db.put("printJobs", job)
    posEvents.emit("print-job-queued", job)

    return job
  }

  private getDefaultPrinterForType(type: "receipt" | "kitchen" | "bar"): string {
    const printers = Array.from(this.printers.values())
    const matching = printers.find((p) => p.type === type)
    return matching?.id || "default"
  }

  async cancelPrintJob(jobId: string): Promise<void> {
    const job = await db.get("printJobs", jobId)
    if (job && job.status === "queued") {
      await db.delete("printJobs", jobId)
      posEvents.emit("print-job-cancelled", jobId)
    }
  }

  async retryPrintJob(jobId: string): Promise<void> {
    const job = await db.get("printJobs", jobId)
    if (job && job.status === "failed") {
      const updatedJob: PrintJob = {
        ...job,
        status: "queued",
        retryCount: 0,
      }
      await db.put("printJobs", updatedJob)
      posEvents.emit("print-job-retried", updatedJob)
    }
  }

  async getPendingJobs(): Promise<PrintJob[]> {
    return db.getByIndex("printJobs", "status", "queued")
  }

  async getFailedJobs(): Promise<PrintJob[]> {
    return db.getByIndex("printJobs", "status", "failed")
  }

  // ============ Job Processing ============

  private startProcessing(): void {
    if (this.processingInterval) return

    this.processingInterval = setInterval(() => {
      this.processNextJob()
    }, 1000) // Check every second
  }

  stopProcessing(): void {
    if (this.processingInterval) {
      clearInterval(this.processingInterval)
      this.processingInterval = null
    }
  }

  private async processNextJob(): Promise<void> {
    if (this.isProcessing) return

    const pendingJobs = await this.getPendingJobs()
    if (pendingJobs.length === 0) return

    // Sort by priority and creation time
    const sortedJobs = pendingJobs.sort((a, b) => {
      if (a.priority !== b.priority) return a.priority - b.priority
      return a.createdAt - b.createdAt
    })

    const job = sortedJobs[0]
    await this.processPrintJob(job)
  }

  private async processPrintJob(job: PrintJob): Promise<void> {
    this.isProcessing = true

    try {
      // Update status to printing
      const updatedJob: PrintJob = { ...job, status: "printing" }
      await db.put("printJobs", updatedJob)
      posEvents.emit("print-job-started", updatedJob)

      // Generate print content using template
      const template = this.templates.get(job.type)
      if (!template) {
        throw new Error(`No template found for type: ${job.type}`)
      }

      const content = template.generate(job.data)

      // Send to printer (simulated - in production, use Web USB or network)
      await this.sendToPrinter(job.destination, content)

      // Mark as completed
      const completedJob: PrintJob = { ...job, status: "completed" }
      await db.put("printJobs", completedJob)
      posEvents.emit("print-job-completed", completedJob)
    } catch (error) {
      // Handle failure with retry logic
      const failedJob: PrintJob = {
        ...job,
        status: job.retryCount >= 3 ? "failed" : "queued",
        retryCount: job.retryCount + 1,
      }
      await db.put("printJobs", failedJob)

      if (failedJob.status === "failed") {
        posEvents.emit("print-job-failed", failedJob)
      }
    } finally {
      this.isProcessing = false
    }
  }

  private async sendToPrinter(printerId: string, content: string): Promise<void> {
    const printer = this.printers.get(printerId)

    if (!printer) {
      // Fallback: output to console for development
      console.log("[Print Output]", content)
      return
    }

    // In production, implement actual printer communication:
    // - USB: Use Web USB API
    // - Network: Send to printer IP via HTTP/raw socket
    // - Bluetooth: Use Web Bluetooth API

    // Simulate print delay
    await new Promise((resolve) => setTimeout(resolve, 500))
  }

  // ============ Template Management ============

  registerTemplate(name: string, template: PrintTemplate): void {
    this.templates.set(name, template)
  }

  getTemplate(name: string): PrintTemplate | undefined {
    return this.templates.get(name)
  }
}

// Singleton instance
export const printManager = new PrintJobManager()
