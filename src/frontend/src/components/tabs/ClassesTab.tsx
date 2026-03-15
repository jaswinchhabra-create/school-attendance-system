import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { SchoolClass } from "../../backend";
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
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { Input } from "../ui/input";
import { Label } from "../ui/label";

export default function ClassesTab() {
  const { actor } = useActor();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<SchoolClass | null>(null);
  const [name, setName] = useState("");
  const [section, setSection] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  const { data: classes = [], isLoading } = useQuery({
    queryKey: ["classes"],
    queryFn: () => actor!.getAllClasses(),
    enabled: !!actor,
  });

  const upsert = useMutation({
    mutationFn: async (c: SchoolClass) => {
      if (editing) await actor!.updateClass(c);
      else await actor!.createClass(c);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["classes"] });
      setOpen(false);
    },
  });

  const del = useMutation({
    mutationFn: (id: string) => actor!.deleteClass(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["classes"] });
      setDeleteTarget(null);
    },
  });

  function openAdd() {
    setEditing(null);
    setName("");
    setSection("");
    setOpen(true);
  }
  function openEdit(c: SchoolClass) {
    setEditing(c);
    setName(c.name);
    setSection(c.section);
    setOpen(true);
  }
  function handleSave() {
    const id = editing?.id ?? crypto.randomUUID();
    upsert.mutate({ id, name: name.trim(), section: section.trim() });
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold">Classes</h2>
        <Button onClick={openAdd} data-ocid="classes.primary_button">
          + Add Class
        </Button>
      </div>

      {isLoading ? (
        <div
          className="text-muted-foreground text-sm"
          data-ocid="classes.loading_state"
        >
          Loading...
        </div>
      ) : classes.length === 0 ? (
        <div
          className="text-muted-foreground text-sm py-8 text-center"
          data-ocid="classes.empty_state"
        >
          No classes yet. Add your first class.
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {classes.map((c, i) => (
            <Card key={c.id} data-ocid={`classes.card.${i + 1}`}>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">{c.name}</CardTitle>
              </CardHeader>
              <CardContent className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">
                  Section: {c.section}
                </span>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openEdit(c)}
                    data-ocid={`classes.edit_button.${i + 1}`}
                  >
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => setDeleteTarget(c.id)}
                    data-ocid={`classes.delete_button.${i + 1}`}
                  >
                    Delete
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent data-ocid="classes.dialog">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Class" : "Add Class"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1">
              <Label>Class Name</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Class 10"
                data-ocid="classes.input"
              />
            </div>
            <div className="space-y-1">
              <Label>Section</Label>
              <Input
                value={section}
                onChange={(e) => setSection(e.target.value)}
                placeholder="e.g. A"
                data-ocid="classes.input"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setOpen(false)}
              data-ocid="classes.cancel_button"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={!name.trim() || upsert.isPending}
              data-ocid="classes.save_button"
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
        <AlertDialogContent data-ocid="classes.modal">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Class?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete this class and cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-ocid="classes.cancel_button">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => del.mutate(deleteTarget!)}
              data-ocid="classes.confirm_button"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
