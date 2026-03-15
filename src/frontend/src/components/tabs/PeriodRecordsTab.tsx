import { useQuery } from "@tanstack/react-query";
import { useActor } from "../../hooks/useActor";
import { Badge } from "../ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";

export default function PeriodRecordsTab() {
  const { actor } = useActor();

  const { data: teachers = [], isLoading: loadingTeachers } = useQuery({
    queryKey: ["teachers"],
    queryFn: () => actor!.getAllTeachers(),
    enabled: !!actor,
  });

  const { data: allPeriods = [], isLoading: loadingPeriods } = useQuery({
    queryKey: ["all-periods-records", teachers.map((t) => t.id).join()],
    queryFn: async () => {
      const results = await Promise.all(
        teachers.map((t) => actor!.getPeriodsByTeacher(t.id)),
      );
      return results.flat();
    },
    enabled: !!actor && teachers.length > 0,
  });

  const isLoading = loadingTeachers || loadingPeriods;

  const getStats = (teacherId: string) => {
    const myPeriods = allPeriods.filter((p) => p.teacherId === teacherId);
    const regular = myPeriods.filter((p) => !p.isProxy).length;
    const proxy = myPeriods.filter((p) => p.isProxy).length;
    return { total: myPeriods.length, regular, proxy };
  };

  return (
    <div>
      <h2 className="text-xl font-semibold mb-4">Teacher Period Records</h2>
      {isLoading ? (
        <div
          className="text-muted-foreground text-sm"
          data-ocid="records.loading_state"
        >
          Loading...
        </div>
      ) : teachers.length === 0 ? (
        <div
          className="text-muted-foreground text-sm py-8 text-center"
          data-ocid="records.empty_state"
        >
          No teachers found.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {teachers.map((t, i) => {
            const { total, regular, proxy } = getStats(t.id);
            return (
              <Card key={t.id} data-ocid={`records.card.${i + 1}`}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center justify-between">
                    {t.name}
                    <Badge variant="outline">{total} periods</Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">
                      Regular Periods
                    </span>
                    <span className="font-semibold">{regular}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Proxy Periods</span>
                    <span className="font-semibold text-amber-600">
                      {proxy}
                    </span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
