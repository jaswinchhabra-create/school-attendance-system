import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { Teacher } from "./backend";
import PrincipalDashboard from "./components/PrincipalDashboard";
import TeacherDashboard from "./components/TeacherDashboard";
import { Button } from "./components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "./components/ui/card";
import { Input } from "./components/ui/input";
import { Label } from "./components/ui/label";
import { useActor } from "./hooks/useActor";

type LoginMode = "choose" | "teacher" | "principal";
type TeacherLoginStep = "name" | "create-password" | "enter-password";

const SCHOOL_LOGO_URL = "/assets/school/logo.png";
const SCHOOL_BUILDING_URL = "/assets/school/building.jpeg";
const TEACHER_SESSION_KEY = "srl_teacher_session";
const TEACHER_PWD_KEY = "srl_teacher_session_pwd";
const PRINCIPAL_SESSION_KEY = "srl_principal_session";
const PRINCIPAL_PASSWORD_KEY = "srl_principal_password";
const PRINCIPAL_ID_KEY = "srl_principal_id";
const DEFAULT_PRINCIPAL_PASSWORD = "1234567890";
const DEFAULT_PRINCIPAL_ID = "PRINCIPAL";

function getPrincipalPassword(): string {
  try {
    return (
      localStorage.getItem(PRINCIPAL_PASSWORD_KEY) || DEFAULT_PRINCIPAL_PASSWORD
    );
  } catch {
    return DEFAULT_PRINCIPAL_PASSWORD;
  }
}

function setPrincipalPassword(password: string): void {
  try {
    localStorage.setItem(PRINCIPAL_PASSWORD_KEY, password);
  } catch {
    // ignore
  }
}

function getPrincipalId(): string {
  try {
    return localStorage.getItem(PRINCIPAL_ID_KEY) || DEFAULT_PRINCIPAL_ID;
  } catch {
    return DEFAULT_PRINCIPAL_ID;
  }
}

function setPrincipalId(id: string): void {
  try {
    localStorage.setItem(PRINCIPAL_ID_KEY, id);
  } catch {
    // ignore
  }
}

function getSessionPassword(): string {
  try {
    return localStorage.getItem(TEACHER_PWD_KEY) || "";
  } catch {
    return "";
  }
}

function SRLLogo({ size = 80 }: { size?: number }) {
  return (
    <img
      src={SCHOOL_LOGO_URL}
      alt="School of Real Learners Logo"
      width={size}
      height={size}
      className="object-contain drop-shadow-md"
    />
  );
}

function SchoolBranding({ logoSize = 80 }: { logoSize?: number }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <SRLLogo size={logoSize} />
      <div className="text-center">
        <h1 className="font-display font-bold text-2xl text-primary leading-tight tracking-tight">
          School of Real Learners
        </h1>
        <p className="text-sm text-muted-foreground font-medium mt-0.5">
          Balaghat, M.P.
        </p>
      </div>
    </div>
  );
}

