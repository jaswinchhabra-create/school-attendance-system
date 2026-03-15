import { useQuery } from "@tanstack/react-query";
import { useActor } from "../../hooks/useActor";
import { Badge } from "../ui/badge";
import { Card, CardContent } from "../ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../ui/table";

interface Props {
  teacherId: string;
}

function fromNs(ns: bigint): string {
  return new Date(Number(ns / BigInt(1_000_000))).toLocaleDateString();
}

export default function MyPeriodsTab({ teacherId }: Props) {
  const { actor } = useActor();

  const { data: periods = [], isLoading } = useQuery({
    queryKey: ["teacher-periods", teacherId],
    queryFn: () => actor!.getPeriodsByTeacher(teacherId),
    enabled: !!actor,
  });

  const uniqueSubjectIds = [...new Set(periods.map((p) => p.subjectId))];

  const { data: subjects = [] } = useQuery({
    queryKey: ["subjects-for-periods", uniqueSubjectIds.join(",")],
    queryFn: async () => {
      const results = await Promise.all(
        uniqueSubjectIds.map((id) => actor!.getSubject(id)),
      );
      return results.filter((s): s is NonNullable<typeof s> => s !== null);
    },
    enabled: !!actor && uniqueSubjectIds.length > 0,
  });

  const { data: classes = [] } = useQuery({
    queryKey: ["classes"],
    queryFn: () => actor!.getAllClasses(),
    enabled: !!actor,
  });

  const subjectMap = Object.fromEntries(subjects.map((s) => [s.id, s]));
  const classMap = Object.fromEntries(classes.map((c) => [c.id, c]));

  return (
    <div>
      <h2 className="text-xl font-semibold mb-4">My Periods</h2>
      {isLoading ? (
        <div
          className="text-muted-foreground text-sm"
          data-ocid="my-periods.loading_state"
        >
          Loading...
        </div>
      ) : periods.length === 0 ? (
        <Card data-ocid="my-periods.empty_state">
          <CardContent className="py-8 text-center text-muted-foreground text-sm">
            No periods assigned to you yet.
          </CardContent>
        </Card>
      ) : (
        <Table data-ocid="my-periods.table">
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Period #</TableHead>
              <TableHead>Subject</TableHead>
              <TableHead>Class</TableHead>
              <TableHead>Type</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {periods.map((p, i) => {
              const subject = subjectMap[p.subjectId];
              const cls = subject ? classMap[subject.classId] : null;
              return (
                <TableRow key={p.id} data-ocid={`my-periods.row.${i + 1}`}>
                  <TableCell>{fromNs(p.date)}</TableCell>
                  <TableCell>{p.periodNumber.toString()}</TableCell>
                  <TableCell>{subject?.name ?? "—"}</TableCell>
                  <TableCell>
                    {cls ? `${cls.name} - ${cls.section}` : "—"}
                  </TableCell>
                  <TableCell>
                    {p.isProxy ? (
                      <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100">
                        PROXY
                      </Badge>
                    ) : (
                      <Badge variant="outline">Regular</Badge>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
