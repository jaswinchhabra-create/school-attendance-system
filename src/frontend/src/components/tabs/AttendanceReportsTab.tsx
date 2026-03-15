import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useActor } from "../../hooks/useActor";
import { Badge } from "../ui/badge";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../ui/table";

function fromNs(ns: bigint): string {
  return new Date(Number(ns / BigInt(1_000_000))).toLocaleDateString();
}

export default function AttendanceReportsTab() {
  const { actor } = useActor();
  const [selectedClass, setSelectedClass] = useState("");
  const [selectedStudent, setSelectedStudent] = useState("");
  const [filterDate, setFilterDate] = useState("");

  const { data: classes = [] } = useQuery({
    queryKey: ["classes"],
    queryFn: () => actor!.getAllClasses(),
    enabled: !!actor,
  });
  const { data: students = [] } = useQuery({
    queryKey: ["students", selectedClass],
    queryFn: () => actor!.getStudentsByClass(selectedClass),
    enabled: !!actor && !!selectedClass,
  });
  const { data: allRecords = [], isLoading } = useQuery({
    queryKey: ["all-attendance"],
    queryFn: () => actor!.getAllAttendanceRecords(),
    enabled: !!actor,
  });
  const { data: allPeriods = [] } = useQuery({
    queryKey: ["all-periods-report"],
    queryFn: async () => {
      const teachers = await actor!.getAllTeachers();
      const results = await Promise.all(
        teachers.map((t) => actor!.getPeriodsByTeacher(t.id)),
      );
      return results.flat();
    },
    enabled: !!actor,
  });

  // Filter logic
  const filteredStudents = selectedStudent
    ? students.filter((s) => s.id === selectedStudent)
    : students;

  const getStudentRecords = (studentId: string) => {
    let records = allRecords.filter((r) => r.studentId === studentId);
    if (filterDate) {
      const periodIds = allPeriods
        .filter(
          (p) => fromNs(p.date) === new Date(filterDate).toLocaleDateString(),
        )
        .map((p) => p.id);
      records = records.filter((r) => periodIds.includes(r.periodId));
    }
    return records;
  };

  const getAttendancePct = (studentId: string) => {
    const records = getStudentRecords(studentId);
    if (records.length === 0) return null;
    const present = records.filter((r) => r.isPresent).length;
    return Math.round((present / records.length) * 100);
  };

  return (
    <div>
      <h2 className="text-xl font-semibold mb-4">Attendance Reports</h2>

      <div className="flex flex-wrap gap-4 mb-6">
        <div className="space-y-1">
          <Label>Filter by Class</Label>
          <Select
            value={selectedClass}
            onValueChange={(v) => {
              setSelectedClass(v);
              setSelectedStudent("");
            }}
          >
            <SelectTrigger className="w-44" data-ocid="reports.select">
              <SelectValue placeholder="All classes" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Classes</SelectItem>
              {classes.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name} - {c.section}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label>Filter by Student</Label>
          <Select
            value={selectedStudent}
            onValueChange={setSelectedStudent}
            disabled={!selectedClass || selectedClass === "all"}
          >
            <SelectTrigger className="w-44" data-ocid="reports.select">
              <SelectValue placeholder="All students" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Students</SelectItem>
              {students.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label>Filter by Date</Label>
          <Input
            type="date"
            value={filterDate}
            onChange={(e) => setFilterDate(e.target.value)}
            className="w-44"
            data-ocid="reports.input"
          />
        </div>
      </div>

      {isLoading ? (
        <div
          className="text-muted-foreground text-sm"
          data-ocid="reports.loading_state"
        >
          Loading...
        </div>
      ) : !selectedClass || selectedClass === "all" ? (
        <div
          className="text-muted-foreground text-sm py-8 text-center"
          data-ocid="reports.empty_state"
        >
          Select a class to view attendance reports.
        </div>
      ) : filteredStudents.length === 0 ? (
        <div
          className="text-muted-foreground text-sm py-8 text-center"
          data-ocid="reports.empty_state"
        >
          No students found.
        </div>
      ) : (
        <Table data-ocid="reports.table">
          <TableHeader>
            <TableRow>
              <TableHead>Student</TableHead>
              <TableHead>Roll No.</TableHead>
              <TableHead>Total Classes</TableHead>
              <TableHead>Present</TableHead>
              <TableHead>Absent</TableHead>
              <TableHead>Attendance %</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredStudents.map((s, i) => {
              const records = getStudentRecords(s.id);
              const present = records.filter((r) => r.isPresent).length;
              const absent = records.length - present;
              const pct = getAttendancePct(s.id);
              return (
                <TableRow key={s.id} data-ocid={`reports.row.${i + 1}`}>
                  <TableCell className="font-medium">{s.name}</TableCell>
                  <TableCell>{s.rollNumber.toString()}</TableCell>
                  <TableCell>{records.length}</TableCell>
                  <TableCell>
                    <Badge className="bg-green-100 text-green-800 hover:bg-green-100">
                      {present}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge className="bg-red-100 text-red-800 hover:bg-red-100">
                      {absent}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {pct === null ? (
                      "—"
                    ) : (
                      <span
                        className={
                          pct >= 75
                            ? "text-green-600 font-semibold"
                            : "text-red-600 font-semibold"
                        }
                      >
                        {pct}%
                      </span>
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
