import {
  BarChart2,
  BookOpen,
  Building2,
  Clock,
  GraduationCap,
  List,
  Loader2,
  Menu,
  Repeat,
  Settings,
  Users,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "../components/ui/sheet";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "../components/ui/tabs";
import CampusPhotoStrip from "./CampusPhotoStrip";
import AttendanceReportsTab from "./tabs/AttendanceReportsTab";
import ClassesTab from "./tabs/ClassesTab";
import PeriodRecordsTab from "./tabs/PeriodRecordsTab";
import PeriodsTab from "./tabs/PeriodsTab";
import ProxyTab from "./tabs/ProxyTab";
import StudentsTab from "./tabs/StudentsTab";
import SubjectsTab from "./tabs/SubjectsTab";
import TeachersTab from "./tabs/TeachersTab";
import { Toaster } from "./ui/sonner";

interface Props {
  onSignOut: () => void;
  onChangePassword: (oldPass: string, newPass: string) => Promise<boolean>;
  onChangeId: (currentPass: string, newId: string) => Promise<boolean>;
}

const ALL_TABS = [
  { value: "classes", label: "Classes", icon: Building2 },
  { value: "students", label: "Students", icon: Users },
  { value: "teachers", label: "Teachers", icon: GraduationCap },
  { value: "subjects", label: "Subjects", icon: BookOpen },
  { value: "periods", label: "Periods", icon: Clock },
  { value: "proxy", label: "Proxy", icon: Repeat },
  { value: "reports", label: "Reports", icon: BarChart2 },
  { value: "records", label: "Records", icon: List },
  { value: "settings", label: "Settings", icon: Settings },
];

const PRIMARY_TABS = [
  "classes",
  "students",
  "teachers",
  "periods",
  "reports",
  "settings",
];
const SECONDARY_TABS = ["subjects", "proxy", "records"];

function ChangePasswordForm({
  onChangePassword,
}: {
  onChangePassword: (oldPass: string, newPass: string) => Promise<boolean>;
}) {
  const [currentPass, setCurrentPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit() {
    if (!currentPass || !newPass || !confirmPass) return;
    if (newPass !== confirmPass) {
      toast.error("New passwords do not match.");
      return;
    }
    if (newPass.length < 6) {
      toast.error("New password must be at least 6 characters.");
      return;
    }
    setSaving(true);
    try {
      const ok = await onChangePassword(currentPass, newPass);
      if (ok) {
        toast.success("Password changed successfully.");
        setCurrentPass("");
        setNewPass("");
        setConfirmPass("");
      } else {
        toast.error("Current password is incorrect.");
      }
    } catch {
      toast.error("Failed to change password. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-md space-y-4">
      <div>
        <h3 className="text-base font-semibold mb-1">Change Password</h3>
        <p className="text-sm text-muted-foreground">
          Update your principal login password.
        </p>
      </div>
      <div className="space-y-3">
        <div className="space-y-2">
          <Label htmlFor="current-pass">Current Password</Label>
          <Input
            id="current-pass"
            type="password"
            placeholder="Enter current password"
            value={currentPass}
            onChange={(e) => setCurrentPass(e.target.value)}
            className="h-11"
            data-ocid="settings.input"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="new-pass">New Password</Label>
          <Input
            id="new-pass"
            type="password"
            placeholder="Enter new password"
            value={newPass}
            onChange={(e) => setNewPass(e.target.value)}
            className="h-11"
            data-ocid="settings.input"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirm-pass">Confirm New Password</Label>
          <Input
            id="confirm-pass"
            type="password"
            placeholder="Confirm new password"
            value={confirmPass}
            onChange={(e) => setConfirmPass(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
            className="h-11"
            data-ocid="settings.input"
          />
        </div>
        <Button
          className="w-full h-11 font-semibold rounded-xl"
          onClick={handleSubmit}
          disabled={!currentPass || !newPass || !confirmPass || saving}
          data-ocid="settings.submit_button"
        >
          {saving ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            "Change Password"
          )}
        </Button>
      </div>
    </div>
  );
}

function ChangeIdForm({
  onChangeId,
}: {
  onChangeId: (currentPass: string, newId: string) => Promise<boolean>;
}) {
  const [currentPass, setCurrentPass] = useState("");
  const [newId, setNewId] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit() {
    if (!currentPass || !newId.trim()) return;
    if (newId.trim().length < 3) {
      toast.error("New ID must be at least 3 characters.");
      return;
    }
    setSaving(true);
    try {
      const ok = await onChangeId(currentPass, newId.trim());
      if (ok) {
        toast.success(
          `Principal ID changed to "${newId.trim().toUpperCase()}". Use this to log in next time.`,
        );
        setCurrentPass("");
        setNewId("");
      } else {
        toast.error("Current password is incorrect.");
      }
    } catch {
      toast.error("Failed to change ID. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-md space-y-4">
      <div>
        <h3 className="text-base font-semibold mb-1">Change Login ID</h3>
        <p className="text-sm text-muted-foreground">
          Update your principal login ID. Enter your current password to
          confirm.
        </p>
      </div>
      <div className="space-y-3">
        <div className="space-y-2">
          <Label htmlFor="change-id-pass">Current Password</Label>
          <Input
            id="change-id-pass"
            type="password"
            placeholder="Enter current password"
            value={currentPass}
            onChange={(e) => setCurrentPass(e.target.value)}
            className="h-11"
            data-ocid="settings.input"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="new-id">New Principal ID</Label>
          <Input
            id="new-id"
            placeholder="e.g. PRINCIPAL2025"
            value={newId}
            onChange={(e) => setNewId(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
            className="h-11"
            data-ocid="settings.input"
          />
        </div>
        <Button
          className="w-full h-11 font-semibold rounded-xl"
          onClick={handleSubmit}
          disabled={!currentPass || !newId.trim() || saving}
          data-ocid="settings.save_button"
        >
          {saving ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            "Change ID"
          )}
        </Button>
      </div>
    </div>
  );
}

export default function PrincipalDashboard({
  onSignOut,
  onChangePassword,
  onChangeId,
}: Props) {
  const [activeTab, setActiveTab] = useState("classes");
  const [moreSheetOpen, setMoreSheetOpen] = useState(false);

  const primaryTabs = ALL_TABS.filter((t) => PRIMARY_TABS.includes(t.value));
  const secondaryTabs = ALL_TABS.filter((t) =>
    SECONDARY_TABS.includes(t.value),
  );

  function handleSecondaryTab(value: string) {
    setActiveTab(value);
    setMoreSheetOpen(false);
  }

  return (
    <div className="min-h-screen bg-background">
      <Toaster />
      {/* Header */}
      <header className="srl-header sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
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
            <span className="srl-badge-principal hidden sm:inline">
              Principal
            </span>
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

      {/* Campus photo strip */}
      <CampusPhotoStrip />

      {/* Desktop tab bar */}
      <div className="hidden md:block border-b border-border bg-card sticky top-[61px] z-30">
        <div className="max-w-7xl mx-auto px-4">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList
              className="h-12 bg-transparent gap-0 rounded-none w-full justify-start p-0"
              data-ocid="principal.tab"
            >
              {ALL_TABS.map(({ value, label, icon: Icon }) => (
                <TabsTrigger
                  key={value}
                  value={value}
                  className="h-12 px-4 text-xs font-medium rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:text-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none"
                >
                  <Icon className="w-3.5 h-3.5 mr-1.5" />
                  {label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>
      </div>

      {/* Main content */}
      <main className="max-w-7xl mx-auto px-4 py-6 pb-24 md:pb-6">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsContent value="classes">
            <ClassesTab />
          </TabsContent>
          <TabsContent value="students">
            <StudentsTab />
          </TabsContent>
          <TabsContent value="teachers">
            <TeachersTab />
          </TabsContent>
          <TabsContent value="subjects">
            <SubjectsTab />
          </TabsContent>
          <TabsContent value="periods">
            <PeriodsTab />
          </TabsContent>
          <TabsContent value="proxy">
            <ProxyTab />
          </TabsContent>
          <TabsContent value="reports">
            <AttendanceReportsTab />
          </TabsContent>
          <TabsContent value="records">
            <PeriodRecordsTab />
          </TabsContent>
          <TabsContent value="settings">
            <div className="space-y-8 max-w-md">
              <div>
                <h2 className="text-xl font-semibold mb-6">Settings</h2>
              </div>
              <div className="border rounded-xl p-5 space-y-1">
                <ChangePasswordForm onChangePassword={onChangePassword} />
              </div>
              <div className="border rounded-xl p-5 space-y-1">
                <ChangeIdForm onChangeId={onChangeId} />
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </main>

      {/* Mobile bottom nav */}
      <nav
        className="fixed bottom-0 left-0 right-0 md:hidden z-50 border-t"
        style={{
          background: "oklch(var(--sidebar))",
          borderColor: "oklch(var(--sidebar-border))",
        }}
      >
        <div className="flex items-stretch h-16">
          {primaryTabs.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              type="button"
              onClick={() => setActiveTab(value)}
              className={`bottom-nav-item ${
                activeTab === value ? "active" : "inactive"
              }`}
              data-ocid={`principal.${value}.tab`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] leading-none">{label}</span>
            </button>
          ))}

          {/* More button */}
          <Sheet open={moreSheetOpen} onOpenChange={setMoreSheetOpen}>
            <SheetTrigger asChild>
              <button
                type="button"
                className={`bottom-nav-item ${
                  SECONDARY_TABS.includes(activeTab) ? "active" : "inactive"
                }`}
                data-ocid="principal.more.button"
              >
                <Menu className="w-5 h-5" />
                <span className="text-[10px] leading-none">More</span>
              </button>
            </SheetTrigger>
            <SheetContent side="bottom" className="rounded-t-2xl pb-8">
              <SheetHeader className="mb-4">
                <SheetTitle className="font-display text-base">
                  More Options
                </SheetTitle>
              </SheetHeader>
              <div className="grid grid-cols-3 gap-3">
                {secondaryTabs.map(({ value, label, icon: Icon }) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => handleSecondaryTab(value)}
                    className={`flex flex-col items-center gap-2 p-4 rounded-xl border transition-colors ${
                      activeTab === value
                        ? "border-primary bg-primary/5 text-primary"
                        : "border-border text-muted-foreground hover:border-primary/40 hover:text-primary"
                    }`}
                    data-ocid={`principal.${value}.tab`}
                  >
                    <Icon className="w-6 h-6" />
                    <span className="text-xs font-medium">{label}</span>
                  </button>
                ))}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </nav>
    </div>
  );
}