export default function App() {
  const { actor, isFetching: actorFetching } = useActor();
  const queryClient = useQueryClient();

  const [teacherSession, setTeacherSession] = useState<Teacher | null>(() => {
    try {
      const stored = localStorage.getItem(TEACHER_SESSION_KEY);
      return stored ? (JSON.parse(stored) as Teacher) : null;
    } catch {
      return null;
    }
  });

  const [principalSession, setPrincipalSession] = useState<boolean>(() => {
    try {
      const stored = localStorage.getItem(PRINCIPAL_SESSION_KEY);
      return stored ? JSON.parse(stored).loggedIn === true : false;
    } catch {
      return false;
    }
  });

  const [loginMode, setLoginMode] = useState<LoginMode>("choose");
  const [teacherLoginStep, setTeacherLoginStep] =
    useState<TeacherLoginStep>("name");
  const [teacherName, setTeacherName] = useState("");
  const [foundTeacher, setFoundTeacher] = useState<Teacher | null>(null);
  const [fetchedPassword, setFetchedPassword] = useState("");
  const [teacherPasswordInput, setTeacherPasswordInput] = useState("");
  const [teacherNewPassword, setTeacherNewPassword] = useState("");
  const [teacherConfirmPassword, setTeacherConfirmPassword] = useState("");
  const [teacherLoginError, setTeacherLoginError] = useState("");
  const [teacherLoginLoading, setTeacherLoginLoading] = useState(false);

  const [principalIdInput, setPrincipalIdInput] = useState("");
  const [principalPassword, setPrincipalPasswordInput] = useState("");
  const [principalLoginError, setPrincipalLoginError] = useState("");

  function resetTeacherLogin() {
    setTeacherLoginStep("name");
    setTeacherName("");
    setFoundTeacher(null);
    setFetchedPassword("");
    setTeacherPasswordInput("");
    setTeacherNewPassword("");
    setTeacherConfirmPassword("");
    setTeacherLoginError("");
    setTeacherLoginLoading(false);
  }

  function loginAsTeacher(t: Teacher, password: string) {
    localStorage.setItem(TEACHER_SESSION_KEY, JSON.stringify(t));
    localStorage.setItem(TEACHER_PWD_KEY, password);
    setTeacherSession(t);
  }

  if (teacherSession) {
    return (
      <TeacherDashboard
        teacher={teacherSession}
        sessionPassword={getSessionPassword()}
        onSignOut={() => {
          localStorage.removeItem(TEACHER_SESSION_KEY);
          localStorage.removeItem(TEACHER_PWD_KEY);
          setTeacherSession(null);
          setLoginMode("choose");
          resetTeacherLogin();
        }}
        onPasswordChanged={(newPassword: string) => {
          localStorage.setItem(TEACHER_PWD_KEY, newPassword);
        }}
      />
    );
  }

  if (principalSession) {
    return (
      <PrincipalDashboard
        onSignOut={() => {
          localStorage.removeItem(PRINCIPAL_SESSION_KEY);
          setPrincipalSession(false);
          setLoginMode("choose");
          setPrincipalIdInput("");
          setPrincipalPasswordInput("");
          queryClient.invalidateQueries({ queryKey: ["actor"] });
        }}
        onChangePassword={async (oldPass, newPass) => {
          const current = getPrincipalPassword();
          if (oldPass !== current) return false;
          setPrincipalPassword(newPass);
          return true;
        }}
        onChangeId={async (currentPass, newId) => {
          const current = getPrincipalPassword();
          if (currentPass !== current) return false;
          setPrincipalId(newId.trim().toUpperCase());
          return true;
        }}
      />
    );
  }

  if (loginMode === "teacher") {
    async function handleTeacherNameContinue() {
      if (!teacherName.trim()) return;
      setTeacherLoginLoading(true);
      setTeacherLoginError("");
      if (!actor) {
        setTeacherLoginError("Still connecting, please try again in a moment.");
        setTeacherLoginLoading(false);
        return;
      }
      try {
        const teachers = await actor.getAllTeachers();
        const found = teachers.find(
          (t) =>
            t.name.trim().toLowerCase() === teacherName.trim().toLowerCase(),
        );
        if (!found) {
          setTeacherLoginError(
            "Name not found. Please check your name or contact the principal.",
          );
          setTeacherLoginLoading(false);
          return;
        }
        const pwd = await actor.getTeacherPassword(found.id);
        setFoundTeacher(found);
        setFetchedPassword(pwd);
        if (!pwd) {
          setTeacherLoginStep("create-password");
        } else {
          setTeacherLoginStep("enter-password");
        }
      } catch {
        setTeacherLoginError("Connection error. Please try again.");
      } finally {
        setTeacherLoginLoading(false);
      }
    }

    async function handleCreatePassword() {
      if (!teacherNewPassword.trim() || !foundTeacher) return;
      if (teacherNewPassword !== teacherConfirmPassword) {
        setTeacherLoginError("Passwords do not match.");
        return;
      }
      if (teacherNewPassword.length < 4) {
        setTeacherLoginError("Password must be at least 4 characters.");
        return;
      }
      if (!actor) {
        setTeacherLoginError("Still connecting, please try again.");
        return;
      }
      setTeacherLoginLoading(true);
      try {
        await actor.setTeacherPassword(foundTeacher.id, teacherNewPassword);
        loginAsTeacher(foundTeacher, teacherNewPassword);
      } catch {
        setTeacherLoginError("Failed to save password. Please try again.");
      } finally {
        setTeacherLoginLoading(false);
      }
    }

    function handleEnterPassword() {
      if (!foundTeacher || !teacherPasswordInput.trim()) return;
      if (teacherPasswordInput === fetchedPassword) {
        loginAsTeacher(foundTeacher, teacherPasswordInput);
      } else {
        setTeacherLoginError("Incorrect password. Please try again.");
      }
    }

    if (teacherLoginStep === "create-password") {
      return (
        <div
          className="min-h-screen flex items-center justify-center bg-background px-4"
          style={{
            backgroundImage:
              "radial-gradient(ellipse 80% 60% at 50% -10%, oklch(0.22 0.07 254 / 0.08) 0%, transparent 70%)",
          }}
        >
          <Card className="w-full max-w-sm shadow-card border-border/60">
            <CardHeader className="text-center pb-4 pt-8">
              <SchoolBranding logoSize={64} />
              <div className="mt-5 pt-4 border-t border-border/50">
                <CardTitle className="text-lg font-body font-semibold text-foreground">
                  Create Your Password
                </CardTitle>
                <CardDescription className="mt-1 text-xs">
                  Welcome, {foundTeacher?.name}! Set a password for future
                  logins.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="pb-8 px-6 space-y-4">
              <div className="space-y-2">
                <Label className="text-sm font-medium">New Password</Label>
                <Input
                  type="password"
                  placeholder="Create a password (min 4 chars)"
                  value={teacherNewPassword}
                  onChange={(e) => {
                    setTeacherNewPassword(e.target.value);
                    setTeacherLoginError("");
                  }}
                  className="h-11"
                  data-ocid="teacher-create-pwd.input"
                  autoFocus
                />
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-medium">Confirm Password</Label>
                <Input
                  type="password"
                  placeholder="Confirm your password"
                  value={teacherConfirmPassword}
                  onChange={(e) => {
                    setTeacherConfirmPassword(e.target.value);
                    setTeacherLoginError("");
                  }}
                  onKeyDown={(e) => e.key === "Enter" && handleCreatePassword()}
                  className="h-11"
                  data-ocid="teacher-create-pwd.search_input"
                />
              </div>
              {teacherLoginError && (
                <p
                  className="text-sm text-destructive bg-destructive/10 rounded-lg px-3 py-2"
                  data-ocid="teacher-create-pwd.error_state"
                >
                  {teacherLoginError}
                </p>
              )}
              <Button
                className="w-full h-11 font-semibold rounded-xl"
                onClick={handleCreatePassword}
                disabled={
                  !teacherNewPassword.trim() ||
                  !teacherConfirmPassword.trim() ||
                  teacherLoginLoading
                }
                data-ocid="teacher-create-pwd.primary_button"
              >
                {teacherLoginLoading ? "Saving..." : "Set Password & Sign In"}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="w-full"
                onClick={resetTeacherLogin}
                data-ocid="teacher-create-pwd.cancel_button"
              >
                Back
              </Button>
            </CardContent>
          </Card>
        </div>
      );
    }

    if (teacherLoginStep === "enter-password") {
      return (
        <div
          className="min-h-screen flex items-center justify-center bg-background px-4"
          style={{
            backgroundImage:
              "radial-gradient(ellipse 80% 60% at 50% -10%, oklch(0.22 0.07 254 / 0.08) 0%, transparent 70%)",
          }}
        >
          <Card className="w-full max-w-sm shadow-card border-border/60">
            <CardHeader className="text-center pb-4 pt-8">
              <SchoolBranding logoSize={64} />
              <div className="mt-5 pt-4 border-t border-border/50">
                <CardTitle className="text-lg font-body font-semibold text-foreground">
                  Welcome back, {foundTeacher?.name}!
                </CardTitle>
                <CardDescription className="mt-1 text-xs">
                  Enter your password to sign in
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="pb-8 px-6 space-y-4">
              <div className="space-y-2">
                <Label className="text-sm font-medium">Password</Label>
                <Input
                  type="password"
                  placeholder="Enter your password"
                  value={teacherPasswordInput}
                  onChange={(e) => {
                    setTeacherPasswordInput(e.target.value);
                    setTeacherLoginError("");
                  }}
                  onKeyDown={(e) => e.key === "Enter" && handleEnterPassword()}
                  className="h-11"
                  data-ocid="teacher-login.input"
                  autoFocus
                />
              </div>
              {teacherLoginError && (
                <p
                  className="text-sm text-destructive bg-destructive/10 rounded-lg px-3 py-2"
                  data-ocid="teacher-login.error_state"
                >
                  {teacherLoginError}
                </p>
              )}
              <Button
                className="w-full h-11 font-semibold rounded-xl"
                onClick={handleEnterPassword}
                disabled={!teacherPasswordInput.trim()}
                data-ocid="teacher-login.primary_button"
              >
                Sign In
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="w-full"
                onClick={resetTeacherLogin}
                data-ocid="teacher-login.cancel_button"
              >
                Back
              </Button>
            </CardContent>
          </Card>
        </div>
      );
    }

    return (
      <div
        className="min-h-screen flex items-center justify-center bg-background px-4"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 80% 60% at 50% -10%, oklch(0.22 0.07 254 / 0.08) 0%, transparent 70%)",
        }}
      >
        <Card className="w-full max-w-sm shadow-card border-border/60">
          <CardHeader className="text-center pb-4 pt-8">
            <SchoolBranding logoSize={64} />
            <div className="mt-5 pt-4 border-t border-border/50">
              <CardTitle className="text-lg font-body font-semibold text-foreground">
                Teacher Sign In
              </CardTitle>
              <CardDescription className="mt-1 text-xs">
                Enter your name to continue
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="pb-8 px-6 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="teacher-name" className="text-sm font-medium">
                Your Full Name
              </Label>
              <Input
                id="teacher-name"
                placeholder="e.g. Ramesh Kumar"
                value={teacherName}
                onChange={(e) => {
                  setTeacherName(e.target.value);
                  setTeacherLoginError("");
                }}
                onKeyDown={(e) =>
                  e.key === "Enter" && handleTeacherNameContinue()
                }
                className="h-11"
                data-ocid="teacher-login.input"
                autoFocus
              />
            </div>
            {teacherLoginError && (
              <p
                className="text-sm text-destructive bg-destructive/10 rounded-lg px-3 py-2"
                data-ocid="teacher-login.error_state"
              >
                {teacherLoginError}
              </p>
            )}
            <Button
              className="w-full h-11 font-semibold rounded-xl"
              onClick={handleTeacherNameContinue}
              disabled={
                !teacherName.trim() || teacherLoginLoading || actorFetching
              }
              data-ocid="teacher-login.primary_button"
            >
              {teacherLoginLoading
                ? "Looking up..."
                : actorFetching
                  ? "Connecting..."
                  : "Continue"}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="w-full"
              onClick={() => {
                setLoginMode("choose");
                resetTeacherLogin();
              }}
              data-ocid="teacher-login.cancel_button"
            >
              Back
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (loginMode === "principal") {
    function handlePrincipalLogin() {
      if (!principalIdInput.trim() || !principalPassword.trim()) return;
      const storedId = getPrincipalId();
      if (principalIdInput.trim().toUpperCase() !== storedId.toUpperCase()) {
        setPrincipalLoginError(
          "Invalid ID. Please enter the correct Principal ID.",
        );
        return;
      }
      const storedPassword = getPrincipalPassword();
      if (principalPassword === storedPassword) {
        localStorage.setItem(
          PRINCIPAL_SESSION_KEY,
          JSON.stringify({ loggedIn: true }),
        );
        queryClient.invalidateQueries({ queryKey: ["actor"] });
        setPrincipalSession(true);
      } else {
        setPrincipalLoginError("Incorrect password. Please try again.");
      }
    }

    return (
      <div
        className="min-h-screen flex items-center justify-center bg-background px-4"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 80% 60% at 50% -10%, oklch(0.22 0.07 254 / 0.08) 0%, transparent 70%)",
        }}
      >
        <Card className="w-full max-w-sm shadow-card border-border/60">
          <CardHeader className="text-center pb-4 pt-8">
            <SchoolBranding logoSize={64} />
            <div className="mt-5 pt-4 border-t border-border/50">
              <CardTitle className="text-lg font-body font-semibold text-foreground">
                Principal Sign In
              </CardTitle>
              <CardDescription className="mt-1 text-xs">
                Enter your credentials to access the dashboard
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="pb-8 px-6 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="principal-id" className="text-sm font-medium">
                Principal ID
              </Label>
              <Input
                id="principal-id"
                placeholder="PRINCIPAL"
                value={principalIdInput}
                onChange={(e) => {
                  setPrincipalIdInput(e.target.value);
                  setPrincipalLoginError("");
                }}
                className="h-11"
                data-ocid="principal-login.input"
                autoFocus
              />
            </div>
            <div className="space-y-2">
              <Label
                htmlFor="principal-password"
                className="text-sm font-medium"
              >
                Password
              </Label>
              <Input
                id="principal-password"
                type="password"
                placeholder="Enter password"
                value={principalPassword}
                onChange={(e) => {
                  setPrincipalPasswordInput(e.target.value);
                  setPrincipalLoginError("");
                }}
                onKeyDown={(e) => e.key === "Enter" && handlePrincipalLogin()}
                className="h-11"
                data-ocid="principal-login.password_input"
              />
            </div>
            {principalLoginError && (
              <p
                className="text-sm text-destructive bg-destructive/10 rounded-lg px-3 py-2"
                data-ocid="principal-login.error_state"
              >
                {principalLoginError}
              </p>
            )}
            <Button
              className="w-full h-11 font-semibold rounded-xl"
              onClick={handlePrincipalLogin}
              disabled={!principalIdInput.trim() || !principalPassword.trim()}
              data-ocid="principal-login.primary_button"
            >
              Sign In
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="w-full"
              onClick={() => {
                setLoginMode("choose");
                setPrincipalIdInput("");
                setPrincipalPasswordInput("");
                setPrincipalLoginError("");
              }}
              data-ocid="principal-login.cancel_button"
            >
              Back
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center bg-background px-4"
      style={{
        backgroundImage:
          "radial-gradient(ellipse 80% 60% at 50% -10%, oklch(0.22 0.07 254 / 0.08) 0%, transparent 70%)",
      }}
    >
      <Card className="w-full max-w-sm shadow-card border-border/60 overflow-hidden">
        <div className="w-full h-40 relative">
          <img
            src={SCHOOL_BUILDING_URL}
            alt="School of Real Learners building"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-card/80" />
        </div>
        <CardHeader className="text-center pb-4 pt-6">
          <SchoolBranding logoSize={80} />
          <div className="mt-5 pt-4 border-t border-border/50">
            <CardTitle className="text-lg font-body font-semibold text-foreground">
              Attendance Management
            </CardTitle>
            <CardDescription className="mt-1 text-xs">
              Select your role to sign in
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="pb-8 px-6 space-y-3">
          <Button
            className="w-full h-12 font-semibold text-sm rounded-xl"
            onClick={() => setLoginMode("teacher")}
            data-ocid="login.primary_button"
          >
            I&apos;m a Teacher
          </Button>
          <Button
            variant="outline"
            className="w-full h-12 font-semibold text-sm rounded-xl"
            onClick={() => setLoginMode("principal")}
            data-ocid="login.secondary_button"
          >
            I&apos;m the Principal
          </Button>
          <p className="text-center text-xs text-muted-foreground pt-1">
            Access restricted to approved staff only
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
