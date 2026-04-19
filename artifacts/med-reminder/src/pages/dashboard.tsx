import { useGetDashboardSummary, useGetTodayReminders, useGetAdherence, useCreateLog, getGetTodayRemindersQueryKey, getGetDashboardSummaryQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { Activity, Bell, Check, Pill, Flame, Clock, ChevronRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { format } from "date-fns";

function StatCard({ label, value, icon: Icon, sublabel }: { label: string; value: string | number; icon: React.ElementType; sublabel?: string }) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm text-muted-foreground font-medium">{label}</p>
            <p className="text-3xl font-bold mt-1" data-testid={`stat-${label.toLowerCase().replace(/\s+/g, "-")}`}>{value}</p>
            {sublabel && <p className="text-xs text-muted-foreground mt-1">{sublabel}</p>}
          </div>
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <Icon className="w-5 h-5 text-primary" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

const STATUS_COLORS: Record<string, string> = {
  taken: "bg-green-100 text-green-700 border-green-200",
  pending: "bg-yellow-100 text-yellow-700 border-yellow-200",
  skipped: "bg-orange-100 text-orange-700 border-orange-200",
  missed: "bg-red-100 text-red-700 border-red-200",
};

export default function DashboardPage() {
  const { data: summary, isLoading: summaryLoading } = useGetDashboardSummary();
  const { data: todayReminders, isLoading: remindersLoading } = useGetTodayReminders();
  const { data: adherence } = useGetAdherence();
  const createLog = useCreateLog();
  const queryClient = useQueryClient();

  const handleMarkTaken = (reminder: { reminderId: number; medicationId: number }) => {
    createLog.mutate(
      { data: { medicationId: reminder.medicationId, reminderId: reminder.reminderId, status: "taken" } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetTodayRemindersQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
        },
      }
    );
  };

  const chartData = adherence?.map((a) => ({
    date: format(new Date(a.date + "T00:00:00"), "EEE"),
    rate: a.rate,
    taken: a.taken,
    total: a.total,
  })) ?? [];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground mt-1">{format(new Date(), "EEEE, MMMM d, yyyy")}</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {summaryLoading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)
        ) : (
          <>
            <StatCard label="Medications" value={summary?.totalMedications ?? 0} icon={Pill} sublabel="Active medications" />
            <StatCard label="Reminders" value={summary?.activeReminders ?? 0} icon={Bell} sublabel="Active schedules" />
            <StatCard
              label="Today's Progress"
              value={`${summary?.todayTaken ?? 0}/${summary?.todayTotal ?? 0}`}
              icon={Check}
              sublabel="Doses taken"
            />
            <StatCard
              label="Adherence"
              value={`${summary?.adherenceRate ?? 0}%`}
              icon={Activity}
              sublabel="Last 30 days"
            />
          </>
        )}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <Clock className="w-4 h-4 text-primary" />
              Today's Schedule
            </CardTitle>
          </CardHeader>
          <CardContent>
            {remindersLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-14 rounded-xl" />)}
              </div>
            ) : !todayReminders?.length ? (
              <div className="py-8 text-center text-muted-foreground">
                <Bell className="w-8 h-8 mx-auto mb-3 opacity-30" />
                <p className="text-sm">No medications scheduled for today</p>
              </div>
            ) : (
              <div className="space-y-2">
                {todayReminders.map((reminder) => (
                  <div
                    key={reminder.reminderId}
                    data-testid={`reminder-card-${reminder.reminderId}`}
                    className="flex items-center gap-3 p-3 rounded-xl bg-muted/40 hover:bg-muted/60 transition-colors"
                  >
                    <div
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: reminder.medicationColor ?? "#4F7EF7" }}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{reminder.medicationName}</p>
                      <p className="text-xs text-muted-foreground">{reminder.dosage} {reminder.unit} · {reminder.time}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant="outline"
                        className={cn("text-xs capitalize", STATUS_COLORS[reminder.status])}
                      >
                        {reminder.status}
                      </Badge>
                      {reminder.status === "pending" && (
                        <Button
                          size="sm"
                          variant="outline"
                          data-testid={`button-mark-taken-${reminder.reminderId}`}
                          onClick={() => handleMarkTaken(reminder)}
                          disabled={createLog.isPending}
                          className="h-7 text-xs"
                        >
                          <Check className="w-3 h-3 mr-1" />
                          Take
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <Flame className="w-4 h-4 text-primary" />
              7-Day Adherence
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!chartData.length ? (
              <div className="py-8 text-center text-muted-foreground">
                <Activity className="w-8 h-8 mx-auto mb-3 opacity-30" />
                <p className="text-sm">No data yet</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={chartData} barSize={28}>
                  <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
                  <YAxis domain={[0, 100]} tickFormatter={(v) => `${v}%`} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} width={36} />
                  <Tooltip
                    formatter={(v) => [`${v}%`, "Adherence"]}
                    contentStyle={{ borderRadius: "12px", border: "1px solid hsl(var(--border))", fontSize: "12px" }}
                  />
                  <Bar dataKey="rate" radius={[6, 6, 0, 0]}>
                    {chartData.map((entry, index) => (
                      <Cell key={index} fill={entry.rate >= 80 ? "hsl(var(--chart-1))" : entry.rate >= 50 ? "hsl(var(--chart-4))" : "hsl(var(--chart-5))"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Overall adherence streak</p>
              <p className="text-2xl font-bold mt-0.5">{summary?.streakDays ?? 0} days</p>
            </div>
            <div className="flex items-center gap-1 text-sm text-primary font-medium">
              View all activity <ChevronRight className="w-4 h-4" />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
