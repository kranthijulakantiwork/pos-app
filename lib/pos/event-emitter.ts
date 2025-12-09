// Lightweight event emitter for pub/sub pattern

type EventCallback<T = unknown> = (data: T) => void

export class EventEmitter {
  private events: Map<string, Set<EventCallback>> = new Map()

  on<T>(event: string, callback: EventCallback<T>): () => void {
    if (!this.events.has(event)) {
      this.events.set(event, new Set())
    }
    this.events.get(event)!.add(callback as EventCallback)

    // Return unsubscribe function
    return () => this.off(event, callback as EventCallback)
  }

  off(event: string, callback: EventCallback): void {
    const callbacks = this.events.get(event)
    if (callbacks) {
      callbacks.delete(callback)
    }
  }

  emit<T>(event: string, data?: T): void {
    const callbacks = this.events.get(event)
    if (callbacks) {
      callbacks.forEach((callback) => {
        try {
          callback(data)
        } catch (error) {
          console.error(`Error in event handler for ${event}:`, error)
        }
      })
    }
  }

  once<T>(event: string, callback: EventCallback<T>): void {
    const wrapper: EventCallback = (data) => {
      this.off(event, wrapper)
      callback(data as T)
    }
    this.on(event, wrapper)
  }

  removeAllListeners(event?: string): void {
    if (event) {
      this.events.delete(event)
    } else {
      this.events.clear()
    }
  }
}

export const posEvents = new EventEmitter()
