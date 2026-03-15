import { BookCheck, CalendarDays, ClipboardList, KeyRound } from "lucide-react";
import { useState } from "react";
import type { Teacher } from "../backend";
import { Button } from "../components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../components/ui/dialog";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "../components/ui/tabs";
import { useActor } from "../hooks/useActor";
import CampusPhotoStrip from "./CampusPhotoStrip";
import MarkAttendanceTab from "./tabs/MarkAttendanceTab";
import MyPeriodsTab from "./tabs/MyPeriodsTab";
import MyRecordTab from "./tabs/MyRecordTab";

interface Props {
  teacher: Teacher;
  sessionPassword: string;
  onSignOut: () => void;
  onPasswordChanged: (newPassword: string) => void;
}

const TEACHER_TABS = [
  { value: "my-periods", label: "My Periods", icon: CalendarDays },
  { value: "mark-attendance", label: "Attendance", icon: BookCheck },
  { value: "my-record", label: "My Record", icon: ClipboardList },
];

export default function TeacherDashboard({
  teacher,
  sessionPassword,
  onSignOut,
  onPasswordChanged,
}: Props) {
  const { actor } = useActor();
  const [activeTab, setActiveTab] = useState("my-periods");

  const [changePwdOpen, setChangePwdOpen] = useState(false);
  const [currentPwd, setCurrentPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [pwdError, setPwdError] = useState("");
  const [pwdSuccess, setPwdSuccess] = useState("");
  const [pwdLoading, setPwdLoading] = useState(false);

  function openChangePwd() {
    setCurrentPwd("");
    setNewPwd("");
    setConfirmPwd("");
    setPwdError("");
    setPwdSuccess("");
    setChangePwdOpen(true);
  }

  async function handleChangePassword() {
    if (!currentPwd || !newPwd || !confirmPwd) {
      setPwdError("All fields are required.");
      return;
    }
    if (currentPwd !== sessionPassword) {
      setPwdError("Current password is incorrect.");
      return;
    }
    if (newPwd !== confirmPwd) {
      setPwdError("New passwords do not match.");
      return;
    }
    if (newPwd.length < 4) {
      setPwdError("Password must be at least 4 characters.");
      return;
    }
    if (!actor) {
      setPwdError("Not connected. Please try again.");
      return;
    }
    setPwdLoading(true);
    try {
      await actor.setTeacherPassword(teacher.id, newPwd);
      onPasswordChanged(newPwd);
      setPwdSuccess("Password changed successfully!");
      setTimeout(() => setChangePwdOpen(false), 1200);
    } catch {
      setPwdError("Failed to change password. Please try again.");
    } finally {
      setPwdLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="srl-header sticky top-0 z-40">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src="/assets/school/logo.png"
              alt="SRL"
              className="w-9 h-9 object-contain"
            />
            <div>
              <h1 className="font-display font-bold text-base leading-tight text-sidebar-foreground">
                School of Real Learners
              </h1>
              <p className="text-[10px] text-sidebar-foreground/60 leading-none mt-0.5">
                Balaghat, M.P.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="srl-badge-teacher hidden sm:inline">Teacher</span>
            <span className="text-sm text-sidebar-foreground/80 hidden md:block">
              {teacher.name}
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={openChangePwd}
              className="text-sidebar-foreground/80 hover:text-sidebar-foreground hover:bg-sidebar-accent text-xs h-8 px-2"
              data-ocid="header.open_modal_button"
              title="Change Password"
            >
              <KeyRound className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={onSignOut}
              className="text-sidebar-foreground/80 hover:text-sidebar-foreground hover:bg-sidebar-accent text-xs h-8 px-3"
              data-ocid="header.secondary_button"
            >
              Sign Out
            </Button>
          </div>
        </div>
      </header>

      <CampusPhotoStrip />

      <div className="hidden md:block border-b border-border bg-card sticky top-[61px] z-30">
        <div className="max-w-5xl mx-auto px-4">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList
              className="h-12 bg-transparent gap-0 rounded-none w-full justify-start p-0"
              data-ocid="teacher.tab"
            >
              {TEACHER_TABS.map(({ value, label, icon: Icon }) => (
                <TabsTrigger
                  key={value}
                  value={value}
                  className="h-12 px-5 text-sm font-medium rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:text-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none"
                >
                  <Icon className="w-4 h-4 mr-2" />
                  {label === "Attendance" ? "Mark Attendance" : label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>
      </div>

      <main className="max-w-5xl mx-auto px-4 py-6 pb-24 md:pb-6">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsContent value="my-periods">
            <MyPeriodsTab teacherId={teacher.id} />
          </TabsContent>
          <TabsContent value="mark-attendance">
            <MarkAttendanceTab teacherId={teacher.id} />
          </TabsContent>
          <TabsContent value="my-record">
            <MyRecordTab teacherId={teacher.id} />
          </TabsContent>
        </Tabs>
      </main>

      <nav
        className="fixed bottom-0 left-0 right-0 md:hidden z-50 border-t"
        style={{
          background: "oklch(var(--sidebar))",
          borderColor: "oklch(var(--sidebar-border))",
        }}
      >
        <div className="flex items-stretch h-16">
          {TEACHER_TABS.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              type="button"
              onClick={() => setActiveTab(value)}
              className={`bottom-nav-item ${
                activeTab === value ? "active" : "inactive"
              }`}
              data-ocid={`teacher.${value}.tab`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] leading-none">{label}</span>
            </button>
          ))}
        </div>
      </nav>

      <Dialog open={changePwdOpen} onOpenChange={setChangePwdOpen}>
        <DialogContent data-ocid="teacher-pwd.dialog">
          <DialogHeader>
            <DialogTitle>Change Password</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1">
              <Label>Current Password</Label>
              <Input
                type="password"
                placeholder="Enter current password"
                value={currentPwd}
                onChange={(e) => {
                  setCurrentPwd(e.target.value);
                  setPwdError("");
                }}
                data-ocid="teacher-pwd.input"
                autoFocus
              />
            </div>
            <div className="space-y-1">
              <Label>New Password</Label>
              <Input
                type="password"
                placeholder="Enter new password"
                value={newPwd}
                onChange={(e) => {
                  setNewPwd(e.target.value);
                  setPwdError("");
                }}
                data-ocid="teacher-pwd.search_input"
              />
            </div>
            <div className="space-y-1">
              <Label>Confirm New Password</Label>
              <Input
                type="password"
                placeholder="Confirm new password"
                value={confirmPwd}
                onChange={(e) => {
                  setConfirmPwd(e.target.value);
                  setPwdError("");
                }}
                onKeyDown={(e) => e.key === "Enter" && handleChangePassword()}
                data-ocid="teacher-pwd.textarea"
              />
            </div>
            {pwdError && (
              <p
                className="text-sm text-destructive bg-destructive/10 rounded-lg px-3 py-2"
                data-ocid="teacher-pwd.error_state"
              >
                {pwdError}
              </p>
            )}
            {pwdSuccess && (
              <p
                className="text-sm text-green-700 bg-green-50 rounded-lg px-3 py-2"
                data-ocid="teacher-pwd.success_state"
              >
                {pwdSuccess}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setChangePwdOpen(false)}
              data-ocid="teacher-pwd.cancel_button"
            >
              Cancel
            </Button>
            <Button
              onClick={handleChangePassword}
              disabled={!currentPwd || !newPwd || !confirmPwd || pwdLoading}
              data-ocid="teacher-pwd.save_button"
            >
              {pwdLoading ? "Saving..." : "Change Password"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
