import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { Student } from "../../backend";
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

export default function StudentsTab() {
  const { actor } = useActor();
  const qc = useQueryClient();
  const [selectedClass, setSelectedClass] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Student | null>(null);
  const [sName, setSName] = useState("");
  const [sRoll, setSRoll] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  const { data: classes = [] } = useQuery({
    queryKey: ["classes"],
    queryFn: () => actor!.getAllClasses(),
    enabled: !!actor,
  });
  const { data: students = [], isLoading } = useQuery({
    queryKey: ["students", selectedClass],
    queryFn: () => actor!.getStudentsByClass(selectedClass),
    enabled: !!actor && !!selectedClass,
  });

  const upsert = useMutation({
    mutationFn: async (s: Student) => {
      if (editing) await actor!.updateStudent(s);
      else await actor!.addStudent(s);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["students"] });
      setOpen(false);
    },
  });

  const del = useMutation({
    mutationFn: (id: string) => actor!.deleteStudent(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["students"] });
      setDeleteTarget(null);
    },
  });

  function openAdd() {
    setEditing(null);
    setSName("");
    setSRoll("");
    setOpen(true);
  }
  function openEdit(s: Student) {
    setEditing(s);
    setSName(s.name);
    setSRoll(s.rollNumber.toString());
    setOpen(true);
  }
  function handleSave() {
    const id = editing?.id ?? crypto.randomUUID();
    upsert.mutate({
      id,
      name: sName.trim(),
      classId: selectedClass,
      rollNumber: BigInt(sRoll || "0"),
    });
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold">Students</h2>
        <Button
          onClick={openAdd}
          disabled={!selectedClass}
          data-ocid="students.primary_button"
        >
          + Add Student
        </Button>
      </div>

      <div className="mb-4 max-w-xs">
        <Label className="mb-1 block">Select Class</Label>
        <Select value={selectedClass} onValueChange={setSelectedClass}>
          <SelectTrigger data-ocid="students.select">
            <SelectValue placeholder="Choose a class" />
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

      {!selectedClass ? (
        <div
          className="text-muted-foreground text-sm py-8 text-center"
          data-ocid="students.empty_state"
        >
          Select a class to view students.
        </div>
      ) : isLoading ? (
        <div
          className="text-muted-foreground text-sm"
          data-ocid="students.loading_state"
        >
          Loading...
        </div>
      ) : students.length === 0 ? (
        <div
          className="text-muted-foreground text-sm py-8 text-center"
          data-ocid="students.empty_state"
        >
          No students in this class.
        </div>
      ) : (
        <Table data-ocid="students.table">
          <TableHeader>
            <TableRow>
              <TableHead>Roll No.</TableHead>
              <TableHead>Name</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {students.map((s, i) => (
              <TableRow key={s.id} data-ocid={`students.row.${i + 1}`}>
                <TableCell>{s.rollNumber.toString()}</TableCell>
                <TableCell className="font-medium">{s.name}</TableCell>
                <TableCell className="text-right">
                  <div className="flex gap-2 justify-end">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openEdit(s)}
                      data-ocid={`students.edit_button.${i + 1}`}
                    >
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => setDeleteTarget(s.id)}
                      data-ocid={`students.delete_button.${i + 1}`}
                    >
                      Remove
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent data-ocid="students.dialog">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit Student" : "Add Student"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1">
              <Label>Full Name</Label>
              <Input
                value={sName}
                onChange={(e) => setSName(e.target.value)}
                placeholder="Student name"
                data-ocid="students.input"
              />
            </div>
            <div className="space-y-1">
              <Label>Roll Number</Label>
              <Input
                type="number"
                value={sRoll}
                onChange={(e) => setSRoll(e.target.value)}
                placeholder="e.g. 1"
                data-ocid="students.input"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setOpen(false)}
              data-ocid="students.cancel_button"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={!sName.trim() || upsert.isPending}
              data-ocid="students.save_button"
            >
              {upsert.isPending ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={() => setDeleteTarget(null)}
      >
        <AlertDialogContent data-ocid="students.modal">
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Student?</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove the student from the system (e.g. TC,
              suspension). This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-ocid="students.cancel_button">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => del.mutate(deleteTarget!)}
              data-ocid="students.confirm_button"
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
