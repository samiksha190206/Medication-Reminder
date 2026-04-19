import { useState } from "react";
import { useListHealthRecords, useCreateHealthRecord, useDeleteHealthRecord, getListHealthRecordsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Activity, Trash2, Droplets, Heart, Weight, Thermometer, Wind } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

const RECORD_TYPES = [
  { value: "blood_pressure", label: "Blood Pressure", icon: Heart, defaultUnit: "mmHg" },
  { value: "blood_sugar", label: "Blood Sugar", icon: Droplets, defaultUnit: "mg/dL" },
  { value: "weight", label: "Weight", icon: Weight, defaultUnit: "kg" },
  { value: "heart_rate", label: "Heart Rate", icon: Activity, defaultUnit: "bpm" },
  { value: "temperature", label: "Temperature", icon: Thermometer, defaultUnit: "°C" },
  { value: "oxygen_saturation", label: "Oxygen Saturation", icon: Wind, defaultUnit: "%" },
  { value: "other", label: "Other", icon: Activity, defaultUnit: "" },
];

const schema = z.object({
  type: z.string().min(1, "Select a type"),
  value: z.string().min(1, "Value is required"),
  unit: z.string().min(1, "Unit is required"),
  notes: z.string().optional(),
  recordedAt: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

export default function HealthPage() {
  const { data: records, isLoading } = useListHealthRecords();
  const createHealthRecord = useCreateHealthRecord();
  const deleteHealthRecord = useDeleteHealthRecord();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [showAdd, setShowAdd] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { type: "", value: "", unit: "", notes: "", recordedAt: "" },
  });

  const watchType = form.watch("type");
  const selectedType = RECORD_TYPES.find((t) => t.value === watchType);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: getListHealthRecordsQueryKey() });

  const onSubmit = (values: FormValues) => {
    createHealthRecord.mutate({
      data: {
        type: values.type as "blood_pressure" | "blood_sugar" | "weight" | "heart_rate" | "temperature" | "oxygen_saturation" | "other",
        value: values.value,
        unit: values.unit,
        notes: values.notes || undefined,
        recordedAt: values.recordedAt ? new Date(values.recordedAt).toISOString() : undefined,
      }
    }, {
      onSuccess: () => { invalidate(); setShowAdd(false); form.reset(); toast({ title: "Record added" }); },
      onError: () => toast({ title: "Error", description: "Failed to add record", variant: "destructive" }),
    });
  };

  const handleDelete = (id: number) => {
    deleteHealthRecord.mutate({ id }, {
      onSuccess: () => { invalidate(); toast({ title: "Record deleted" }); },
      onError: () => toast({ title: "Error", description: "Failed to delete", variant: "destructive" }),
    });
  };

  const grouped = records?.reduce<Record<string, typeof records>>((acc, r) => {
    acc[r.type] = acc[r.type] ?? [];
    acc[r.type].push(r);
    return acc;
  }, {}) ?? {};

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Health Tracking</h1>
          <p className="text-muted-foreground mt-1">Log your vital signs and health metrics</p>
        </div>
        <Button onClick={() => setShowAdd(true)} data-testid="button-add-record">
          <Plus className="w-4 h-4 mr-2" /> Log reading
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}
        </div>
      ) : !records?.length ? (
        <Card>
          <CardContent className="py-16 text-center">
            <Activity className="w-10 h-10 mx-auto mb-4 text-muted-foreground/40" />
            <p className="font-medium">No health records yet</p>
            <p className="text-sm text-muted-foreground mt-1">Start tracking your vital signs</p>
            <Button className="mt-4" onClick={() => setShowAdd(true)}>
              <Plus className="w-4 h-4 mr-2" /> Log first reading
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {Object.entries(grouped).map(([type, recs]) => {
            const typeInfo = RECORD_TYPES.find((t) => t.value === type);
            const Icon = typeInfo?.icon ?? Activity;
            const latest = recs[recs.length - 1];
            return (
              <Card key={type}>
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Icon className="w-4 h-4 text-primary" />
                    {typeInfo?.label ?? type}
                    <Badge variant="outline" className="ml-auto text-xs font-medium">
                      Latest: {latest.value} {latest.unit}
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {[...recs].reverse().slice(0, 5).map((record) => (
                      <div
                        key={record.id}
                        data-testid={`record-row-${record.id}`}
                        className="flex items-center justify-between py-2 border-b border-border/50 last:border-0"
                      >
                        <div>
                          <span className="font-semibold">{record.value} {record.unit}</span>
                          {record.notes && <p className="text-xs text-muted-foreground mt-0.5">{record.notes}</p>}
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-xs text-muted-foreground">
                            {format(new Date(record.recordedAt), "MMM d, h:mm a")}
                          </span>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7 text-destructive hover:text-destructive"
                            data-testid={`button-delete-record-${record.id}`}
                            onClick={() => handleDelete(record.id)}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent>
          <DialogHeader><DialogTitle>Log health reading</DialogTitle></DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField control={form.control} name="type" render={({ field }) => (
                <FormItem>
                  <FormLabel>Measurement type</FormLabel>
                  <Select onValueChange={(v) => {
                    field.onChange(v);
                    const info = RECORD_TYPES.find((t) => t.value === v);
                    if (info?.defaultUnit) form.setValue("unit", info.defaultUnit);
                  }} value={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-type">
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {RECORD_TYPES.map((t) => (
                        <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />

              <div className="grid grid-cols-2 gap-3">
                <FormField control={form.control} name="value" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Value {selectedType && `(e.g. ${selectedType.value === "blood_pressure" ? "120/80" : "98"})`}</FormLabel>
                    <FormControl><Input placeholder="Enter value" data-testid="input-value" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="unit" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Unit</FormLabel>
                    <FormControl><Input placeholder="e.g. mg/dL" data-testid="input-unit" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>

              <FormField control={form.control} name="recordedAt" render={({ field }) => (
                <FormItem>
                  <FormLabel>Date & time (optional)</FormLabel>
                  <FormControl><Input type="datetime-local" data-testid="input-recorded-at" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />

              <FormField control={form.control} name="notes" render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes (optional)</FormLabel>
                  <FormControl><Textarea placeholder="Any additional notes..." data-testid="input-notes" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />

              <Button type="submit" className="w-full" disabled={createHealthRecord.isPending}>
                {createHealthRecord.isPending ? "Saving..." : "Save reading"}
              </Button>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
