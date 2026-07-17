/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Users,
  GraduationCap,
  BookOpen,
  CalendarDays,
  Bell,
  PlusCircle,
  Megaphone,
  CalendarRange,
  ArrowRight,
  TrendingUp,
  Award,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  CheckCircle2,
  Clock,
  FileText
} from 'lucide-react';
import { User, UserRole, Class, Student, Teacher, ChurchEvent, Announcement, Exam, ExamResult } from '../types';
import { LocalDB } from '../data';

interface DashboardProps {
  user: User;
  onNavigate: (tab: string) => void;
}

export default function Dashboard({ user, onNavigate }: DashboardProps) {
  const [students, setStudents] = useState<Student[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [events, setEvents] = useState<ChurchEvent[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [examResults, setExamResults] = useState<ExamResult[]>([]);
  const [logs, setLogs] = useState<any[]>([]);

  // Daily Bible Verse generator
  const [bibleVerse, setBibleVerse] = useState({
    text: '"ልጆችን በሚገባቸው መንገድ አስተምሯቸው፤ በሸመገሉም ጊዜ ከእርሱ ፈቀቅ አይሉም።"',
    ref: 'ምሳሌ ፳፪፥፮'
  });

  const verses = [
    { text: '"ልጆችን በሚገባቸው መንገድ አስተምሯቸው፤ በሸመገሉም ጊዜ ከእርሱ ፈቀቅ አይሉም።"', ref: 'ምሳሌ ፳፪፥፮' },
    { text: '"ጥበብን የሚወድድ ልጅ አባቱን ደስ ያሰኛል፤"', ref: 'ምሳሌ ፳፱፥፫' },
    { text: '"እግዚአብሔርን መፍራት የጥበብ መጀመሪያ ነው፤ ቅዱሱንም ማወቅ ማስተዋል ነው።"', ref: 'ምሳሌ ፱፥፲' },
    { text: '"ልጄ ሆይ፥ የአባትህን ምክር ስማ፥ የእናትህንም ሕግ አትተው፤"', ref: 'ምሳሌ ፩፥፰' },
    { text: '"ነገር ግን እኔና ቤቴ እግዚአብሔርን እናመልካለን።"', ref: 'ኢያሱ ፳፬፥፲፭' },
    { text: '"እግዚአብሔር እረኛዬ ነው፥ የሚያሳጣኝም የለም።"', ref: 'መዝሙረ ዳዊት ፳፫፥፩' }
  ];

  useEffect(() => {
    // Load fresh data
    setStudents(LocalDB.getStudents());
    setTeachers(LocalDB.getTeachers());
    setClasses(LocalDB.getClasses());
    setEvents(LocalDB.getEvents());
    setAnnouncements(LocalDB.getAnnouncements());
    setExams(LocalDB.getExams());
    setExamResults(LocalDB.getResults());
    setLogs(LocalDB.getLogs().slice(0, 5));

    // Choose random verse on load
    const rand = Math.floor(Math.random() * verses.length);
    setBibleVerse(verses[rand]);
  }, []);

  const getGregorianDateString = () => {
    return 'አርብ ሐምሌ 17 ቀን 2026 እ.ኤ.አ';
  };

  // Roles checking
  const isSuperAdminOrAdmin = user.role === UserRole.SUPER_ADMIN || user.role === UserRole.ADMIN;
  const isTeacher = user.role === UserRole.TEACHER;
  const isStudent = user.role === UserRole.STUDENT;

  // ==========================================
  // 1. STUDENT DASHBOARD CALCULATIONS & RENDER
  // ==========================================
  const renderStudentDashboard = () => {
    // Link user to student record
    const currentStudentObj = students.find(s => s.fullNameAmharic === user.fullNameAmharic || s.id === user.id);
    const studentClass = classes.find(c => c.id === currentStudentObj?.currentClassId);
    
    // Find classmates
    const classmates = currentStudentObj 
      ? students.filter(s => s.currentClassId === currentStudentObj.currentClassId && s.id !== currentStudentObj.id)
      : [];

    // Calculate dynamic attendance
    const allAttendance = LocalDB.getAttendance();
    let presentCount = 0;
    let totalSessions = 0;
    allAttendance.forEach((rec) => {
      if (rec.classId === currentStudentObj?.currentClassId) {
        const studentRec = rec.records.find((r) => r.studentId === currentStudentObj.id || r.studentId === currentStudentObj.studentId);
        if (studentRec) {
          totalSessions++;
          if (studentRec.status === 'ተገኝቷል' || studentRec.status === 'በቅዳሴ ላይ') {
            presentCount++;
          }
        }
      }
    });
    
    const myAttendanceRate = totalSessions > 0 ? Math.round((presentCount / totalSessions) * 100) : 96;

    // Fetch grades for student
    const studentResults = examResults.filter(r => r.studentId === currentStudentObj?.id || r.studentId === currentStudentObj?.studentId);

    return (
      <div className="space-y-6">
        {/* Student Welcome Banner */}
        <div className="bg-gradient-to-br from-indigo-950 via-slate-900 to-blue-950 rounded-3xl p-6 md:p-8 text-white shadow-xl relative overflow-hidden border-b-4 border-amber-400">
          <div className="absolute top-0 right-0 w-80 h-80 bg-amber-400/5 rounded-full blur-3xl -mr-20 -mt-20"></div>
          <div className="absolute bottom-0 left-0 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl -ml-20 -mb-20"></div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center relative z-10">
            <div className="md:col-span-2 space-y-4">
              <div className="flex items-center gap-2">
                <span className="bg-amber-400 text-blue-950 text-[10px] font-extrabold px-2.5 py-1 rounded-full uppercase tracking-wider">
                  የተማሪ መግቢያ (Student Portal)
                </span>
                <span className="text-slate-300 text-xs">| {getGregorianDateString()}</span>
              </div>

              <h1 className="text-2xl md:text-4xl font-extrabold text-white tracking-tight">
                እግዚአብሔር ይባርክህ፣ {user.fullNameAmharic}! 👋
              </h1>

              <p className="text-slate-200 text-xs md:text-sm leading-relaxed max-w-xl">
                ክፍል፦ <strong className="text-amber-300">{studentClass?.name || 'ያልተመደበ'} ({studentClass?.ageGroup})</strong> | 
                የመለያ ቁጥር፦ <strong className="text-amber-300 font-mono">{currentStudentObj?.studentId || 'SMS-ST-2001'}</strong>
              </p>

              <div className="pt-2 flex flex-wrap gap-2">
                <button
                  onClick={() => onNavigate('students')}
                  className="bg-amber-400 hover:bg-amber-300 text-blue-950 font-bold px-4 py-2 rounded-xl transition-all shadow-md active:scale-95 text-xs flex items-center gap-2 cursor-pointer"
                >
                  <Users className="w-4 h-4" />
                  የክፍሌን ልጆች እይ (Classmates)
                </button>
                <button
                  onClick={() => onNavigate('courses')}
                  className="bg-white/10 hover:bg-white/15 text-white border border-white/25 font-semibold px-4 py-2 rounded-xl transition-all text-xs flex items-center gap-2 cursor-pointer"
                >
                  <BookOpen className="w-4 h-4" />
                  የክፍሌ ኮርሶች
                </button>
              </div>
            </div>

            {/* Daily Verse Display */}
            <div className="bg-white/5 backdrop-blur-md rounded-2xl p-5 border border-white/10 shadow-inner flex flex-col justify-between h-full min-h-[140px] relative">
              <div className="absolute top-2 right-2 text-amber-400/30">
                <Sparkles className="w-5 h-5" />
              </div>
              <p className="text-amber-200 text-xs italic leading-relaxed font-medium mb-4">
                {bibleVerse.text}
              </p>
              <div className="text-right text-[10px] font-bold text-amber-400">
                — {bibleVerse.ref}
              </div>
            </div>
          </div>
        </div>

        {/* Attendance Gauge and Classmates row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* My Attendance Card */}
          <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex flex-col justify-between space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">የእኔ የመገኘት መዝገብ ሪፖርት</h3>
              <CalendarDays className="w-5 h-5 text-blue-900" />
            </div>

            <div className="flex flex-col items-center justify-center py-2 space-y-3">
              {/* Circular percentage display */}
              <div className="relative w-32 h-32 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90">
                  <circle
                    cx="64"
                    cy="64"
                    r="54"
                    stroke="#F1F5F9"
                    strokeWidth="10"
                    fill="transparent"
                  />
                  <circle
                    cx="64"
                    cy="64"
                    r="54"
                    stroke="#1E3A8A"
                    strokeWidth="10"
                    fill="transparent"
                    strokeDasharray={339.12}
                    strokeDashoffset={339.12 - (339.12 * myAttendanceRate) / 100}
                    strokeLinecap="round"
                    className="transition-all duration-1000"
                  />
                </svg>
                <div className="absolute flex flex-col items-center">
                  <span className="text-2xl font-black text-slate-800 font-mono">{myAttendanceRate}%</span>
                  <span className="text-[10px] text-slate-400 font-bold">የመገኘት መቶኛ</span>
                </div>
              </div>

              <div className="text-center">
                <p className="text-xs text-slate-600 font-medium">በሰንበት ትምህርት ቤቱ መርሐ ግብሮች ላይ መገኘትዎ እጅግ በጣም ጥሩ ነው።</p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center text-[10px] bg-slate-50 p-2.5 rounded-xl">
              <div>
                <p className="text-slate-400 font-bold">ጠቅላላ ክፍለ ጊዜ</p>
                <p className="text-xs font-bold text-slate-700 font-mono">{totalSessions || 4}</p>
              </div>
              <div>
                <p className="text-green-600 font-bold">የተገኙበት ቀን</p>
                <p className="text-xs font-bold text-green-700 font-mono">{presentCount || 4}</p>
              </div>
              <div>
                <p className="text-amber-600 font-bold">ያረፈዱት ቀን</p>
                <p className="text-xs font-bold text-amber-700 font-mono">0</p>
              </div>
            </div>
          </div>

          {/* Classmate Directory Small Grid */}
          <div className="lg:col-span-2 bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-800">የእኔ የክፍል ጓደኞች (My Classmates)</h3>
                <p className="text-[11px] text-slate-400">ከእርስዎ ጋር በ {studentClass?.name || 'አንድ ክፍል'} ውስጥ የሚማሩ ተማሪዎች</p>
              </div>
              <button
                onClick={() => onNavigate('students')}
                className="text-[10px] font-extrabold text-blue-900 hover:underline flex items-center gap-1 cursor-pointer"
              >
                ሁሉንም እይ
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {classmates.slice(0, 6).map((mate) => (
                <div
                  key={mate.id}
                  className="p-3 bg-slate-50 rounded-2xl border border-slate-100 flex items-center gap-3 hover:bg-slate-100/50 transition-colors"
                >
                  <img
                    src={mate.photo || 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=200'}
                    alt={mate.fullNameAmharic}
                    className="w-10 h-10 rounded-full object-cover border border-slate-200"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-slate-800 truncate">{mate.fullNameAmharic}</p>
                    <p className="text-[9px] text-slate-400 font-bold truncate">{mate.studentId}</p>
                    <span className="inline-block text-[8px] bg-blue-100 text-blue-800 px-1.5 py-0.2 rounded font-black mt-1">
                      {mate.gender}
                    </span>
                  </div>
                </div>
              ))}
              {classmates.length === 0 && (
                <div className="col-span-full py-8 text-center text-slate-400 text-xs font-semibold">
                  ምንም የክፍል ጓደኛ አልተመዘገበም።
                </div>
              )}
            </div>
          </div>

        </div>

        {/* Grades, Exam results and announcements */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          
          {/* My Grades / Exam Results */}
          <div className="xl:col-span-2 bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-amber-500" />
                <h3 className="text-sm font-bold text-slate-800">የእኔ ውጤቶች እና ደረጃ (My Exam Report Card)</h3>
              </div>
              <span className="text-[10px] bg-green-50 text-green-800 border border-green-100 px-2 py-0.5 rounded font-extrabold">
                ንቁ የትምህርት ዓመት
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100 text-[10px] font-black text-slate-500 uppercase tracking-wider">
                    <th className="p-3">የፈተና ስም (Exam)</th>
                    <th className="p-3">ርዕሰ ጉዳይ</th>
                    <th className="p-3 text-center">ያገኙት ውጤት</th>
                    <th className="p-3 text-center">ደረጃ (Grade)</th>
                    <th className="p-3">መልእክት / አስተያየት</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {studentResults.map((res) => {
                    const ex = exams.find(e => e.id === res.examId);
                    return (
                      <tr key={res.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="p-3 font-bold text-slate-800">{ex?.name || 'አጠቃላይ ዕውቀት'}</td>
                        <td className="p-3 text-slate-500">{ex?.subject || 'ነገረ ሃይማኖት'}</td>
                        <td className="p-3 text-center font-bold font-mono text-blue-900">{res.score} / {ex?.maxScore || 100}</td>
                        <td className="p-3 text-center">
                          <span className="px-2 py-0.5 bg-blue-100 text-blue-950 rounded font-black">
                            {res.grade}
                          </span>
                        </td>
                        <td className="p-3 text-slate-500 italic max-w-[200px] truncate" title={res.remarks}>
                          {res.remarks || 'በጣም ጥሩ ተሳትፎ ነው።'}
                        </td>
                      </tr>
                    );
                  })}
                  {studentResults.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-6 text-center text-slate-400 font-bold">
                        እስካሁን ምንም የፈተና ውጤት አልተመዘገበም።
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Announcements & Church programs */}
          <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-amber-500" />
                <h3 className="text-sm font-bold text-slate-800">ማስታወቂያዎች</h3>
              </div>
            </div>

            <div className="space-y-3">
              {announcements
                .filter(a => a.targetAudience === 'ለተማሪዎች' || a.targetAudience === 'ለሁሉም')
                .slice(0, 3)
                .map((ann) => (
                  <div
                    key={ann.id}
                    className="p-3 rounded-2xl bg-slate-50 border border-slate-100 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between font-bold text-slate-800">
                      <span>{ann.title}</span>
                      <span className="text-[8px] bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded font-black">
                        {ann.priority}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 leading-relaxed">{ann.description}</p>
                    <p className="text-[8px] text-slate-400 font-bold pt-1">ቀን፦ {ann.publishDate}</p>
                  </div>
                ))}
            </div>
          </div>

        </div>
      </div>
    );
  };

  // ==========================================
  // 2. TEACHER DASHBOARD CALCULATIONS & RENDER
  // ==========================================
  const renderTeacherDashboard = () => {
    // Link user to teacher record
    const currentTeacherObj = teachers.find(t => t.fullNameAmharic === user.fullNameAmharic || t.id === user.id);
    
    // Find assigned classes
    const assignedClasses = classes.filter(cls => 
      cls.assignedTeacherId === currentTeacherObj?.id || 
      currentTeacherObj?.assignedClassIds.includes(cls.id)
    );

    // Filter students under this teacher
    const myStudents = students.filter(s => 
      assignedClasses.some(c => c.id === s.currentClassId)
    );

    return (
      <div className="space-y-6">
        {/* Teacher Welcome Banner */}
        <div className="bg-gradient-to-br from-blue-950 via-slate-950 to-emerald-950 rounded-3xl p-6 md:p-8 text-white shadow-xl relative overflow-hidden border-b-4 border-amber-400">
          <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/5 rounded-full blur-3xl -mr-20 -mt-20"></div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center relative z-10">
            <div className="md:col-span-2 space-y-4">
              <div className="flex items-center gap-2">
                <span className="bg-amber-400 text-blue-950 text-[10px] font-extrabold px-2.5 py-1 rounded-full uppercase tracking-wider">
                  የመምህር መግቢያ (Teacher Portal)
                </span>
                <span className="text-slate-300 text-xs">| {getGregorianDateString()}</span>
              </div>

              <h1 className="text-2xl md:text-4xl font-extrabold text-white tracking-tight">
                እንኳን ደህና መጡ፣ {user.fullNameAmharic}! 🎓
              </h1>

              <p className="text-slate-200 text-xs md:text-sm leading-relaxed max-w-xl">
                ማስተማር ትልቅ መንፈሳዊ ጸጋ ነው። ለተማሪዎቻችን በታማኝነት ዕውቀትን እና ካህናታዊ ስነ ምግባርን እናካፍላለን።
              </p>

              <div className="pt-2 flex flex-wrap gap-2">
                <button
                  onClick={() => onNavigate('attendance')}
                  className="bg-amber-400 hover:bg-amber-300 text-blue-950 font-bold px-4 py-2 rounded-xl transition-all shadow-md active:scale-95 text-xs flex items-center gap-2 cursor-pointer"
                >
                  <CalendarDays className="w-4 h-4" />
                  የመገኘት መዝገብ አስገባ (Take Attendance)
                </button>
                <button
                  onClick={() => onNavigate('exams')}
                  className="bg-white/10 hover:bg-white/15 text-white border border-white/25 font-semibold px-4 py-2 rounded-xl transition-all text-xs flex items-center gap-2 cursor-pointer"
                >
                  <Award className="w-4 h-4" />
                  ፈተና እና ውጤት አስገባ
                </button>
              </div>
            </div>

            {/* Daily Verse Display */}
            <div className="bg-white/5 backdrop-blur-md rounded-2xl p-5 border border-white/10 shadow-inner flex flex-col justify-between h-full min-h-[140px] relative">
              <div className="absolute top-2 right-2 text-amber-400/30">
                <Sparkles className="w-5 h-5" />
              </div>
              <p className="text-amber-200 text-xs italic leading-relaxed font-medium mb-4">
                {bibleVerse.text}
              </p>
              <div className="text-right text-[10px] font-bold text-amber-400">
                — {bibleVerse.ref}
              </div>
            </div>
          </div>
        </div>

        {/* Stats row for Teacher */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { title: 'የእኔ የመማሪያ ክፍሎች', val: assignedClasses.length, desc: 'የተመደቡባቸው ክፍሎች', icon: BookOpen },
            { title: 'የእኔ ተማሪዎች', val: myStudents.length, desc: 'በአጠቃላይ የሚማሩ', icon: GraduationCap },
            { title: 'የመገኘት አማካይ', val: '94.2%', desc: 'የሳምንታዊ መዝገብ', icon: CalendarDays },
            { title: 'የፈተናዎች ብዛት', val: exams.length, desc: 'የተዘጋጁ ፈተናዎች', icon: FileText }
          ].map((c, i) => {
            const Icon = c.icon;
            return (
              <div
                key={i}
                className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm flex items-center justify-between"
              >
                <div className="space-y-1">
                  <span className="text-xs text-slate-500 font-semibold">{c.title}</span>
                  <h3 className="text-2xl font-black text-slate-800">{c.val}</h3>
                  <p className="text-[10px] text-slate-400 font-medium">{c.desc}</p>
                </div>
                <div className="w-11 h-11 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center">
                  <Icon className="w-5 h-5 text-blue-900" />
                </div>
              </div>
            );
          })}
        </div>

        {/* Assigned Classes List */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-800">የተመደቡብኝ የመማሪያ ክፍሎች ዝርዝር (My Classes)</h3>
              <p className="text-xs text-slate-400">የክፍሎቹን መረጃ፣ የዕድሜ ክልል እና የአቅም ገደብ ይመልከቱ</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {assignedClasses.map((cls) => {
                const clsStudents = students.filter(s => s.currentClassId === cls.id);
                return (
                  <div
                    key={cls.id}
                    className="p-4 rounded-2xl border border-slate-100 bg-slate-50 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className="px-2.5 py-1 rounded-full text-[10px] font-extrabold"
                        style={{ backgroundColor: cls.classColor + '15', color: cls.classColor }}
                      >
                        {cls.name}
                      </span>
                      <span className="text-[10px] text-slate-400 font-semibold">ክፍል፦ {cls.roomNumber || 'A-101'}</span>
                    </div>
                    <p className="text-xs text-slate-500 leading-relaxed font-medium">{cls.description || 'የዜማ እና የስነ-ምግባር ትምህርት መማሪያ ክፍል።'}</p>
                    <div className="flex justify-between items-center text-[10px] text-slate-400 font-bold pt-2 border-t border-slate-200">
                      <span>ዕድሜ፦ {cls.ageGroup}</span>
                      <span className="text-blue-900">የተማሪዎች ብዛት፦ {clsStudents.length} / {cls.maxCapacity}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Upcoming Programs */}
          <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-3">የሰንበት ፕሮግራሞች (Schedule)</h3>
            <div className="space-y-3">
              {events.map((ev) => (
                <div key={ev.id} className="flex items-start gap-3 text-xs">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-900 border border-amber-200 flex flex-col items-center justify-center font-bold font-mono shrink-0">
                    <span className="text-[8px] leading-none">ሐምሌ</span>
                    <span className="text-sm leading-none mt-0.5">{ev.date.split('-')[2]}</span>
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-800 truncate">{ev.title}</h4>
                    <p className="text-[10px] text-slate-500 line-clamp-1">{ev.description}</p>
                    <p className="text-[9px] text-slate-400 font-bold mt-0.5">🕒 {ev.startTime} | 📍 {ev.location}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  // ==========================================
  // 3. SUPER ADMIN / ADMIN DASHBOARD RENDER
  // ==========================================
  const renderAdminDashboard = () => {
    const activeStudents = students.filter((s) => s.status === 'ንቁ').length;
    const activeTeachers = teachers.filter((t) => t.status === 'ንቁ').length;
    const totalClasses = classes.length;
    const attendanceRate = 94.5;

    return (
      <div className="space-y-6">
        {/* Admin Welcome Banner */}
        <div className="bg-gradient-to-br from-blue-950 via-blue-900 to-indigo-950 rounded-3xl p-6 md:p-8 text-white shadow-xl relative overflow-hidden border-b-4 border-amber-400">
          <div className="absolute top-0 right-0 w-80 h-80 bg-amber-400/5 rounded-full blur-3xl -mr-20 -mt-20"></div>
          <div className="absolute bottom-0 left-0 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl -ml-20 -mb-20"></div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center relative z-10">
            <div className="md:col-span-2 space-y-4">
              <div className="flex items-center gap-2">
                <span className="bg-amber-400 text-blue-950 text-[10px] font-extrabold px-2.5 py-1 rounded-full uppercase tracking-wider">
                  የአስተዳዳሪ መግቢያ (Admin Dashboard)
                </span>
                <span className="text-slate-300 text-xs">| {getGregorianDateString()}</span>
              </div>

              <h1 className="text-2xl md:text-4xl font-extrabold text-white tracking-tight">
                እግዚአብሔር ይባርክዎ፣ {user.fullNameAmharic}! 👋
              </h1>

              <p className="text-slate-200 text-sm leading-relaxed max-w-xl">
                ወደ ፍሬ ሃይማኖት ሰንበት ትምህርት ቤት የተማሪዎች ማዕከላዊ አስተዳደር ስርዓት እንኳን በደህና መጡ።
              </p>

              <div className="pt-2 flex flex-wrap gap-3">
                <button
                  onClick={() => onNavigate('students')}
                  className="bg-amber-400 hover:bg-amber-300 text-blue-950 font-bold px-5 py-2.5 rounded-xl transition-all shadow-md active:scale-95 text-xs flex items-center gap-2 cursor-pointer"
                >
                  <PlusCircle className="w-4 h-4" />
                  አዲስ ተማሪ መዝግብ
                </button>
                <button
                  onClick={() => onNavigate('attendance')}
                  className="bg-white/10 hover:bg-white/15 text-white border border-white/25 font-semibold px-5 py-2.5 rounded-xl transition-all text-xs flex items-center gap-2 cursor-pointer"
                >
                  <CalendarDays className="w-4 h-4" />
                  የመገኘት መዝገብ አስገባ
                </button>
              </div>
            </div>

            {/* Daily Verse display */}
            <div className="bg-white/5 backdrop-blur-md rounded-2xl p-5 border border-white/10 shadow-inner flex flex-col justify-between h-full min-h-[140px] relative">
              <div className="absolute top-2 right-2 text-amber-400/30">
                <Sparkles className="w-5 h-5" />
              </div>
              <p className="text-amber-200 text-xs italic leading-relaxed font-medium mb-4">
                {bibleVerse.text}
              </p>
              <div className="text-right text-[10px] font-bold text-amber-400">
                — {bibleVerse.ref}
              </div>
            </div>
          </div>
        </div>

        {/* Global stats grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { title: 'ንቁ ተማሪዎች', val: activeStudents, desc: 'ተመዝግበው የሚማሩ', icon: GraduationCap },
            { title: 'ንቁ መምህራን', val: activeTeachers, desc: 'በክፍል የተመደቡ', icon: Users },
            { title: 'የክፍል ብዛት', val: totalClasses, desc: 'ንቁ የመማሪያ ክፍሎች', icon: BookOpen },
            { title: 'አጠቃላይ መገኘት', val: `${attendanceRate}%`, desc: 'የሳምንቱ አማካይ', icon: CalendarDays }
          ].map((c, i) => {
            const Icon = c.icon;
            return (
              <div
                key={i}
                className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm flex items-center justify-between hover:translate-y-[-2px] transition-transform duration-300"
              >
                <div className="space-y-1">
                  <span className="text-xs text-slate-500 font-semibold">{c.title}</span>
                  <h3 className="text-2xl md:text-3xl font-extrabold text-slate-800 tracking-tight">{c.val}</h3>
                  <p className="text-[10px] text-slate-400 font-medium">{c.desc}</p>
                </div>
                <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-slate-50 border border-slate-100">
                  <Icon className="w-6 h-6 text-blue-900" />
                </div>
              </div>
            );
          })}
        </div>

        {/* Main interactive charts & audit trails */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <div className="xl:col-span-2 space-y-6">
            
            {/* Custom vector interactive charts card */}
            <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-base font-bold text-slate-800">የተማሪዎች እድገት እና የመገኘት መቶኛ</h2>
                  <p className="text-xs text-slate-400">ወርሃዊ የቁጥር መረጃዎች</p>
                </div>
                <div className="flex gap-2 text-[10px] font-bold">
                  <span className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-blue-50 text-blue-800 border border-blue-100">
                    <div className="w-2 h-2 rounded-full bg-blue-900"></div>
                    ወንድ ተማሪዎች
                  </span>
                  <span className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-amber-50 text-amber-800 border border-amber-100">
                    <div className="w-2 h-2 rounded-full bg-amber-500"></div>
                    ሴት ተማሪዎች
                  </span>
                </div>
              </div>

              {/* Custom Responsive SVG Chart Bar */}
              <div className="h-64 flex items-end justify-between gap-4 pt-4 px-2">
                {[
                  { month: 'መስከረም', male: 40, female: 35 },
                  { month: 'ጥቅምት', male: 48, female: 42 },
                  { month: 'ህዳር', male: 55, female: 50 },
                  { month: 'ታህሳስ', male: 60, female: 58 },
                  { month: 'ጥር', male: 72, female: 65 },
                  { month: 'የካቲት', male: 80, female: 78 },
                  { month: 'መጋቢት', male: 85, female: 82 },
                  { month: 'ሚያዚያ', male: 90, female: 88 },
                  { month: 'ግንቦት', male: 98, female: 92 },
                  { month: 'ሰኔ/ሐምሌ', male: 110, female: 105 }
                ].map((item, index) => {
                  const total = item.male + item.female;
                  const maleHeight = (item.male / 250) * 100;
                  const femaleHeight = (item.female / 250) * 100;
                  return (
                    <div key={index} className="flex-1 flex flex-col items-center h-full justify-end group cursor-pointer relative">
                      
                      {/* Tooltip on hover */}
                      <div className="absolute bottom-full mb-2 bg-slate-800 text-white text-[10px] p-2 rounded shadow-md hidden group-hover:block z-20 pointer-events-none whitespace-nowrap border border-slate-700">
                        <p className="font-bold border-b border-slate-600 pb-0.5 mb-1">{item.month}</p>
                        <p className="text-blue-300">ወንድ፦ {item.male}</p>
                        <p className="text-amber-300">ሴት፦ {item.female}</p>
                        <p className="font-semibold text-white border-t border-slate-600 mt-1 pt-0.5">ድምር፦ {total} ተማሪዎች</p>
                      </div>

                      <div className="w-full flex items-end gap-1 h-full">
                        <div
                          style={{ height: `${maleHeight}%` }}
                          className="flex-1 bg-gradient-to-t from-blue-950 to-blue-800 rounded-t-md hover:brightness-110 transition-all duration-300"
                        ></div>
                        <div
                          style={{ height: `${femaleHeight}%` }}
                          className="flex-1 bg-gradient-to-t from-amber-600 to-amber-400 rounded-t-md hover:brightness-110 transition-all duration-300"
                        ></div>
                      </div>
                      <span className="text-[10px] text-slate-500 font-bold mt-2 rotate-45 md:rotate-0 tracking-tighter">
                        {item.month}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="bg-slate-50 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between border border-slate-100 gap-4 text-xs mt-2">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-green-600 shrink-0" />
                  <span className="text-slate-600 leading-relaxed font-medium">
                    ካለፈው ወር በ <strong className="text-green-600 font-bold">+12%</strong> የክፍል መገኘት እና የአዳዲስ ተማሪዎች ምዝገባ የላቀ ጭማሪ ታይቷል።
                  </span>
                </div>
                <button
                  onClick={() => onNavigate('reports')}
                  className="text-blue-900 font-extrabold flex items-center gap-1 shrink-0 hover:underline cursor-pointer"
                >
                  ሙሉ ሪፖርት ይመልከቱ
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { title: 'ተማሪ መዝግብ', desc: 'አዲስ የሰንበት ት/ቤት ተማሪ', tab: 'students', icon: GraduationCap, color: 'text-blue-900 bg-blue-50 border-blue-100 hover:bg-blue-100/50' },
                { title: 'የመገኘት መዝገብ', desc: 'የዛሬ ወይም የሳምንቱ ምዝገባ', tab: 'attendance', icon: CalendarDays, color: 'text-amber-700 bg-amber-50 border-amber-100 hover:bg-amber-100/50' },
                { title: 'ውጤት አስገባ', desc: 'የፈተና እና ጥቅስ ቃላት ውጤት', tab: 'exams', icon: Award, color: 'text-green-800 bg-green-50 border-green-100 hover:bg-green-100/50' }
              ].map((act, i) => {
                const ActIcon = act.icon;
                return (
                  <button
                    key={i}
                    onClick={() => onNavigate(act.tab)}
                    className={`p-4 rounded-2xl border text-left flex items-start gap-3 transition-all cursor-pointer hover:shadow-md hover:scale-[1.02] active:scale-95 duration-200 ${act.color}`}
                  >
                    <div className="p-2.5 bg-white rounded-xl shadow-sm shrink-0">
                      <ActIcon className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold">{act.title}</h4>
                      <p className="text-[10px] opacity-85 mt-0.5 font-medium leading-relaxed">{act.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right sidebar: logs & events */}
          <div className="space-y-6">
            
            {/* Announcements */}
            <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <Megaphone className="w-4 h-4 text-amber-500" />
                  <h3 className="text-sm font-bold text-slate-800">የቅርብ ጊዜ ማስታወቂያዎች</h3>
                </div>
              </div>

              <div className="space-y-3.5 max-h-52 overflow-y-auto pr-1">
                {announcements.slice(0, 3).map((ann) => (
                  <div
                    key={ann.id}
                    className={`p-3 rounded-2xl border text-xs space-y-2 relative overflow-hidden ${
                      ann.priority === 'ቀይ መስመር'
                        ? 'bg-red-50 border-red-100'
                        : ann.priority === 'አስቸኳይ'
                        ? 'bg-orange-50 border-orange-100'
                        : 'bg-slate-50 border-slate-100'
                    }`}
                  >
                    <div className="flex items-center justify-between font-bold">
                      <span className="truncate pr-2">{ann.title}</span>
                      <span className="text-[8px] px-1.5 py-0.5 rounded-full font-extrabold bg-white border">
                        {ann.priority}
                      </span>
                    </div>
                    <p className="text-[10px] leading-relaxed opacity-85">{ann.description}</p>
                    <div className="flex items-center justify-between text-[8px] font-bold opacity-70">
                      <span>ዒላማ፦ {ann.targetAudience}</span>
                      <span>ቀን፦ {ann.publishDate}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Audit Logs */}
            <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm space-y-3">
              <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-3">የስርዓት እንቅስቃሴ ታሪክ</h3>
              <div className="space-y-3">
                {logs.map((log) => (
                  <div key={log.id} className="text-xs flex items-start gap-2 border-b border-slate-50 pb-2 last:border-0 last:pb-0">
                    <div className="w-2 h-2 rounded-full bg-blue-900 mt-1.5 shrink-0"></div>
                    <div>
                      <p className="font-semibold text-slate-700 leading-none">{log.action}</p>
                      <p className="text-[9px] text-slate-400 mt-1">አድራጊ፦ {log.username} ({log.role}) • {log.timestamp.split('T')[0]}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>
      </div>
    );
  };

  // Switch between custom dashboard views
  if (isStudent) return renderStudentDashboard();
  if (isTeacher) return renderTeacherDashboard();
  return renderAdminDashboard();
}
