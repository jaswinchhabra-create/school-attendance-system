import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { Subject } from "../../backend";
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

export default function SubjectsTab() {
  const { actor } = useActor();
  const qc = useQueryClient();
  const [selectedClass, setSelectedClass] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Subject | null>(null);
  const [sName, setSName] = useState("");
  const [sTeacher, setSTeacher] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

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
  const { data: subjects = [], isLoading } = useQuery({
    queryKey: ["subjects", selectedClass],
    queryFn: () => actor!.getSubjectsByClass(selectedClass),
    enabled: !!actor && !!selectedClass,
  });

  const upsert = useMutation({
    mutationFn: async (s: Subject) => {
      if (editing) await actor!.updateSubject(s);
      else await actor!.addSubject(s);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["subjects"] });
      setOpen(false);
    },
  });

  const del = useMutation({
    mutationFn: (id: string) => actor!.deleteSubject(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["subjects"] });
      setDeleteTarget(null);
    },
  });

  function openAdd() {
    setEditing(null);
    setSName("");
    setSTeacher("");
    setOpen(true);
  }
  function openEdit(s: Subject) {
    setEditing(s);
    setSName(s.name);
    setSTeacher(s.teacherId);
    setOpen(true);
  }
  function handleSave() {
    const id = editing?.id ?? crypto.randomUUID();
    upsert.mutate({
      id,
      name: sName.trim(),
      classId: selectedClass,
      teacherId: sTeacher,
    });
  }

  const teacherName = (id: string) =>
    teachers.find((t) => t.id === id)?.name ?? "Unknown";

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold">Subjects</h2>
        <Button
          onClick={openAdd}
          disabled={!selectedClass}
          data-ocid="subjects.primary_button"
        >
          + Add Subject
        </Button>
      </div>

      <div className="mb-4 max-w-xs">
        <Label className="mb-1 block">Select Class</Label>
        <Select value={selectedClass} onValueChange={setSelectedClass}>
          <SelectTrigger data-ocid="subjects.select">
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
          data-ocid="subjects.empty_state"
        >
          Select a class to view subjects.
        </div>
      ) : isLoading ? (
        <div
          className="text-muted-foreground text-sm"
          data-ocid="subjects.loading_state"
        >
          Loading...
        </div>
      ) : subjects.length === 0 ? (
        <div
          className="text-muted-foreground text-sm py-8 text-center"
          data-ocid="subjects.empty_state"
        >
          No subjects for this class.
        </div>
      ) : (
        <Table data-ocid="subjects.table">
          <TableHeader>
            <TableRow>
              <TableHead>Subject</TableHead>
              <TableHead>Teacher</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {subjects.map((s, i) => (
              <TableRow key={s.id} data-ocid={`subjects.row.${i + 1}`}>
                <TableCell className="font-medium">{s.name}</TableCell>
                <TableCell>{teacherName(s.teacherId)}</TableCell>
                <TableCell className="text-right">
                  <div className="flex gap-2 justify-end">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openEdit(s)}
                      data-ocid={`subjects.edit_button.${i + 1}`}
                    >
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => setDeleteTarget(s.id)}
                      data-ocid={`subjects.delete_button.${i + 1}`}
                    >
                      Delete
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent data-ocid="subjects.dialog">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit Subject" : "Add Subject"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1">
              <Label>Subject Name</Label>
              <Input
                value={sName}
                onChange={(e) => setSName(e.target.value)}
                placeholder="e.g. Mathematics"
                data-ocid="subjects.input"
              />
            </div>
            <div className="space-y-1">
              <Label>Assign Teacher</Label>
              <Select value={sTeacher} onValueChange={setSTeacher}>
                <SelectTrigger data-ocid="subjects.select">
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
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setOpen(false)}
              data-ocid="subjects.cancel_button"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={!sName.trim() || !sTeacher || upsert.isPending}
              data-ocid="subjects.save_button"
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
        <AlertDialogContent data-ocid="subjects.modal">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Subject?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete this subject.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-ocid="subjects.cancel_button">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => del.mutate(deleteTarget!)}
              data-ocid="subjects.confirm_button"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
