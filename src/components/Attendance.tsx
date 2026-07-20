/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  CalendarDays,
  Plus,
  Check,
  X,
  Search,
  Filter,
  Users,
  CheckCircle2,
  TrendingUp,
  AlertCircle,
  Save
} from 'lucide-react';
import { AttendanceRecord, AttendanceStatus, Class, Student, Teacher, User } from '../types';
import { LocalDB } from '../data';

interface AttendanceProps {
  user: User;
}

export default function Attendance({ user }: AttendanceProps) {
  const userRole = user.role;
  const [classes, setClasses] = useState<Class[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [attendanceList, setAttendanceList] = useState<AttendanceRecord[]>([]);

  // Taking Attendance Form State
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedTeacher, setSelectedTeacher] = useState('');
  const [lessonName, setLessonName] = useState('');
  const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().split('T')[0]);
  const [rosterRecords, setRosterRecords] = useState<Record<string, { status: AttendanceStatus; lateMinutes?: number; remarks?: string }>>({});
  const [isSavedAlert, setIsSavedAlert] = useState(false);

  // History / View Tab State
  const [activeTab, setActiveTab] = useState<'take' | 'history' | 'analytics'>(
    user.role === 'ተማሪ' ? 'history' : 'take'
  );
  const [historyFilterClass, setHistoryFilterClass] = useState('all');
  const [selectedClassReportId, setSelectedClassReportId] = useState<string | null>(null);
  const [studentSearchQuery, setStudentSearchQuery] = useState('');

  useEffect(() => {
    const loadData = () => {
      const cls = LocalDB.getClasses();
      setClasses(cls);
      setStudents(LocalDB.getStudents());
      setTeachers(LocalDB.getTeachers());
      setAttendanceList(LocalDB.getAttendance());

      setSelectedClass((prev) => {
        if (prev) return prev;
        if (cls.length > 0) {
          setSelectedTeacher(cls[0].assignedTeacherId || '');
          return cls[0].id;
        }
        return '';
      });
    };

    loadData();
    window.addEventListener('sms-db-sync', loadData);
    return () => window.removeEventListener('sms-db-sync', loadData);
  }, []);

  // Update taking roster when Class changes
  useEffect(() => {
    if (!selectedClass) return;
    const classStudents = students.filter((s) => s.currentClassId === selectedClass);
    const initialRecords: typeof rosterRecords = {};
    classStudents.forEach((st) => {
      initialRecords[st.id] = {
        status: AttendanceStatus.PRESENT,
        lateMinutes: 0,
        remarks: ''
      };
    });
    setRosterRecords(initialRecords);
  }, [selectedClass, students]);

  const handleBulkAction = (status: AttendanceStatus) => {
    const updated = { ...rosterRecords };
    Object.keys(updated).forEach((id) => {
      updated[id] = { ...updated[id], status };
    });
    setRosterRecords(updated);
  };

  const handleStatusChange = (studentId: string, status: AttendanceStatus) => {
    setRosterRecords({
      ...rosterRecords,
      [studentId]: { ...rosterRecords[studentId], status }
    });
  };

  const handleRemarksChange = (studentId: string, text: string) => {
    setRosterRecords({
      ...rosterRecords,
      [studentId]: { ...rosterRecords[studentId], remarks: text }
    });
  };

  const handleAttendanceSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!lessonName.trim()) {
      alert('እባክዎ የዕለቱን የትምህርት ርዕስ ያስገቡ።');
      return;
    }

    const newRecord: AttendanceRecord = {
      id: `att-${Date.now()}`,
      date: attendanceDate,
      classId: selectedClass,
      lessonName,
      teacherId: selectedTeacher,
      records: Object.entries(rosterRecords).map(([studentId, data]) => {
        const d = data as { status: AttendanceStatus; lateMinutes?: number; remarks?: string };
        return {
          studentId,
          status: d.status,
          lateMinutes: d.lateMinutes,
          remarks: d.remarks
        };
      }),
      createdAt: new Date().toISOString()
    };

    const updatedList = [newRecord, ...attendanceList];
    LocalDB.saveAttendance(updatedList);
    setAttendanceList(updatedList);
    
    // Add Audit Log
    const clsName = classes.find((c) => c.id === selectedClass)?.name || '';
    LocalDB.addLog('u-1', 'admin', 'አስተዳዳሪ', `የክፍል የመገኘት መዝገብ አስገባ (ክፍል: ${clsName})`, lessonName);

    setIsSavedAlert(true);
    setLessonName('');
    setTimeout(() => setIsSavedAlert(false), 3000);
    alert('የመገኘት መዝገብ በተሳካ ሁኔታ ተቀምጧል!');
  };

  // Helper to compute stats for a class
  const getClassStats = (classId: string) => {
    const classSessions = attendanceList.filter((att) => att.classId === classId);
    const classStudents = students.filter((s) => s.currentClassId === classId);
    
    if (classSessions.length === 0) {
      return {
        totalSessions: 0,
        totalStudents: classStudents.length,
        avgPercentage: 100,
        studentsStats: classStudents.map((st) => ({
          student: st,
          present: 0,
          absent: 0,
          late: 0,
          excused: 0,
          percentage: 100,
          total: 0
        }))
      };
    }

    let grandTotalPresent = 0;
    let grandTotalPossible = 0;

    const studentsStats = classStudents.map((st) => {
      let present = 0;
      let absent = 0;
      let late = 0;
      let excused = 0;
      let total = 0;

      classSessions.forEach((session) => {
        const studentRecord = session.records.find((r) => r.studentId === st.id);
        if (studentRecord) {
          total++;
          if (studentRecord.status === AttendanceStatus.PRESENT) {
            present++;
          } else if (studentRecord.status === AttendanceStatus.ABSENT) {
            absent++;
          } else if (studentRecord.status === AttendanceStatus.LATE) {
            late++;
            present++; // late counts as present for calculation
          } else if (studentRecord.status === AttendanceStatus.EXCUSED) {
            excused++;
            present++; // excused can count towards presence/not penalized
          }
        }
      });

      const percentage = total > 0 ? Math.round((present / total) * 100) : 100;
      grandTotalPresent += present;
      grandTotalPossible += total;

      return {
        student: st,
        present,
        absent,
        late,
        excused,
        percentage,
        total
      };
    });

    const avgPercentage = grandTotalPossible > 0 ? Math.round((grandTotalPresent / grandTotalPossible) * 100) : 100;

    return {
      totalSessions: classSessions.length,
      totalStudents: classStudents.length,
      avgPercentage,
      studentsStats
    };
  };

  // Helper to compute stats for a single student across all sessions
  const getStudentStatsOverall = (studentId: string) => {
    let present = 0;
    let absent = 0;
    let late = 0;
    let excused = 0;
    let total = 0;

    attendanceList.forEach((session) => {
      const studentRecord = session.records.find((r) => r.studentId === studentId);
      if (studentRecord) {
        total++;
        if (studentRecord.status === AttendanceStatus.PRESENT) {
          present++;
        } else if (studentRecord.status === AttendanceStatus.ABSENT) {
          absent++;
        } else if (studentRecord.status === AttendanceStatus.LATE) {
          late++;
          present++;
        } else if (studentRecord.status === AttendanceStatus.EXCUSED) {
          excused++;
          present++;
        }
      }
    });

    const percentage = total > 0 ? Math.round((present / total) * 100) : 100;
    return { present, absent, late, excused, total, percentage };
  };

  // Filter history
  const filteredHistory = attendanceList.filter((att) => {
    if (user.role === 'ተማሪ') {
      const currentStudentObj = students.find(stud => stud.id === user.id);
      if (currentStudentObj) {
        return att.classId === currentStudentObj.currentClassId;
      }
      return false;
    }
    return historyFilterClass === 'all' || att.classId === historyFilterClass;
  });

  return (
    <div className="space-y-6 font-sans text-slate-800">
      
      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h1 className="text-xl md:text-2xl font-black text-slate-800 tracking-tight flex items-center gap-2">
            <CalendarDays className="w-7 h-7 text-blue-950" />
            የመገኘት መዝገብ (Attendance Tracker)
          </h1>
          <p className="text-xs text-slate-500">የሰንበት ትምህርት ቤት ተማሪዎችን ሳምንታዊ መገኘት፣ መቅረት፣ መዘግየት መቆጣጠሪያ እና መዝገብ</p>
        </div>

        {/* Tab switcher */}
        <div className="flex bg-slate-100 p-1 rounded-xl gap-1 text-xs font-bold self-start shrink-0">
          {[
            ...(user.role !== 'ተማሪ' ? [{ id: 'take', label: 'መዝገብ አስገባ' }] : []),
            { id: 'history', label: 'የቀደሙ መዛግብት' },
            { id: 'analytics', label: 'የመገኘት ትንተና' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-2 rounded-lg transition-all cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-white text-blue-950 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'take' && (
        <form onSubmit={handleAttendanceSubmit} className="space-y-6">
          {/* Top Form Controls */}
          <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div className="space-y-1 text-xs">
              <label className="block font-bold text-slate-700">የመማሪያ ክፍል (Class)</label>
              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-800 focus:outline-none"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1 text-xs">
              <label className="block font-bold text-slate-700">ዕለት (Date)</label>
              <input
                type="date"
                value={attendanceDate}
                onChange={(e) => setAttendanceDate(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-800 font-mono"
              />
            </div>

            <div className="space-y-1 text-xs md:col-span-2">
              <label className="block font-bold text-slate-700">የዕለቱ ትምህርት / መዝሙር ርዕስ *</label>
              <input
                type="text"
                required
                value={lessonName}
                onChange={(e) => setLessonName(e.target.value)}
                placeholder="ለምሳሌ: አምስቱ አዕማደ ምስጢር"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 focus:outline-none focus:border-blue-950 focus:bg-white text-xs"
              />
            </div>
          </div>

          {/* Bulk Toggles and Roster List */}
          <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden space-y-4">
            <div className="p-4 bg-slate-50/50 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
              <span className="font-bold text-slate-600">ሁሉም በአንድ ላይ ቀይር (Bulk Set)፦</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleBulkAction(AttendanceStatus.PRESENT)}
                  className="px-3.5 py-1.5 bg-green-50 hover:bg-green-100 text-green-700 border border-green-200 rounded-xl font-bold transition-all cursor-pointer"
                >
                  ተገኝቷል (Present)
                </button>
                <button
                  type="button"
                  onClick={() => handleBulkAction(AttendanceStatus.ABSENT)}
                  className="px-3.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-xl font-bold transition-all cursor-pointer"
                >
                  አልተገኘም (Absent)
                </button>
              </div>
            </div>

            {/* Roster list */}
            <div className="p-6 space-y-4">
              {students.filter((s) => s.currentClassId === selectedClass).length > 0 ? (
                students
                  .filter((s) => s.currentClassId === selectedClass)
                  .map((st) => {
                    const record = rosterRecords[st.id] || { status: AttendanceStatus.PRESENT, remarks: '' };
                    return (
                      <div
                        key={st.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-slate-50/40 rounded-2xl border border-slate-150 gap-4"
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={st.photo || 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=200'}
                            alt=""
                            className="w-10 h-10 rounded-full object-cover border border-slate-200"
                          />
                          <div>
                            <p className="text-xs font-bold text-slate-800">{st.fullNameAmharic}</p>
                            <p className="text-[10px] text-slate-400 font-mono font-bold">{st.studentId} • የክርስትና፦ {st.baptismalName}</p>
                          </div>
                        </div>

                        {/* Status selection Radios */}
                        <div className="flex flex-wrap gap-2 text-[10px] font-extrabold">
                          {[
                            { status: AttendanceStatus.PRESENT, label: 'ተገኝቷል', color: 'bg-green-50 text-green-700 border-green-200 active:bg-green-100' },
                            { status: AttendanceStatus.ABSENT, label: 'አልተገኘም', color: 'bg-red-50 text-red-700 border-red-200 active:bg-red-100' },
                            { status: AttendanceStatus.LATE, label: 'ዘግይቷል', color: 'bg-amber-50 text-amber-700 border-amber-200 active:bg-amber-100' },
                            { status: AttendanceStatus.EXCUSED, label: 'ፈቃድ አለው', color: 'bg-blue-50 text-blue-700 border-blue-200 active:bg-blue-100' }
                          ].map((opt) => {
                            const isSel = record.status === opt.status;
                            return (
                              <button
                                key={opt.status}
                                type="button"
                                onClick={() => handleStatusChange(st.id, opt.status)}
                                className={`px-3 py-1.5 rounded-xl border transition-all cursor-pointer ${
                                  isSel
                                    ? opt.color + ' ring-2 ring-offset-1 ring-blue-950 font-black scale-105'
                                    : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                                }`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>

                        {/* Remarks input for absences/tardiness */}
                        <div className="min-w-[150px]">
                          <input
                            type="text"
                            placeholder="ምክንያት/ማስታወሻ..."
                            value={record.remarks || ''}
                            onChange={(e) => handleRemarksChange(st.id, e.target.value)}
                            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-[10px] text-slate-800 focus:outline-none"
                          />
                        </div>
                      </div>
                    );
                  })
              ) : (
                <div className="py-8 text-center text-slate-400 text-xs">
                  በዚህ ክፍል ውስጥ የተመዘገበ ተማሪ የለም።
                </div>
              )}
            </div>

            {/* Bottom save button */}
            <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
              <button
                type="submit"
                className="px-6 py-2.5 bg-blue-950 hover:bg-blue-900 text-amber-300 font-extrabold rounded-xl shadow-md transition-all active:scale-95 flex items-center gap-2 text-xs cursor-pointer"
              >
                <Save className="w-4 h-4" />
                የመገኘት መዝገብ አስቀምጥ
              </button>
            </div>
          </div>
        </form>
      )}

      {activeTab === 'history' && (
        <div className="space-y-4">
          {/* Filter */}
          <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm flex items-center gap-3">
            <span className="text-xs text-slate-500 font-bold shrink-0">በክፍል አጣራ፦</span>
            <select
              value={historyFilterClass}
              onChange={(e) => setHistoryFilterClass(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs focus:outline-none text-slate-800"
            >
              <option value="all">ሁሉም የመማሪያ ክፍሎች</option>
              {classes.map((cls) => (
                <option key={cls.id} value={cls.id}>{cls.name}</option>
              ))}
            </select>
          </div>

          {/* History table */}
          <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-100 text-slate-500 font-bold">
                  <th className="py-3 px-4">ቀን</th>
                  <th className="py-3 px-4">ክፍል</th>
                  <th className="py-3 px-4">የትምህርት ርዕስ</th>
                  <th className="py-3 px-4">የተገኙ ተማሪዎች</th>
                  <th className="py-3 px-4">ሁኔታ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredHistory.map((att) => {
                  const cls = classes.find((c) => c.id === att.classId);
                  const presentCount = att.records.filter((r) => r.status === 'ተገኝቷል' || r.status === 'ዘግይቷል').length;
                  return (
                    <tr key={att.id} className="hover:bg-slate-50/50">
                      <td className="py-3 px-4 font-mono font-bold text-slate-700">{att.date}</td>
                      <td className="py-3 px-4 font-semibold text-slate-800">{cls?.name || 'ያልተመደበ'}</td>
                      <td className="py-3 px-4 text-slate-600 font-medium">{att.lessonName}</td>
                      <td className="py-3 px-4 font-bold text-green-700">{presentCount} / {att.records.length} ተማሪዎች</td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 bg-green-50 border border-green-100 text-green-700 rounded-full font-bold text-[10px]">
                          ተቀምጧል
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'analytics' && (
        <div className="space-y-6">
          {/* Sub-tab selection for Class vs Student Reports */}
          <div className="flex bg-slate-50 border border-slate-150 p-1.5 rounded-2xl gap-2 text-xs font-bold w-fit">
            <button
              type="button"
              onClick={() => setSelectedClassReportId(null)}
              className={`px-4 py-2 rounded-xl transition-all cursor-pointer ${
                selectedClassReportId === null
                  ? 'bg-blue-950 text-white shadow'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              🏢 የክፍሎች አጠቃላይ ሪፖርት (Class Reports)
            </button>
            <button
              type="button"
              onClick={() => setSelectedClassReportId('individual_student')}
              className={`px-4 py-2 rounded-xl transition-all cursor-pointer ${
                selectedClassReportId === 'individual_student'
                  ? 'bg-blue-950 text-white shadow'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              👨‍🎓 የተማሪዎች ዝርዝር ሪፖርት (Student Search)
            </button>
          </div>

          {selectedClassReportId !== 'individual_student' && selectedClassReportId === null && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {classes
                  .filter((cls) => {
                    if (user.role === 'ተማሪ') {
                      const currentStudentObj = students.find(stud => stud.id === user.id);
                      return currentStudentObj ? cls.id === currentStudentObj.currentClassId : false;
                    }
                    return true;
                  })
                  .map((cls) => {
                  const stats = getClassStats(cls.id);
                  const teacher = teachers.find((t) => t.id === cls.assignedTeacherId);
                  
                  return (
                    <div
                      key={cls.id}
                      className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm hover:shadow transition-all space-y-4 flex flex-col justify-between"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: cls.classColor || '#1E3A8A' }}
                          ></span>
                          <span className="text-[10px] font-black font-mono text-slate-400 bg-slate-50 px-2 py-0.5 rounded">
                            {cls.ageGroup}
                          </span>
                        </div>
                        <div>
                          <h3 className="font-extrabold text-slate-800 text-sm leading-snug">{cls.name}</h3>
                          <p className="text-[10px] text-slate-400 font-semibold mt-0.5">መምህር፦ {teacher?.fullNameAmharic || 'ያልተመደበ'}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 bg-slate-50 p-3 rounded-2xl text-center text-[10px] font-bold text-slate-500">
                        <div>
                          <p className="text-slate-400">ተማሪዎች</p>
                          <p className="text-sm font-extrabold text-slate-800 mt-0.5">{stats.totalStudents}</p>
                        </div>
                        <div>
                          <p className="text-slate-400">መዛግብት</p>
                          <p className="text-sm font-extrabold text-slate-800 mt-0.5">{stats.totalSessions}</p>
                        </div>
                        <div>
                          <p className="text-slate-400">መገኘት %</p>
                          <p className={`text-sm font-extrabold mt-0.5 ${stats.avgPercentage >= 85 ? 'text-green-700' : stats.avgPercentage >= 70 ? 'text-amber-600' : 'text-red-600'}`}>
                            {stats.avgPercentage}%
                          </p>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[10px] font-bold text-slate-400">
                          <span>አጠቃላይ መገኘት</span>
                          <span>{stats.avgPercentage}%</span>
                        </div>
                        <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                          <div
                            style={{ width: `${stats.avgPercentage}%` }}
                            className={`h-full rounded-full ${stats.avgPercentage >= 85 ? 'bg-green-600' : stats.avgPercentage >= 70 ? 'bg-amber-500' : 'bg-red-500'}`}
                          ></div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedClassReportId(cls.id)}
                        className="w-full py-2 bg-slate-50 hover:bg-blue-950 hover:text-white transition-all text-[11px] font-black text-blue-950 rounded-xl border border-slate-200 cursor-pointer text-center"
                      >
                        የተማሪዎችን ዝርዝር ሪፖርት እይ
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {selectedClassReportId !== null && selectedClassReportId !== 'individual_student' && (
            <div className="space-y-4">
              {/* Back to class list header */}
              <div className="bg-slate-50 p-4 border border-slate-150 rounded-2xl flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-extrabold text-blue-950 bg-blue-50 px-2 py-0.5 rounded">ክፍል ሪፖርት</span>
                  <h3 className="text-sm font-extrabold text-slate-800 mt-1">
                    {classes.find((c) => c.id === selectedClassReportId)?.name} የተማሪዎች ዝርዝር የመገኘት ሪፖርት
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedClassReportId(null)}
                  className="px-3.5 py-1.5 bg-white hover:bg-slate-50 border border-slate-250 text-slate-600 font-bold rounded-xl text-xs cursor-pointer"
                >
                  ወደ ቀደመው ተመለስ
                </button>
              </div>

              {/* Students in class report list */}
              <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50/50 border-b border-slate-150 text-slate-500 font-bold">
                      <th className="py-3.5 px-4">ተማሪ</th>
                      <th className="py-3.5 px-4">የተገኘበት (Present)</th>
                      <th className="py-3.5 px-4">የቀረበት (Absent)</th>
                      <th className="py-3.5 px-4">የዘገየበት (Late)</th>
                      <th className="py-3.5 px-4">የመገኘት መቶኛ</th>
                      <th className="py-3.5 px-4">የአፈጻጸም ደረጃ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-150">
                    {getClassStats(selectedClassReportId).studentsStats.map(({ student, present, absent, late, excused, percentage, total }) => (
                      <tr key={student.id} className="hover:bg-slate-50/30 text-xs">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5">
                            <img
                              src={student.photo || 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=200'}
                              alt=""
                              className="w-8 h-8 rounded-full object-cover border border-slate-200"
                            />
                            <div>
                              <p className="font-bold text-slate-800 leading-none">{student.fullNameAmharic}</p>
                              <p className="text-[9px] text-slate-400 font-mono font-bold mt-1">{student.studentId} • የክርስትና፦ {student.baptismalName}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 font-bold text-green-700">{present} ቀናት</td>
                        <td className="py-3 px-4 font-bold text-red-600">{absent} ቀናት</td>
                        <td className="py-3 px-4 font-bold text-amber-600">{late} ቀናት</td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-800 font-mono">{percentage}%</span>
                            <div className="w-16 bg-slate-100 h-1.5 rounded-full overflow-hidden">
                              <div
                                style={{ width: `${percentage}%` }}
                                className={`h-full rounded-full ${percentage >= 85 ? 'bg-green-600' : percentage >= 70 ? 'bg-amber-500' : 'bg-red-500'}`}
                              ></div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span className={`px-2.5 py-1 rounded-full text-[9px] font-black ${
                            percentage >= 85
                              ? 'bg-green-50 border border-green-100 text-green-700'
                              : percentage >= 70
                              ? 'bg-amber-50 border border-amber-100 text-amber-700'
                              : 'bg-red-50 border border-red-100 text-red-700'
                          }`}>
                            {percentage >= 85 ? 'እጅግ በጣም ጥሩ (Excellent)' : percentage >= 70 ? 'ጥሩ (Good)' : 'ትኩረት ያስፈልገዋል'}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {getClassStats(selectedClassReportId).studentsStats.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-slate-400 font-bold">
                          በዚህ ክፍል ውስጥ የተመዘገቡ ተማሪዎች የሉም።
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {selectedClassReportId === 'individual_student' && (
            <div className="space-y-4">
              {/* Search filter for students */}
              <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm space-y-4">
                <div className="max-w-md relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
                  <input
                    type="text"
                    value={studentSearchQuery}
                    onChange={(e) => setStudentSearchQuery(e.target.value)}
                    placeholder="ተማሪዎችን በስም ወይም መለያ ቁጥር ይፈልጉ..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl pl-10 pr-4 py-3 text-xs focus:outline-none focus:border-blue-950 focus:bg-white text-slate-800"
                  />
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-150 text-slate-500 font-bold bg-slate-50/50">
                        <th className="py-3 px-4">ተማሪ</th>
                        <th className="py-3 px-4">ክፍል</th>
                        <th className="py-3 px-4">የተገኘበት (Present)</th>
                        <th className="py-3 px-4">የቀረበት (Absent)</th>
                        <th className="py-3 px-4">የዘገየበት (Late)</th>
                        <th className="py-3 px-4">የመገኘት መቶኛ</th>
                        <th className="py-3 px-4">ሁኔታ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {students
                        .filter((st) => {
                          if (user.role === 'ተማሪ') {
                            const currentStudentObj = students.find(stud => stud.id === user.id);
                            if (currentStudentObj) {
                              if (st.currentClassId !== currentStudentObj.currentClassId) return false;
                            } else {
                              if (st.id !== user.id) return false;
                            }
                          }
                          return st.fullNameAmharic.toLowerCase().includes(studentSearchQuery.toLowerCase()) ||
                            st.studentId.toLowerCase().includes(studentSearchQuery.toLowerCase());
                        })
                        .map((st) => {
                          const cls = classes.find((c) => c.id === st.currentClassId);
                          const overall = getStudentStatsOverall(st.id);
                          
                          return (
                            <tr key={st.id} className="hover:bg-slate-50/30">
                              <td className="py-3 px-4">
                                <div className="flex items-center gap-2.5">
                                  <img
                                    src={st.photo || 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=200'}
                                    alt=""
                                    className="w-8 h-8 rounded-full object-cover border border-slate-200"
                                  />
                                  <div>
                                    <p className="font-bold text-slate-800 leading-none">{st.fullNameAmharic}</p>
                                    <p className="text-[9px] text-slate-400 font-mono font-bold mt-1">{st.studentId}</p>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3 px-4 font-semibold text-slate-700">{cls?.name || 'ያልተመደበ'}</td>
                              <td className="py-3 px-4 font-bold text-green-700">{overall.present} ቀናት</td>
                              <td className="py-3 px-4 font-bold text-red-600">{overall.absent} ቀናት</td>
                              <td className="py-3 px-4 font-bold text-amber-600">{overall.late} ቀናት</td>
                              <td className="py-3 px-4">
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-slate-800 font-mono">{overall.percentage}%</span>
                                  <div className="w-16 bg-slate-100 h-1.5 rounded-full overflow-hidden">
                                    <div
                                      style={{ width: `${overall.percentage}%` }}
                                      className={`h-full rounded-full ${overall.percentage >= 85 ? 'bg-green-600' : overall.percentage >= 70 ? 'bg-amber-500' : 'bg-red-500'}`}
                                    ></div>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3 px-4">
                                <span className={`px-2 py-0.5 rounded-full text-[9px] font-black ${
                                  overall.percentage >= 85
                                    ? 'bg-green-50 text-green-700'
                                    : overall.percentage >= 70
                                    ? 'bg-amber-50 text-amber-700'
                                    : 'bg-red-50 text-red-700'
                                }`}>
                                  {overall.percentage >= 85 ? 'እጅግ በጣም ጥሩ' : overall.percentage >= 70 ? 'ጥሩ' : 'ትኩረት ያስፈልጋል'}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

    </div>
  );
}
