import type { Principal } from "@icp-sdk/core/principal";
export interface SchoolClass {
    id: string;
    name: string;
    section: string;
}
export interface Student {
    id: string;
    name: string;
    classId: string;
    rollNumber: bigint;
}
export interface Teacher {
    id: string;
    name: string;
    userId: Principal;
    password: string;
}
export interface Subject {
    id: string;
    name: string;
    classId: string;
    teacherId: string;
}
export type Time = bigint;
export interface Period {
    id: string;
    subjectId: string;
    teacherId: string;
    date: Time;
    periodNumber: bigint;
    isProxy: boolean;
    originalTeacherId?: string;
}
export interface AttendanceRecord {
    id: string;
    studentId: string;
    periodId: string;
    isPresent: boolean;
    markedAt: Time;
}
export interface ProxyAssignment {
    id: string;
    absentTeacherId: string;
    substituteTeacherId: string;
    date: Time;
    periodId: string;
}
export interface backendInterface {
    // Principal auth
    verifyPrincipalLogin(id: string, password: string): Promise<boolean>;
    changePrincipalPassword(newPassword: string): Promise<void>;
    changePrincipalId(newId: string): Promise<void>;
    getPrincipalId(): Promise<string>;
    // Classes
    createClass(classInfo: SchoolClass): Promise<void>;
    updateClass(classInfo: SchoolClass): Promise<void>;
    deleteClass(id: string): Promise<void>;
    getClass(id: string): Promise<SchoolClass | null>;
    getAllClasses(): Promise<Array<SchoolClass>>;
    // Students
    addStudent(student: Student): Promise<void>;
    updateStudent(student: Student): Promise<void>;
    deleteStudent(id: string): Promise<void>;
    getStudent(id: string): Promise<Student | null>;
    getStudentsByClass(classId: string): Promise<Array<Student>>;
    // Teachers
    addTeacher(teacher: Teacher): Promise<void>;
    updateTeacher(teacher: Teacher): Promise<void>;
    deleteTeacher(id: string): Promise<void>;
    getTeacher(id: string): Promise<Teacher | null>;
    getAllTeachers(): Promise<Array<Teacher>>;
    setTeacherPassword(teacherId: string, password: string): Promise<boolean>;
    getTeacherPassword(teacherId: string): Promise<string>;
    // Subjects
    addSubject(subject: Subject): Promise<void>;
    updateSubject(subject: Subject): Promise<void>;
    deleteSubject(id: string): Promise<void>;
    getSubject(id: string): Promise<Subject | null>;
    getSubjectsByClass(classId: string): Promise<Array<Subject>>;
    // Periods
    createPeriod(period: Period): Promise<void>;
    updatePeriod(period: Period): Promise<void>;
    deletePeriod(id: string): Promise<void>;
    getPeriod(id: string): Promise<Period | null>;
    getPeriodsByTeacher(teacherId: string): Promise<Array<Period>>;
    getAllPeriods(): Promise<Array<Period>>;
    // Attendance
    markAttendance(attRecord: AttendanceRecord): Promise<void>;
    getAttendanceByStudent(studentId: string): Promise<Array<AttendanceRecord>>;
    getAttendanceByPeriod(periodId: string): Promise<Array<AttendanceRecord>>;
    getAllAttendanceRecords(): Promise<Array<AttendanceRecord>>;
    // Proxy
    assignProxy(proxy: ProxyAssignment): Promise<void>;
    updateProxyAssignment(proxy: ProxyAssignment): Promise<void>;
    deleteProxyAssignment(id: string): Promise<void>;
    getProxyAssignmentsByTeacher(teacherId: string): Promise<Array<ProxyAssignment>>;
    getAllProxyAssignments(): Promise<Array<ProxyAssignment>>;
}
