"use client";

import { useEffect, useState } from "react";
import { posEvents } from "@/lib/pos/event-emitter";
import { X } from "lucide-react";

interface Announcement {
  id: string;
  message: string;
  priority: "polite" | "assertive";
}

export function VisualAnnouncer() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);

  useEffect(() => {
    const handleAnnouncement = (data: {
      message: string;
      priority: "polite" | "assertive";
    }) => {
      const id = Math.random().toString(36).substr(2, 9);
      const newAnnouncement = { ...data, id };

      setAnnouncements((prev) => [...prev, newAnnouncement]);

      // Auto dismiss after 3 seconds
      setTimeout(() => {
        setAnnouncements((prev) => prev.filter((a) => a.id !== id));
      }, 3000);
    };

    const unsubscribe = posEvents.on("announcement", handleAnnouncement);
    return () => unsubscribe();
  }, []);

  if (announcements.length === 0) return null;

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 w-full max-w-sm px-4 pointer-events-none">
      {announcements.map((announcement) => (
        <div
          key={announcement.id}
          className={`
            pointer-events-auto flex items-center justify-between p-4 rounded-lg shadow-lg border animate-in slide-in-from-bottom-5 fade-in duration-300
            ${
              announcement.priority === "assertive"
                ? "bg-destructive text-destructive-foreground border-destructive"
                : "bg-foreground text-background border-border"
            }
          `}
          role="status"
        >
          <p className="text-sm font-medium">{announcement.message}</p>
          <button
            onClick={() =>
              setAnnouncements((prev) =>
                prev.filter((a) => a.id !== announcement.id)
              )
            }
            className="ml-4 hover:opacity-70"
            aria-label="Dismiss"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
