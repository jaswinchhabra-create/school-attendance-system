import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import type { AttendanceRecord } from "../../backend";
import { useActor } from "../../hooks/useActor";
import { Button } from "../ui/button";
import { Card, CardContent } from "../ui/card";
import { Label } from "../ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";

interface Props {
  teacherId: string;
}

function fromNs(ns: bigint): string {
  return new Date(Number(ns / BigInt(1_000_000))).toLocaleDateString();
}

export default function MarkAttendanceTab({ teacherId }: Props) {
  const { actor } = useActor();
  const qc = useQueryClient();
  const [selectedPeriod, setSelectedPeriod] = useState("");
  const [attendance, setAttendance] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);

  const { data: periods = [] } = useQuery({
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

  const period = periods.find((p) => p.id === selectedPeriod);
  const subject = subjects.find((s) => s.id === period?.subjectId);

  const { data: students = [] } = useQuery({
    queryKey: ["students", subject?.classId],
    queryFn: () => actor!.getStudentsByClass(subject!.classId),
    enabled: !!actor && !!subject?.classId,
  });

  const { data: existingRecords = [] } = useQuery({
    queryKey: ["attendance-period", selectedPeriod],
    queryFn: () => actor!.getAttendanceByPeriod(selectedPeriod),
    enabled: !!actor && !!selectedPeriod,
  });

  const initAttendance = () => {
    const map: Record<string, boolean> = {};
    for (const s of students) {
      const existing = existingRecords.find((r) => r.studentId === s.id);
      map[s.id] = existing ? existing.isPresent : true;
    }
    return map;
  };

  const currentAttendance =
    Object.keys(attendance).length > 0 ? attendance : initAttendance();

  const submit = useMutation({
    mutationFn: async () => {
      const records: AttendanceRecord[] = students.map((s) => ({
        id:
          existingRecords.find((r) => r.studentId === s.id)?.id ??
          crypto.randomUUID(),
        studentId: s.id,
        periodId: selectedPeriod,
        isPresent: currentAttendance[s.id] ?? true,
        markedAt: BigInt(Date.now()) * BigInt(1_000_000),
      }));
      await Promise.all(records.map((r) => actor!.markAttendance(r)));
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["attendance-period"] });
      qc.invalidateQueries({ queryKey: ["all-attendance"] });
      setSubmitted(true);
      toast.success("Attendance saved successfully!");
    },
  });

  const cls = subject ? classes.find((c) => c.id === subject.classId) : null;

  return (
    <div>
      <h2 className="text-xl font-semibold mb-4">Mark Attendance</h2>

      <div className="mb-6 max-w-sm">
        <Label className="mb-1 block">Select Period</Label>
        <Select
          value={selectedPeriod}
          onValueChange={(v) => {
            setSelectedPeriod(v);
            setAttendance({});
            setSubmitted(false);
          }}
        >
          <SelectTrigger data-ocid="mark-attendance.select">
            <SelectValue placeholder="Choose a period" />
          </SelectTrigger>
          <SelectContent>
            {periods.map((p) => {
              const subj = subjects.find((s) => s.id === p.subjectId);
              return (
                <SelectItem key={p.id} value={p.id}>
                  {fromNs(p.date)} — Period {p.periodNumber.toString()}{" "}
                  {subj ? `(${subj.name})` : ""} {p.isProxy ? "[PROXY]" : ""}
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
      </div>

      {selectedPeriod && subject && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <div>
              <span className="text-sm font-medium">{subject.name}</span>
              {cls && (
                <span className="text-sm text-muted-foreground ml-2">
                  — {cls.name} {cls.section}
                </span>
              )}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const all: Record<string, boolean> = {};
                for (const s of students) {
                  all[s.id] = true;
                }
                setAttendance(all);
              }}
              data-ocid="mark-attendance.secondary_button"
            >
              Mark All Present
            </Button>
          </div>

          {students.length === 0 ? (
            <div
              className="text-muted-foreground text-sm py-4"
              data-ocid="mark-attendance.empty_state"
            >
              No students in this class.
            </div>
          ) : (
            <div className="space-y-2">
              {students.map((s, i) => {
                const isPresent = currentAttendance[s.id] ?? true;
                return (
                  <Card
                    key={s.id}
                    className={`border-l-4 ${isPresent ? "border-l-green-500" : "border-l-red-500"}`}
                    data-ocid={`mark-attendance.item.${i + 1}`}
                  >
                    <CardContent className="py-3 px-4 flex items-center justify-between">
                      <div>
                        <span className="font-medium">{s.name}</span>
                        <span className="text-sm text-muted-foreground ml-2">
                          Roll #{s.rollNumber.toString()}
                        </span>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant={isPresent ? "default" : "outline"}
                          className={
                            isPresent ? "bg-green-600 hover:bg-green-700" : ""
                          }
                          onClick={() =>
                            setAttendance((prev) => ({ ...prev, [s.id]: true }))
                          }
                          data-ocid={`mark-attendance.toggle.${i + 1}`}
                        >
                          Present
                        </Button>
                        <Button
                          size="sm"
                          variant={!isPresent ? "default" : "outline"}
                          className={
                            !isPresent ? "bg-red-600 hover:bg-red-700" : ""
                          }
                          onClick={() =>
                            setAttendance((prev) => ({
                              ...prev,
                              [s.id]: false,
                            }))
                          }
                          data-ocid={`mark-attendance.toggle.${i + 1}`}
                        >
                          Absent
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

          <div className="mt-4">
            {submitted ? (
              <div
                className="text-green-600 text-sm font-medium"
                data-ocid="mark-attendance.success_state"
              >
                Attendance saved!
              </div>
            ) : (
              <Button
                onClick={() => submit.mutate()}
                disabled={submit.isPending || students.length === 0}
                data-ocid="mark-attendance.submit_button"
              >
                {submit.isPending ? "Saving..." : "Submit Attendance"}
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
