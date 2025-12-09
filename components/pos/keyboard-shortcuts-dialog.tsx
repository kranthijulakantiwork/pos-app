"use client"

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Icons } from "@/lib/pos/icons"
import { Badge } from "@/components/ui/badge"

interface Shortcut {
  keys: string[]
  description: string
  category: string
}

const shortcuts: Shortcut[] = [
  { keys: ["F"], description: "Focus search", category: "Navigation" },
  { keys: ["M"], description: "Switch to menu view", category: "Navigation" },
  { keys: ["O"], description: "Switch to orders view", category: "Navigation" },
  { keys: ["C"], description: "View cart", category: "Cart" },
  { keys: ["Shift", "C"], description: "Clear cart", category: "Cart" },
  { keys: ["Enter"], description: "Checkout (when cart open)", category: "Cart" },
  { keys: ["Esc"], description: "Close modals/dialogs", category: "General" },
  { keys: ["?"], description: "Show this help", category: "General" },
  { keys: ["1-9"], description: "Quick add product", category: "Products" },
  { keys: ["Tab"], description: "Navigate interactive elements", category: "General" },
]

export function KeyboardShortcutsDialog() {
  const groupedShortcuts = shortcuts.reduce(
    (acc, shortcut) => {
      if (!acc[shortcut.category]) {
        acc[shortcut.category] = []
      }
      acc[shortcut.category].push(shortcut)
      return acc
    },
    {} as Record<string, Shortcut[]>,
  )

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" aria-label="View keyboard shortcuts">
          <span className="mr-2">
            <Icons.Keyboard />
          </span>
          Shortcuts
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Keyboard Shortcuts</DialogTitle>
        </DialogHeader>
        <div className="space-y-6 mt-4">
          {Object.entries(groupedShortcuts).map(([category, categoryShortcuts]) => (
            <div key={category}>
              <h3 className="font-semibold text-sm text-muted-foreground mb-3">{category}</h3>
              <div className="space-y-2">
                {categoryShortcuts.map((shortcut, index) => (
                  <div key={index} className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-accent">
                    <span className="text-sm">{shortcut.description}</span>
                    <div className="flex gap-1">
                      {shortcut.keys.map((key, keyIndex) => (
                        <Badge key={keyIndex} variant="outline" className="font-mono text-xs">
                          {key}
                        </Badge>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}
