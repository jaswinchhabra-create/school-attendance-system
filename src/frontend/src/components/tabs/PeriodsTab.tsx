import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { Period } from "../../backend";
import { useActor } from "../../hooks/useActor";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../ui/alert-dialog";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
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

function toNs(dateStr: string): bigint {
  return BigInt(new Date(dateStr).getTime()) * BigInt(1_000_000);
}
function fromNs(ns: bigint): string {
  return new Date(Number(ns / BigInt(1_000_000))).toLocaleDateString();
}

export default function PeriodsTab() {
  const { actor } = useActor();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [periodNum, setPeriodNum] = useState("");
  const [filterDate, setFilterDate] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [selectedClass, setSelectedClass] = useState("");

  const { data: classes = [] } = useQuery({
    queryKey: ["classes"],
    queryFn: () => actor!.getAllClasses(),
    enabled: !!actor,
  });
  const { data: teachers = [] } = useQuery({
    queryKey: ["teachers"],
    queryFn: () => actor!.getAllTeachers(),
    enabled: !!actor,
  });
  const { data: subjects = [] } = useQuery({
    queryKey: ["subjects", selectedClass],
    queryFn: () => actor!.getSubjectsByClass(selectedClass),
    enabled: !!actor && !!selectedClass,
  });

  const { data: allPeriods = [], isLoading } = useQuery({
    queryKey: ["all-periods", teachers.map((t) => t.id).join()],
    queryFn: async () => {
      const results = await Promise.all(
        teachers.map((t) => actor!.getPeriodsByTeacher(t.id)),
      );
      return results.flat();
    },
    enabled: !!actor && teachers.length > 0,
  });

  const create = useMutation({
    mutationFn: (p: Period) => actor!.createPeriod(p),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["all-periods"] });
      setOpen(false);
    },
  });

  const del = useMutation({
    mutationFn: (id: string) => actor!.deletePeriod(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["all-periods"] });
      setDeleteTarget(null);
    },
  });

  const selectedSubject = subjects.find((s) => s.id === subjectId);
  const teacherName = (id: string) =>
    teachers.find((t) => t.id === id)?.name ?? "—";

  const { data: allSubjectsMap = {} } = useQuery({
    queryKey: ["all-subjects-map", classes.map((c) => c.id).join()],
    queryFn: async () => {
      const results = await Promise.all(
        classes.map((c) => actor!.getSubjectsByClass(c.id)),
      );
      const map: Record<string, string> = {};
      for (const s of results.flat()) {
        map[s.id] = s.name;
      }
      return map;
    },
    enabled: !!actor && classes.length > 0,
  });

  const filtered = filterDate
    ? allPeriods.filter(
        (p) => fromNs(p.date) === new Date(filterDate).toLocaleDateString(),
      )
    : allPeriods;

  function handleCreate() {
    if (!subjectId || !date || !periodNum || !selectedSubject) return;
    create.mutate({
      id: crypto.randomUUID(),
      subjectId,
      teacherId: selectedSubject.teacherId,
      date: toNs(date),
      periodNumber: BigInt(periodNum),
      isProxy: false,
    });
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold">Periods</h2>
        <Button
          onClick={() => {
            setOpen(true);
            setSubjectId("");
            setDate("");
            setPeriodNum("");
          }}
          data-ocid="periods.primary_button"
        >
          + Create Period
        </Button>
      </div>

      <div className="mb-4 max-w-xs">
        <Label className="mb-1 block">Filter by Date</Label>
        <Input
          type="date"
          value={filterDate}
          onChange={(e) => setFilterDate(e.target.value)}
          data-ocid="periods.input"
        />
      </div>

      {isLoading ? (
        <div
          className="text-muted-foreground text-sm"
          data-ocid="periods.loading_state"
        >
          Loading...
        </div>
      ) : filtered.length === 0 ? (
        <div
          className="text-muted-foreground text-sm py-8 text-center"
          data-ocid="periods.empty_state"
        >
          No periods found.
        </div>
      ) : (
        <Table data-ocid="periods.table">
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Period #</TableHead>
              <TableHead>Subject</TableHead>
              <TableHead>Teacher</TableHead>
              <TableHead>Type</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((p, i) => (
              <TableRow key={p.id} data-ocid={`periods.row.${i + 1}`}>
                <TableCell>{fromNs(p.date)}</TableCell>
                <TableCell>{p.periodNumber.toString()}</TableCell>
                <TableCell>
                  {allSubjectsMap[p.subjectId] ?? p.subjectId}
                </TableCell>
                <TableCell>{teacherName(p.teacherId)}</TableCell>
                <TableCell>
                  {p.isProxy ? (
                    <Badge variant="secondary">Proxy</Badge>
                  ) : (
                    <Badge variant="outline">Regular</Badge>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => setDeleteTarget(p.id)}
                    data-ocid={`periods.delete_button.${i + 1}`}
                  >
                    Delete
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent data-ocid="periods.dialog">
          <DialogHeader>
            <DialogTitle>Create Period</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1">
              <Label>Class</Label>
              <Select
                value={selectedClass}
                onValueChange={(v) => {
                  setSelectedClass(v);
                  setSubjectId("");
                }}
              >
                <SelectTrigger data-ocid="periods.select">
                  <SelectValue placeholder="Select class" />
                </SelectTrigger>
                <SelectContent>
                  {classes.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name} - {c.section}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Subject</Label>
              <Select
                value={subjectId}
                onValueChange={setSubjectId}
                disabled={!selectedClass}
              >
                <SelectTrigger data-ocid="periods.select">
                  <SelectValue placeholder="Select subject" />
                </SelectTrigger>
                <SelectContent>
                  {subjects.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name} ({teacherName(s.teacherId)})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Date</Label>
              <Input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                data-ocid="periods.input"
              />
            </div>
            <div className="space-y-1">
              <Label>Period Number</Label>
              <Input
                type="number"
                value={periodNum}
                onChange={(e) => setPeriodNum(e.target.value)}
                placeholder="e.g. 1"
                data-ocid="periods.input"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setOpen(false)}
              data-ocid="periods.cancel_button"
            >
              Cancel
            </Button>
            <Button
              onClick={handleCreate}
              disabled={!subjectId || !date || !periodNum || create.isPending}
              data-ocid="periods.save_button"
            >
              {create.isPending ? "Creating..." : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={() => setDeleteTarget(null)}
      >
        <AlertDialogContent data-ocid="periods.modal">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Period?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete this period.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-ocid="periods.cancel_button">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => del.mutate(deleteTarget!)}
              data-ocid="periods.confirm_button"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
