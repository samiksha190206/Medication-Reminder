import { useState } from "react";
import { useListCaregivers, useAddCaregiver, useRemoveCaregiver, getListCaregiversQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Users, UserX, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

const schema = z.object({
  caregiverEmail: z.string().email("Please enter a valid email"),
});

type FormValues = z.infer<typeof schema>;

export default function CaregiversPage() {
  const { data: caregivers, isLoading } = useListCaregivers();
  const addCaregiver = useAddCaregiver();
  const removeCaregiver = useRemoveCaregiver();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [showAdd, setShowAdd] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { caregiverEmail: "" },
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: getListCaregiversQueryKey() });

  const onSubmit = (values: FormValues) => {
    addCaregiver.mutate({ data: values }, {
      onSuccess: () => { invalidate(); setShowAdd(false); form.reset(); toast({ title: "Caregiver added" }); },
      onError: (err: unknown) => {
        const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? "Failed to add caregiver";
        toast({ title: "Error", description: msg, variant: "destructive" });
      },
    });
  };

  const handleRemove = (id: number) => {
    if (!confirm("Remove this caregiver?")) return;
    removeCaregiver.mutate({ id }, {
      onSuccess: () => { invalidate(); toast({ title: "Caregiver removed" }); },
      onError: () => toast({ title: "Error", description: "Failed to remove", variant: "destructive" }),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Caregivers</h1>
          <p className="text-muted-foreground mt-1">Manage who can help monitor your medications</p>
        </div>
        <Button onClick={() => setShowAdd(true)} data-testid="button-add-caregiver">
          <Plus className="w-4 h-4 mr-2" /> Add caregiver
        </Button>
      </div>

      <Card className="bg-primary/5 border-primary/20">
        <CardContent className="py-4 flex items-start gap-3">
          <UserCheck className="w-5 h-5 text-primary mt-0.5 shrink-0" />
          <div className="text-sm">
            <p className="font-medium">How caregiver access works</p>
            <p className="text-muted-foreground mt-0.5">
              Caregivers you add can view your medication schedule and health records. They must already have a MedReminder account. Enter their email address to grant access.
            </p>
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 2 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}
        </div>
      ) : !caregivers?.length ? (
        <Card>
          <CardContent className="py-16 text-center">
            <Users className="w-10 h-10 mx-auto mb-4 text-muted-foreground/40" />
            <p className="font-medium">No caregivers yet</p>
            <p className="text-sm text-muted-foreground mt-1">Add a caregiver to share your health information</p>
            <Button className="mt-4" onClick={() => setShowAdd(true)}>
              <Plus className="w-4 h-4 mr-2" /> Add caregiver
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {caregivers.map((caregiver) => (
            <Card key={caregiver.id} data-testid={`card-caregiver-${caregiver.id}`}>
              <CardContent className="py-4 flex items-center gap-4">
                <Avatar>
                  <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                    {caregiver.caregiverName.slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold">{caregiver.caregiverName}</p>
                  <p className="text-sm text-muted-foreground">{caregiver.caregiverEmail}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Added {format(new Date(caregiver.createdAt), "MMM d, yyyy")}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="text-destructive border-destructive/30 hover:bg-destructive/10"
                  data-testid={`button-remove-caregiver-${caregiver.id}`}
                  onClick={() => handleRemove(caregiver.id)}
                >
                  <UserX className="w-4 h-4 mr-1.5" />
                  Remove
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add caregiver</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground -mt-2">
            The caregiver must already have a MedReminder account.
          </p>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField control={form.control} name="caregiverEmail" render={({ field }) => (
                <FormItem>
                  <FormLabel>Caregiver email</FormLabel>
                  <FormControl>
                    <Input type="email" placeholder="caregiver@example.com" data-testid="input-email" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <Button type="submit" className="w-full" disabled={addCaregiver.isPending}>
                {addCaregiver.isPending ? "Adding..." : "Add caregiver"}
              </Button>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
