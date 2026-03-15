import { useQuery } from "@tanstack/react-query";
import { useActor } from "../../hooks/useActor";
import { Badge } from "../ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";

interface Props {
  teacherId: string;
}

export default function MyRecordTab({ teacherId }: Props) {
  const { actor } = useActor();

  const { data: periods = [], isLoading } = useQuery({
    queryKey: ["teacher-periods", teacherId],
    queryFn: () => actor!.getPeriodsByTeacher(teacherId),
    enabled: !!actor,
  });

  const { data: allAttendance = [] } = useQuery({
    queryKey: ["all-attendance"],
    queryFn: () => actor!.getAllAttendanceRecords(),
    enabled: !!actor,
  });

  const regular = periods.filter((p) => !p.isProxy).length;
  const proxy = periods.filter((p) => p.isProxy).length;
  const total = periods.length;

  const periodIds = periods.map((p) => p.id);
  const attendanceMarked = allAttendance.filter((r) =>
    periodIds.includes(r.periodId),
  ).length;

  return (
    <div>
      <h2 className="text-xl font-semibold mb-4">My Period Record</h2>
      {isLoading ? (
        <div
          className="text-muted-foreground text-sm"
          data-ocid="my-record.loading_state"
        >
          Loading...
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card data-ocid="my-record.card.1">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground font-medium">
                Total Periods
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{total}</div>
            </CardContent>
          </Card>
          <Card data-ocid="my-record.card.2">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground font-medium">
                Regular Periods
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-primary">{regular}</div>
            </CardContent>
          </Card>
          <Card data-ocid="my-record.card.3">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground font-medium">
                Proxy Periods
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-amber-600">{proxy}</div>
              {proxy > 0 && (
                <Badge variant="secondary" className="mt-1">
                  Covered {proxy} substitution{proxy > 1 ? "s" : ""}
                </Badge>
              )}
            </CardContent>
          </Card>
          <Card data-ocid="my-record.card.4">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground font-medium">
                Attendance Records
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-600">
                {attendanceMarked}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Student records marked
              </p>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
