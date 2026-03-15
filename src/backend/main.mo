import Map "mo:core/Map";
import Text "mo:core/Text";
import Time "mo:core/Time";
import Principal "mo:core/Principal";

actor {
  //----------------- Types -----------------
  public type SchoolClass = {
    id : Text;
    name : Text;
    section : Text;
  };

  public type Student = {
    id : Text;
    name : Text;
    classId : Text;
    rollNumber : Nat;
  };

  public type Teacher = {
    id : Text;
    name : Text;
    userId : Principal;
  };

  public type Subject = {
    id : Text;
    name : Text;
    classId : Text;
    teacherId : Text;
  };

  public type Period = {
    id : Text;
    subjectId : Text;
    teacherId : Text;
    date : Time.Time;
    periodNumber : Nat;
    isProxy : Bool;
    originalTeacherId : ?Text;
  };

  public type AttendanceRecord = {
    id : Text;
    studentId : Text;
    periodId : Text;
    isPresent : Bool;
    markedAt : Time.Time;
  };

  public type ProxyAssignment = {
    id : Text;
    absentTeacherId : Text;
    substituteTeacherId : Text;
    date : Time.Time;
    periodId : Text;
  };

  public type TeacherPasswordEntry = {
    teacherId : Text;
    password : Text;
  };

  //----------------- Stable Auth -----------------
  stable var principalId : Text = "PRINCIPAL";
  stable var principalPassword : Text = "1234567890";

  //----------------- Stable Data Collections -----------------
  stable var classes = Map.empty<Text, SchoolClass>();
  stable var students = Map.empty<Text, Student>();
  stable var teachers = Map.empty<Text, Teacher>();
  stable var subjects = Map.empty<Text, Subject>();
  stable var periods = Map.empty<Text, Period>();
  stable var attendanceRecords = Map.empty<Text, AttendanceRecord>();
  stable var proxyAssignments = Map.empty<Text, ProxyAssignment>();
  stable var teacherPasswords = Map.empty<Text, Text>();

  //----------------- Principal Auth -----------------
  public query func verifyPrincipalLogin(id : Text, password : Text) : async Bool {
    id == principalId and password == principalPassword;
  };

  public shared func changePrincipalPassword(newPassword : Text) : async () {
    principalPassword := newPassword;
  };

  public shared func changePrincipalId(newId : Text) : async () {
    principalId := newId;
  };

  public query func getPrincipalId() : async Text {
    principalId;
  };

  //----------------- Class Management -----------------
  public shared func createClass(classInfo : SchoolClass) : async () {
    classes.add(classInfo.id, classInfo);
  };

  public shared func updateClass(classInfo : SchoolClass) : async () {
    classes.add(classInfo.id, classInfo);
  };

  public shared func deleteClass(id : Text) : async () {
    classes.remove(id);
  };

  public query func getClass(id : Text) : async ?SchoolClass {
    classes.get(id);
  };

  public query func getAllClasses() : async [SchoolClass] {
    classes.values().toArray();
  };

  //----------------- Student Management -----------------
  public shared func addStudent(student : Student) : async () {
    students.add(student.id, student);
  };

  public shared func updateStudent(student : Student) : async () {
    students.add(student.id, student);
  };

  public shared func deleteStudent(id : Text) : async () {
    students.remove(id);
  };

  public query func getStudent(id : Text) : async ?Student {
    students.get(id);
  };

  public query func getStudentsByClass(classId : Text) : async [Student] {
    students.values().filter(func(s) { s.classId == classId }).toArray();
  };

  //----------------- Teacher Management -----------------
  public shared func addTeacher(teacher : Teacher) : async () {
    teachers.add(teacher.id, teacher);
  };

  public shared func updateTeacher(teacher : Teacher) : async () {
    teachers.add(teacher.id, teacher);
  };

  public shared func deleteTeacher(id : Text) : async () {
    teachers.remove(id);
    teacherPasswords.remove(id);
  };

  public query func getTeacher(id : Text) : async ?Teacher {
    teachers.get(id);
  };

  public query func getAllTeachers() : async [Teacher] {
    teachers.values().toArray();
  };

  public shared func setTeacherPassword(teacherId : Text, password : Text) : async Bool {
    switch (teachers.get(teacherId)) {
      case (?_) {
        teacherPasswords.add(teacherId, password);
        true;
      };
      case null { false };
    };
  };

  public query func getTeacherPassword(teacherId : Text) : async Text {
    switch (teacherPasswords.get(teacherId)) {
      case (?pwd) { pwd };
      case null { "" };
    };
  };

  public query func getAllTeacherPasswords() : async [TeacherPasswordEntry] {
    teacherPasswords.entries().toArray().map(
      func(e : (Text, Text)) : TeacherPasswordEntry {
        { teacherId = e.0; password = e.1 };
      }
    );
  };

  //----------------- Subject Management -----------------
  public shared func addSubject(subject : Subject) : async () {
    subjects.add(subject.id, subject);
  };

  public shared func updateSubject(subject : Subject) : async () {
    subjects.add(subject.id, subject);
  };

  public shared func deleteSubject(id : Text) : async () {
    subjects.remove(id);
  };

  public query func getSubject(id : Text) : async ?Subject {
    subjects.get(id);
  };

  public query func getSubjectsByClass(classId : Text) : async [Subject] {
    subjects.values().filter(func(s) { s.classId == classId }).toArray();
  };

  public query func getAllSubjects() : async [Subject] {
    subjects.values().toArray();
  };

  //----------------- Period Management -----------------
  public shared func createPeriod(period : Period) : async () {
    periods.add(period.id, period);
  };

  public shared func updatePeriod(period : Period) : async () {
    periods.add(period.id, period);
  };

  public shared func deletePeriod(id : Text) : async () {
    periods.remove(id);
  };

  public query func getPeriod(id : Text) : async ?Period {
    periods.get(id);
  };

  public query func getPeriodsByTeacher(teacherId : Text) : async [Period] {
    periods.values().filter(func(p) { p.teacherId == teacherId }).toArray();
  };

  public query func getAllPeriods() : async [Period] {
    periods.values().toArray();
  };

  //----------------- Attendance Management -----------------
  public shared func markAttendance(attRecord : AttendanceRecord) : async () {
    attendanceRecords.add(attRecord.id, attRecord);
  };

  public query func getAttendanceByStudent(studentId : Text) : async [AttendanceRecord] {
    attendanceRecords.values().filter(func(a) { a.studentId == studentId }).toArray();
  };

  public query func getAttendanceByPeriod(periodId : Text) : async [AttendanceRecord] {
    attendanceRecords.values().filter(func(a) { a.periodId == periodId }).toArray();
  };

  public query func getAllAttendanceRecords() : async [AttendanceRecord] {
    attendanceRecords.values().toArray();
  };

  //----------------- Proxy Assignment -----------------
  public shared func assignProxy(proxy : ProxyAssignment) : async () {
    proxyAssignments.add(proxy.id, proxy);
  };

  public shared func updateProxyAssignment(proxy : ProxyAssignment) : async () {
    proxyAssignments.add(proxy.id, proxy);
  };

  public shared func deleteProxyAssignment(id : Text) : async () {
    proxyAssignments.remove(id);
  };

  public query func getProxyAssignmentsByTeacher(teacherId : Text) : async [ProxyAssignment] {
    proxyAssignments.values().filter(
      func(p) { p.absentTeacherId == teacherId or p.substituteTeacherId == teacherId }
    ).toArray();
  };

  public query func getAllProxyAssignments() : async [ProxyAssignment] {
    proxyAssignments.values().toArray();
  };
};
