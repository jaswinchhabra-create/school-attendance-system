import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { ProxyAssignment } from "../../backend";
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

export default function ProxyTab() {
  const { actor } = useActor();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [absentTeacher, setAbsentTeacher] = useState("");
  const [substitute, setSubstitute] = useState("");
  const [date, setDate] = useState("");
  const [periodId, setPeriodId] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  const { data: teachers = [] } = useQuery({
    queryKey: ["teachers"],
    queryFn: () => actor!.getAllTeachers(),
    enabled: !!actor,
  });
  const { data: proxies = [], isLoading } = useQuery({
    queryKey: ["proxies"],
    queryFn: () => actor!.getAllProxyAssignments(),
    enabled: !!actor,
  });

  // Periods by absent teacher
  const { data: teacherPeriods = [] } = useQuery({
    queryKey: ["teacher-periods", absentTeacher],
    queryFn: () => actor!.getPeriodsByTeacher(absentTeacher),
    enabled: !!actor && !!absentTeacher,
  });

  const filteredPeriods = date
    ? teacherPeriods.filter(
        (p) => fromNs(p.date) === new Date(date).toLocaleDateString(),
      )
    : teacherPeriods;

  const assign = useMutation({
    mutationFn: async (proxy: ProxyAssignment) => {
      await actor!.assignProxy(proxy);
      // Also update the period to mark as proxy
      const period = teacherPeriods.find((p) => p.id === proxy.periodId);
      if (period) {
        await actor!.updatePeriod({
          ...period,
          isProxy: true,
          teacherId: proxy.substituteTeacherId,
          originalTeacherId: proxy.absentTeacherId,
        });
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["proxies"] });
      qc.invalidateQueries({ queryKey: ["all-periods"] });
      setOpen(false);
    },
  });

  const del = useMutation({
    mutationFn: (id: string) => actor!.deleteProxyAssignment(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["proxies"] });
      setDeleteTarget(null);
    },
  });

  const teacherName = (id: string) =>
    teachers.find((t) => t.id === id)?.name ?? "Unknown";

  function handleAssign() {
    if (!absentTeacher || !substitute || !periodId) return;
    assign.mutate({
      id: crypto.randomUUID(),
      absentTeacherId: absentTeacher,
      substituteTeacherId: substitute,
      date: toNs(date),
      periodId,
    });
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold">Proxy Assignments</h2>
        <Button
          onClick={() => {
            setOpen(true);
            setAbsentTeacher("");
            setSubstitute("");
            setDate("");
            setPeriodId("");
          }}
          data-ocid="proxy.primary_button"
        >
          + Assign Proxy
        </Button>
      </div>

      {isLoading ? (
        <div
          className="text-muted-foreground text-sm"
          data-ocid="proxy.loading_state"
        >
          Loading...
        </div>
      ) : proxies.length === 0 ? (
        <div
          className="text-muted-foreground text-sm py-8 text-center"
          data-ocid="proxy.empty_state"
        >
          No proxy assignments yet.
        </div>
      ) : (
        <Table data-ocid="proxy.table">
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Absent Teacher</TableHead>
              <TableHead>Substitute Teacher</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {proxies.map((p, i) => (
              <TableRow key={p.id} data-ocid={`proxy.row.${i + 1}`}>
                <TableCell>{fromNs(p.date)}</TableCell>
                <TableCell>{teacherName(p.absentTeacherId)}</TableCell>
                <TableCell>{teacherName(p.substituteTeacherId)}</TableCell>
                <TableCell className="text-right">
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => setDeleteTarget(p.id)}
                    data-ocid={`proxy.delete_button.${i + 1}`}
                  >
                    Remove
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent data-ocid="proxy.dialog">
          <DialogHeader>
            <DialogTitle>Assign Proxy Period</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1">
              <Label>Absent Teacher</Label>
              <Select
                value={absentTeacher}
                onValueChange={(v) => {
                  setAbsentTeacher(v);
                  setPeriodId("");
                }}
              >
                <SelectTrigger data-ocid="proxy.select">
                  <SelectValue placeholder="Select teacher" />
                </SelectTrigger>
                <SelectContent>
                  {teachers.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Date of Absence</Label>
              <Input
                type="date"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setPeriodId("");
                }}
                data-ocid="proxy.input"
              />
            </div>
            <div className="space-y-1">
              <Label>Period to Cover</Label>
              <Select
                value={periodId}
                onValueChange={setPeriodId}
                disabled={!absentTeacher}
              >
                <SelectTrigger data-ocid="proxy.select">
                  <SelectValue placeholder="Select period" />
                </SelectTrigger>
                <SelectContent>
                  {filteredPeriods.length === 0 ? (
                    <SelectItem value="none" disabled>
                      No periods found
                    </SelectItem>
                  ) : (
                    filteredPeriods.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        Period {p.periodNumber.toString()} — {fromNs(p.date)}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Substitute Teacher</Label>
              <Select value={substitute} onValueChange={setSubstitute}>
                <SelectTrigger data-ocid="proxy.select">
                  <SelectValue placeholder="Select substitute" />
                </SelectTrigger>
                <SelectContent>
                  {teachers
                    .filter((t) => t.id !== absentTeacher)
                    .map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setOpen(false)}
              data-ocid="proxy.cancel_button"
            >
              Cancel
            </Button>
            <Button
              onClick={handleAssign}
              disabled={
                !absentTeacher || !substitute || !periodId || assign.isPending
              }
              data-ocid="proxy.save_button"
            >
              {assign.isPending ? "Assigning..." : "Assign Proxy"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={() => setDeleteTarget(null)}
      >
        <AlertDialogContent data-ocid="proxy.modal">
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Proxy Assignment?</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove the proxy assignment record.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-ocid="proxy.cancel_button">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => del.mutate(deleteTarget!)}
              data-ocid="proxy.confirm_button"
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
