import { useState } from "react";
import { useListMedications, useCreateMedication, useUpdateMedication, useDeleteMedication, getListMedicationsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Pill, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";

const COLORS = ["#10b981", "#3b82f6", "#8b5cf6", "#f59e0b", "#ef4444", "#06b6d4", "#ec4899", "#84cc16"];

const schema = z.object({
  name: z.string().min(1, "Name is required"),
  dosage: z.string().min(1, "Dosage is required"),
  unit: z.string().min(1, "Unit is required"),
  instructions: z.string().optional(),
  color: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

type Medication = {
  id: number;
  name: string;
  dosage: string;
  unit: string;
  instructions?: string | null;
  color?: string | null;
  isActive: boolean;
};

function MedForm({ defaultValues, onSubmit, isPending }: {
  defaultValues?: Partial<FormValues>;
  onSubmit: (values: FormValues) => void;
  isPending: boolean;
}) {
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", dosage: "", unit: "", instructions: "", color: COLORS[0], ...defaultValues },
  });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField control={form.control} name="name" render={({ field }) => (
          <FormItem>
            <FormLabel>Medication name</FormLabel>
            <FormControl><Input placeholder="e.g. Metformin" data-testid="input-med-name" {...field} /></FormControl>
            <FormMessage />
          </FormItem>
        )} />
        <div className="grid grid-cols-2 gap-3">
          <FormField control={form.control} name="dosage" render={({ field }) => (
            <FormItem>
              <FormLabel>Dosage</FormLabel>
              <FormControl><Input placeholder="e.g. 500" data-testid="input-dosage" {...field} /></FormControl>
              <FormMessage />
            </FormItem>
          )} />
          <FormField control={form.control} name="unit" render={({ field }) => (
            <FormItem>
              <FormLabel>Unit</FormLabel>
              <FormControl><Input placeholder="e.g. mg, ml" data-testid="input-unit" {...field} /></FormControl>
              <FormMessage />
            </FormItem>
          )} />
        </div>
        <FormField control={form.control} name="instructions" render={({ field }) => (
          <FormItem>
            <FormLabel>Instructions (optional)</FormLabel>
            <FormControl><Textarea placeholder="Take with food..." data-testid="input-instructions" {...field} /></FormControl>
            <FormMessage />
          </FormItem>
        )} />
        <FormField control={form.control} name="color" render={({ field }) => (
          <FormItem>
            <FormLabel>Color</FormLabel>
            <div className="flex gap-2 flex-wrap">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => field.onChange(c)}
                  className="w-7 h-7 rounded-full border-2 transition-transform hover:scale-110"
                  style={{ backgroundColor: c, borderColor: field.value === c ? "hsl(var(--foreground))" : "transparent" }}
                />
              ))}
            </div>
          </FormItem>
        )} />
        <Button type="submit" className="w-full" disabled={isPending}>
          {isPending ? "Saving..." : "Save medication"}
        </Button>
      </form>
    </Form>
  );
}

export default function MedicationsPage() {
  const { data: medications, isLoading } = useListMedications();
  const createMedication = useCreateMedication();
  const updateMedication = useUpdateMedication();
  const deleteMedication = useDeleteMedication();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [showAdd, setShowAdd] = useState(false);
  const [editMed, setEditMed] = useState<Medication | null>(null);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: getListMedicationsQueryKey() });

  const handleCreate = (values: FormValues) => {
    createMedication.mutate({ data: values }, {
      onSuccess: () => { invalidate(); setShowAdd(false); toast({ title: "Medication added" }); },
      onError: () => toast({ title: "Error", description: "Failed to add medication", variant: "destructive" }),
    });
  };

  const handleUpdate = (values: FormValues) => {
    if (!editMed) return;
    updateMedication.mutate({ id: editMed.id, data: values }, {
      onSuccess: () => { invalidate(); setEditMed(null); toast({ title: "Medication updated" }); },
      onError: () => toast({ title: "Error", description: "Failed to update medication", variant: "destructive" }),
    });
  };

  const handleDelete = (id: number) => {
    if (!confirm("Delete this medication? All associated reminders will also be deleted.")) return;
    deleteMedication.mutate({ id }, {
      onSuccess: () => { invalidate(); toast({ title: "Medication deleted" }); },
      onError: () => toast({ title: "Error", description: "Failed to delete", variant: "destructive" }),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Medications</h1>
          <p className="text-muted-foreground mt-1">Manage your medication list</p>
        </div>
        <Button onClick={() => setShowAdd(true)} data-testid="button-add-medication">
          <Plus className="w-4 h-4 mr-2" /> Add medication
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}
        </div>
      ) : !medications?.length ? (
        <Card>
          <CardContent className="py-16 text-center">
            <Pill className="w-10 h-10 mx-auto mb-4 text-muted-foreground/40" />
            <p className="font-medium">No medications yet</p>
            <p className="text-sm text-muted-foreground mt-1">Add your first medication to get started</p>
            <Button className="mt-4" onClick={() => setShowAdd(true)}>
              <Plus className="w-4 h-4 mr-2" /> Add medication
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {medications.map((med) => (
            <Card key={med.id} data-testid={`card-medication-${med.id}`}>
              <CardContent className="py-4 flex items-center gap-4">
                <div className="w-4 h-4 rounded-full shrink-0" style={{ backgroundColor: med.color ?? "#10b981" }} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold">{med.name}</p>
                    {!med.isActive && <Badge variant="outline" className="text-xs">Inactive</Badge>}
                  </div>
                  <p className="text-sm text-muted-foreground">{med.dosage} {med.unit}{med.instructions ? ` · ${med.instructions}` : ""}</p>
                </div>
                <div className="flex gap-2">
                  <Button size="icon" variant="ghost" data-testid={`button-edit-${med.id}`} onClick={() => setEditMed(med)}>
                    <Pencil className="w-4 h-4" />
                  </Button>
                  <Button size="icon" variant="ghost" className="text-destructive hover:text-destructive" data-testid={`button-delete-${med.id}`} onClick={() => handleDelete(med.id)}>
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
          <DialogHeader><DialogTitle>Add medication</DialogTitle></DialogHeader>
          <MedForm onSubmit={handleCreate} isPending={createMedication.isPending} />
        </DialogContent>
      </Dialog>

      <Dialog open={!!editMed} onOpenChange={(open) => !open && setEditMed(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit medication</DialogTitle></DialogHeader>
          {editMed && (
            <MedForm
              defaultValues={{ name: editMed.name, dosage: editMed.dosage, unit: editMed.unit, instructions: editMed.instructions ?? "", color: editMed.color ?? COLORS[0] }}
              onSubmit={handleUpdate}
              isPending={updateMedication.isPending}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
