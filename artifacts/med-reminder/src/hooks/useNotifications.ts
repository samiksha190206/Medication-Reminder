import { useEffect, useRef } from "react";
import { useListReminders, useCreateLog, getGetTodayRemindersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

function playAlertSound() {
  try {
    const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();
    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(523.25, ctx.currentTime);
    oscillator.frequency.setValueAtTime(659.25, ctx.currentTime + 0.15);
    oscillator.frequency.setValueAtTime(783.99, ctx.currentTime + 0.3);
    gainNode.gain.setValueAtTime(0.3, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
    oscillator.start(ctx.currentTime);
    oscillator.stop(ctx.currentTime + 0.8);
  } catch {
    // Audio not supported
  }
}

const DAY_NAMES = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

export function useNotifications(isAuthenticated: boolean) {
  const { data: reminders } = useListReminders({ query: { enabled: isAuthenticated } });
  const createLog = useCreateLog();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const notifiedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!isAuthenticated || !reminders) return;

    const check = () => {
      const now = new Date();
      const currentTime = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
      const currentDay = DAY_NAMES[now.getDay()];

      for (const reminder of reminders) {
        if (!reminder.isActive) continue;
        if (!reminder.days.includes(currentDay)) continue;
        if (reminder.time !== currentTime) continue;

        const key = `${reminder.id}-${currentTime}-${now.toDateString()}`;
        if (notifiedRef.current.has(key)) continue;
        notifiedRef.current.add(key);

        if (reminder.soundEnabled) {
          playAlertSound();
        }

        const medicationId = reminder.medicationId;
        const reminderId = reminder.id;

        toast({
          title: "Medication Reminder",
          description: `Time to take ${reminder.medicationName}. Tap "Mark Taken" in your schedule.`,
          duration: 30000,
        });

        void createLog.mutateAsync(
          { data: { medicationId, reminderId, status: "taken" } },
        ).then(() => {
          queryClient.invalidateQueries({ queryKey: getGetTodayRemindersQueryKey() });
        }).catch(() => {
          // user can manually mark later
        });
      }
    };

    check();
    const interval = setInterval(check, 30000);
    return () => clearInterval(interval);
  }, [reminders, isAuthenticated, createLog, queryClient, toast]);
}
