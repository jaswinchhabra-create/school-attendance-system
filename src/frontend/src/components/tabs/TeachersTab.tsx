import { Principal } from "@icp-sdk/core/principal";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { Teacher } from "../../backend";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../ui/table";

export default function TeachersTab() {
  const { actor } = useActor();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Teacher | null>(null);
  const [tName, setTName] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  const { data: teachers = [], isLoading } = useQuery({
    queryKey: ["teachers"],
    queryFn: () => actor!.getAllTeachers(),
    enabled: !!actor,
  });

  const { data: passwordEntries = [] } = useQuery({
    queryKey: ["teacherPasswords"],
    queryFn: () => actor!.getAllTeacherPasswords(),
    enabled: !!actor,
  });

  // Build a map of teacherId -> password for quick lookup
  const passwordMap = Object.fromEntries(
    passwordEntries.map((e) => [e.teacherId, e.password]),
  );

  const upsert = useMutation({
    mutationFn: async (t: Teacher) => {
      if (editing) await actor!.updateTeacher(t);
      else await actor!.addTeacher(t);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["teachers"] });
      setOpen(false);
    },
  });

  const del = useMutation({
    mutationFn: (id: string) => actor!.deleteTeacher(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["teachers"] });
      qc.invalidateQueries({ queryKey: ["teacherPasswords"] });
      setDeleteTarget(null);
    },
  });

  function openAdd() {
    setEditing(null);
    setTName("");
    setOpen(true);
  }
  function openEdit(t: Teacher) {
    setEditing(t);
    setTName(t.name);
    setOpen(true);
  }
  function handleSave() {
    const id = editing?.id ?? crypto.randomUUID();
    const userId = editing?.userId ?? Principal.anonymous();
    upsert.mutate({ id, name: tName.trim(), userId });
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold">Teachers</h2>
        <Button onClick={openAdd} data-ocid="teachers.primary_button">
          + Add Teacher
        </Button>
      </div>

      {isLoading ? (
        <div
          className="text-muted-foreground text-sm"
          data-ocid="teachers.loading_state"
        >
          Loading...
        </div>
      ) : teachers.length === 0 ? (
        <div
          className="text-muted-foreground text-sm py-8 text-center"
          data-ocid="teachers.empty_state"
        >
          No teachers yet.
        </div>
      ) : (
        <Table data-ocid="teachers.table">
          <TableHeader>
            <TableRow>
              <TableHead>#</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Password</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {teachers.map((t, i) => {
              const pwd = passwordMap[t.id] ?? "";
              return (
                <TableRow key={t.id} data-ocid={`teachers.row.${i + 1}`}>
                  <TableCell>
                    <Badge variant="secondary">{i + 1}</Badge>
                  </TableCell>
                  <TableCell className="font-medium">{t.name}</TableCell>
                  <TableCell>
                    {pwd ? (
                      <span className="font-mono text-sm tracking-wider select-all">
                        {pwd}
                      </span>
                    ) : (
                      <span className="text-muted-foreground text-sm italic">
                        Not set yet
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex gap-2 justify-end">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openEdit(t)}
                        data-ocid={`teachers.edit_button.${i + 1}`}
                      >
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => setDeleteTarget(t.id)}
                        data-ocid={`teachers.delete_button.${i + 1}`}
                      >
                        Remove
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent data-ocid="teachers.dialog">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit Teacher" : "Add Teacher"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1">
              <Label>Teacher Name</Label>
              <Input
                value={tName}
                onChange={(e) => setTName(e.target.value)}
                placeholder="Full name"
                data-ocid="teachers.input"
              />
            </div>
            {editing && (
              <p className="text-xs text-muted-foreground bg-muted/50 rounded-lg px-3 py-2">
                Password is set by the teacher on their first login. Current
                password:{" "}
                {passwordMap[editing.id] ? (
                  <span className="font-mono font-medium">
                    {passwordMap[editing.id]}
                  </span>
                ) : (
                  <span className="italic">Not set yet</span>
                )}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setOpen(false)}
              data-ocid="teachers.cancel_button"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={!tName.trim() || upsert.isPending}
              data-ocid="teachers.save_button"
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
        <AlertDialogContent data-ocid="teachers.modal">
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Teacher?</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove the teacher from the system (e.g. resignation,
              transfer). This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-ocid="teachers.cancel_button">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => del.mutate(deleteTarget!)}
              data-ocid="teachers.confirm_button"
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
