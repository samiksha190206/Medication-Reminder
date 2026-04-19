import { useState } from "react";
import { useListReminders, useListMedications, useCreateReminder, useUpdateReminder, useDeleteReminder, getListRemindersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Bell, Pencil, Trash2, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const ALL_DAYS = [
  { value: "mon", label: "Mon" },
  { value: "tue", label: "Tue" },
  { value: "wed", label: "Wed" },
  { value: "thu", label: "Thu" },
  { value: "fri", label: "Fri" },
  { value: "sat", label: "Sat" },
  { value: "sun", label: "Sun" },
];

const schema = z.object({
  medicationId: z.coerce.number().min(1, "Select a medication"),
  time: z.string().min(1, "Time is required"),
  days: z.array(z.string()).min(1, "Select at least one day"),
  soundEnabled: z.boolean(),
});

type FormValues = z.infer<typeof schema>;

type Reminder = {
  id: number;
  medicationId: number;
  medicationName: string;
  medicationColor?: string | null;
  time: string;
  days: string[];
  isActive: boolean;
  soundEnabled: boolean;
};

function ReminderForm({ defaultValues, onSubmit, isPending }: {
  defaultValues?: Partial<FormValues>;
  onSubmit: (values: FormValues) => void;
  isPending: boolean;
}) {
  const { data: medications } = useListMedications();
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { medicationId: 0, time: "08:00", days: ["mon", "tue", "wed", "thu", "fri"], soundEnabled: true, ...defaultValues },
  });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField control={form.control} name="medicationId" render={({ field }) => (
          <FormItem>
            <FormLabel>Medication</FormLabel>
            <Select onValueChange={(v) => field.onChange(Number(v))} defaultValue={field.value ? String(field.value) : undefined}>
              <FormControl>
                <SelectTrigger data-testid="select-medication">
                  <SelectValue placeholder="Select medication" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                {medications?.map((m) => (
                  <SelectItem key={m.id} value={String(m.id)}>{m.name} ({m.dosage} {m.unit})</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )} />

        <FormField control={form.control} name="time" render={({ field }) => (
          <FormItem>
            <FormLabel>Time</FormLabel>
            <FormControl><Input type="time" data-testid="input-time" {...field} /></FormControl>
            <FormMessage />
          </FormItem>
        )} />

        <FormField control={form.control} name="days" render={() => (
          <FormItem>
            <FormLabel>Days</FormLabel>
            <div className="flex gap-2 flex-wrap">
              {ALL_DAYS.map((day) => (
                <FormField key={day.value} control={form.control} name="days" render={({ field }) => {
                  const checked = field.value?.includes(day.value);
                  return (
                    <button
                      type="button"
                      onClick={() => {
                        const current = field.value ?? [];
                        field.onChange(checked ? current.filter((d) => d !== day.value) : [...current, day.value]);
                      }}
                      className={cn(
                        "w-11 h-9 rounded-lg text-xs font-medium border transition-colors",
                        checked ? "bg-primary text-primary-foreground border-primary" : "bg-background text-foreground border-border hover:bg-muted"
                      )}
                    >
                      {day.label}
                    </button>
                  );
                }} />
              ))}
            </div>
            <FormMessage />
          </FormItem>
        )} />

        <FormField control={form.control} name="soundEnabled" render={({ field }) => (
          <FormItem className="flex items-center justify-between py-2">
            <div>
              <FormLabel className="text-sm font-medium">Sound alert</FormLabel>
              <p className="text-xs text-muted-foreground">Play a sound when this reminder fires</p>
            </div>
            <FormControl>
              <Switch checked={field.value} onCheckedChange={field.onChange} data-testid="switch-sound" />
            </FormControl>
          </FormItem>
        )} />

        <Button type="submit" className="w-full" disabled={isPending}>
          {isPending ? "Saving..." : "Save reminder"}
        </Button>
      </form>
    </Form>
  );
}

export default function RemindersPage() {
  const { data: reminders, isLoading } = useListReminders();
  const createReminder = useCreateReminder();
  const updateReminder = useUpdateReminder();
  const deleteReminder = useDeleteReminder();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [showAdd, setShowAdd] = useState(false);
  const [editReminder, setEditReminder] = useState<Reminder | null>(null);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: getListRemindersQueryKey() });

  const handleCreate = (values: FormValues) => {
    createReminder.mutate({ data: { ...values, days: values.days } }, {
      onSuccess: () => { invalidate(); setShowAdd(false); toast({ title: "Reminder added" }); },
      onError: () => toast({ title: "Error", description: "Failed to add reminder", variant: "destructive" }),
    });
  };

  const handleUpdate = (values: FormValues) => {
    if (!editReminder) return;
    updateReminder.mutate({ id: editReminder.id, data: { time: values.time, days: values.days, soundEnabled: values.soundEnabled } }, {
      onSuccess: () => { invalidate(); setEditReminder(null); toast({ title: "Reminder updated" }); },
      onError: () => toast({ title: "Error", description: "Failed to update", variant: "destructive" }),
    });
  };

  const handleToggleActive = (reminder: Reminder) => {
    updateReminder.mutate({ id: reminder.id, data: { isActive: !reminder.isActive } }, {
      onSuccess: () => invalidate(),
    });
  };

  const handleDelete = (id: number) => {
    if (!confirm("Delete this reminder?")) return;
    deleteReminder.mutate({ id }, {
      onSuccess: () => { invalidate(); toast({ title: "Reminder deleted" }); },
      onError: () => toast({ title: "Error", description: "Failed to delete", variant: "destructive" }),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Reminders</h1>
          <p className="text-muted-foreground mt-1">Set up your medication schedule</p>
        </div>
        <Button onClick={() => setShowAdd(true)} data-testid="button-add-reminder">
          <Plus className="w-4 h-4 mr-2" /> Add reminder
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
        </div>
      ) : !reminders?.length ? (
        <Card>
          <CardContent className="py-16 text-center">
            <Bell className="w-10 h-10 mx-auto mb-4 text-muted-foreground/40" />
            <p className="font-medium">No reminders yet</p>
            <p className="text-sm text-muted-foreground mt-1">Add medications first, then create reminders</p>
            <Button className="mt-4" onClick={() => setShowAdd(true)}>
              <Plus className="w-4 h-4 mr-2" /> Add reminder
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {reminders.map((reminder) => (
            <Card key={reminder.id} data-testid={`card-reminder-${reminder.id}`} className={cn(!reminder.isActive && "opacity-60")}>
              <CardContent className="py-4 flex items-center gap-4">
                <div className="w-4 h-4 rounded-full shrink-0" style={{ backgroundColor: reminder.medicationColor ?? "#10b981" }} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-semibold">{reminder.medicationName}</p>
                    <Badge variant="outline" className="text-xs font-mono">{reminder.time}</Badge>
                    {reminder.soundEnabled ? (
                      <Volume2 className="w-3.5 h-3.5 text-muted-foreground" />
                    ) : (
                      <VolumeX className="w-3.5 h-3.5 text-muted-foreground" />
                    )}
                  </div>
                  <div className="flex gap-1 mt-1.5 flex-wrap">
                    {reminder.days.map((day) => (
                      <span key={day} className="text-xs bg-muted px-1.5 py-0.5 rounded capitalize">{day}</span>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={reminder.isActive}
                    onCheckedChange={() => handleToggleActive(reminder)}
                    data-testid={`switch-active-${reminder.id}`}
                  />
                  <Button size="icon" variant="ghost" data-testid={`button-edit-${reminder.id}`} onClick={() => setEditReminder(reminder)}>
                    <Pencil className="w-4 h-4" />
                  </Button>
                  <Button size="icon" variant="ghost" className="text-destructive hover:text-destructive" data-testid={`button-delete-${reminder.id}`} onClick={() => handleDelete(reminder.id)}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add reminder</DialogTitle></DialogHeader>
          <ReminderForm onSubmit={handleCreate} isPending={createReminder.isPending} />
        </DialogContent>
      </Dialog>

      <Dialog open={!!editReminder} onOpenChange={(open) => !open && setEditReminder(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit reminder</DialogTitle></DialogHeader>
          {editReminder && (
            <ReminderForm
              defaultValues={{ medicationId: editReminder.medicationId, time: editReminder.time, days: editReminder.days, soundEnabled: editReminder.soundEnabled }}
              onSubmit={handleUpdate}
              isPending={updateReminder.isPending}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
