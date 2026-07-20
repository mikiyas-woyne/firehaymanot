/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Plus,
  Users,
  Eye,
  Edit,
  Trash2,
  AlertTriangle,
  X,
  CheckCircle2,
  GraduationCap,
  CalendarDays,
  Check,
  Save
} from 'lucide-react';
import { Class, Student, Teacher, AttendanceRecord, AttendanceStatus } from '../types';
import { LocalDB } from '../data';
import { triggerToast } from './Toast';
import { TelegramService } from '../utils/telegram';

interface ClassesProps {
  userRole: string;
}

export default function Classes({ userRole }: ClassesProps) {
  const [classes, setClasses] = useState<Class[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  
  // State variables
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedClass, setSelectedClass] = useState<Class | null>(null);
  const [showRosterModal, setShowRosterModal] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);

  // Take Attendance State
  const [showAttendanceModal, setShowAttendanceModal] = useState(false);
  const [lessonName, setLessonName] = useState('');
  const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().split('T')[0]);
  const [rosterRecords, setRosterRecords] = useState<Record<string, { status: AttendanceStatus; remarks?: string }>>({});

  const handleOpenAttendance = (cls: Class) => {
    setSelectedClass(cls);
    setLessonName('');
    setAttendanceDate(new Date().toISOString().split('T')[0]);
    
    // Initialize roster for students in this class
    const classStudents = students.filter((s) => s.currentClassId === cls.id);
    const initialRecords: typeof rosterRecords = {};
    classStudents.forEach((st) => {
      initialRecords[st.id] = {
        status: AttendanceStatus.PRESENT,
        remarks: ''
      };
    });
    setRosterRecords(initialRecords);
    setShowAttendanceModal(true);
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

  const handleBulkAction = (status: AttendanceStatus) => {
    const updated = { ...rosterRecords };
    Object.keys(updated).forEach((id) => {
      updated[id] = { ...updated[id], status };
    });
    setRosterRecords(updated);
  };

  const handleAttendanceSubmitInClass = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClass) return;
    if (!lessonName.trim()) {
      alert('እባክዎ የዕለቱን የትምህርት ርዕስ ያስገቡ።');
      return;
    }

    const newRecord: AttendanceRecord = {
      id: `att-${Date.now()}`,
      date: attendanceDate,
      classId: selectedClass.id,
      lessonName,
      teacherId: selectedClass.assignedTeacherId || '',
      records: Object.entries(rosterRecords).map(([studentId, data]) => {
        const itemVal = data as { status: AttendanceStatus; remarks?: string };
        return {
          studentId,
          status: itemVal.status,
          remarks: itemVal.remarks || ''
        };
      }),
      createdAt: new Date().toISOString()
    };

    const currentAttendance = LocalDB.getAttendance();
    const updatedList = [newRecord, ...currentAttendance];
    LocalDB.saveAttendance(updatedList);
    
    LocalDB.addLog('u-1', 'admin', 'አስተዳዳሪ', `የክፍል የመገኘት መዝገብ አስገባ (ክፍል: ${selectedClass.name})`, lessonName);
    
    setShowAttendanceModal(false);
    alert('የመገኘት መዝገብ በተሳካ ሁኔታ ተቀምጧል!');
  };

  // Form State
  const [formData, setFormData] = useState<Partial<Class>>({
    name: '',
    ageGroup: '',
    minAge: 7,
    maxAge: 18,
    description: '',
    maxCapacity: 25,
    assignedTeacherId: '',
    assistantTeacherId: '',
    roomNumber: '',
    floor: '1ኛ ፎቅ',
    classColor: '#1E3A8A'
  });

  useEffect(() => {
    const loadData = () => {
      setClasses(LocalDB.getClasses());
      setStudents(LocalDB.getStudents());
      setTeachers(LocalDB.getTeachers());
    };
    loadData();
    window.addEventListener('sms-db-sync', loadData);
    return () => window.removeEventListener('sms-db-sync', loadData);
  }, []);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name || !formData.maxCapacity) {
      triggerToast('እባክዎ የክፍሉን ስም እና የተማሪዎችን ብዛት ገደብ ያስገቡ።', 'error');
      return;
    }

    const classesList = LocalDB.getClasses();

    if (isEditMode && selectedClass) {
      const updated = classesList.map((c) => {
        if (c.id === selectedClass.id) {
          return { ...c, ...formData } as Class;
        }
        return c;
      });
      LocalDB.saveClasses(updated);
      setClasses(updated);
      LocalDB.addLog('u-1', 'admin', 'አስተዳዳሪ', 'የመማሪያ ክፍል መረጃን አስተካከለ', formData.name);
      
      // Notify assigned teacher
      if (formData.assignedTeacherId) {
        const assignedTeacher = teachers.find(t => t.id === formData.assignedTeacherId);
        if (assignedTeacher && assignedTeacher.telegramUsername) {
          TelegramService.broadcast(
            'ክፍል (Class)',
            'የክፍል ምደባ ማስተካከያ',
            `ሰላም መምህር ${assignedTeacher.fullNameAmharic}፣ "${formData.name}" ክፍል መርሐ ግብር ላይ ለውጥ ተደርጓል። እባክዎ በስርዓቱ ገብተው ይመልከቱ።`,
            'ለመምህራን'
          );
        }
      }
    } else {
      const newClass: Class = {
        ...(formData as Class),
        id: `c-${Date.now()}`
      };

      const updated = [...classesList, newClass];
      LocalDB.saveClasses(updated);
      setClasses(updated);
      LocalDB.addLog('u-1', 'admin', 'አስተዳዳሪ', 'አዲስ የመማሪያ ክፍል ፈጠረ', newClass.name);

      // Notify the assigned teacher on Telegram!
      if (newClass.assignedTeacherId) {
        const assignedTeacher = teachers.find(t => t.id === newClass.assignedTeacherId);
        if (assignedTeacher && assignedTeacher.telegramUsername) {
          TelegramService.broadcast(
            'ክፍል (Class)',
            'አዲስ የክፍል መርሐ ግብር ምደባ',
            `እንኳን ደስ አለዎት! አዲስ የሰንበት ትምህርት ቤት መማሪያ ክፍል ተመድቦልዎታል፦\nክፍል፦ ${newClass.name}\nየዕድሜ ክልል፦ ${newClass.ageGroup || 'ያልተገለጸ'}\nክፍል ቁጥር፦ ${newClass.roomNumber || 'ያልተገለጸ'}።`,
            'ለመምህራን'
          );
        }
      }

      // Also alert all students/parents!
      TelegramService.broadcast(
        'ክፍል (Class)',
        'አዲስ የመማሪያ ክፍል ምዝገባ ተከፍቷል!',
        `አዲስ የሰንበት ትምህርት ቤት መማሪያ ክፍል ተከፍቷል፦ "${newClass.name}" (${newClass.ageGroup || 'ለሁሉም'})። መመዝገብ የምትፈልጉ ተማሪዎች በክፍሉ መመዝገብ ትችላላችሁ።`,
        'ለተማሪዎች'
      );
    }

    setShowAddModal(false);
    triggerToast('የመማሪያ ክፍሉ መረጃ በተሳካ ሁኔታ ተቀምጧል!', 'success');
  };

  const handleDeleteClass = (id: string, name: string) => {
    if (window.confirm(`እርግጠኛ ነዎት "${name}" የተባለውን ክፍል ማጥፋት ይፈልጋሉ?`)) {
      const updated = classes.filter((c) => c.id !== id);
      LocalDB.saveClasses(updated);
      setClasses(updated);
      LocalDB.addLog('u-1', 'admin', 'አስተዳዳሪ', 'የመማሪያ ክፍልን ሰረዘ', name);
      triggerToast('የመማሪያ ክፍሉ በተሳካ ሁኔታ ተሰርዟል!', 'success');
    }
  };

  return (
    <div className="space-y-6 font-sans text-slate-800">
      
      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h1 className="text-xl md:text-2xl font-black text-slate-800 tracking-tight flex items-center gap-2">
            <BookOpen className="w-7 h-7 text-blue-950" />
            የሰንበት ትምህርት ቤት ክፍሎች (Classes)
          </h1>
          <p className="text-xs text-slate-500">የመማሪያ ክፍሎች ስም፣ የዕድሜ ክልል፣ የመምህራን ውክልና እና የክፍል አጠቃላይ ይዘት መቆጣጠሪያ</p>
        </div>

        {userRole !== 'ወላጅ' && userRole !== 'ተማሪ' && (
          <button
            onClick={() => {
              setFormData({
                name: '',
                ageGroup: '',
                minAge: 7,
                maxAge: 18,
                description: '',
                maxCapacity: 25,
                assignedTeacherId: teachers[0]?.id || '',
                assistantTeacherId: '',
                roomNumber: '',
                floor: '1ኛ ፎቅ',
                classColor: '#1E3A8A'
              });
              setIsEditMode(false);
              setShowAddModal(true);
            }}
            className="px-4 py-2 bg-blue-950 hover:bg-blue-900 text-amber-300 font-black rounded-xl text-xs flex items-center gap-1.5 shadow cursor-pointer"
          >
            <Plus className="w-4.5 h-4.5" />
            አዲስ ክፍል ፍጠር
          </button>
        )}
      </div>

      {/* Classes Directory cards layout */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {classes.map((cls) => {
          const classStudents = students.filter((s) => s.currentClassId === cls.id);
          const currentCount = classStudents.length;
          const assignedTeacher = teachers.find((t) => t.id === cls.assignedTeacherId);
          
          // Capacity Warning Flags
          const isFull = currentCount >= cls.maxCapacity;
          const isNearlyFull = !isFull && cls.maxCapacity - currentCount <= 3;

          return (
            <div
              key={cls.id}
              className="bg-white rounded-3xl border border-slate-150 p-5 shadow-sm flex flex-col justify-between space-y-4 hover:shadow-md transition-shadow relative overflow-hidden"
            >
              {/* Highlight Class color strip on left border */}
              <div
                style={{ backgroundColor: cls.classColor }}
                className="absolute left-0 top-0 bottom-0 w-2"
              ></div>

              <div className="pl-3 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-extrabold text-slate-800 text-sm">{cls.name}</h3>
                    <p className="text-[10px] text-slate-400 font-bold mt-0.5">የዕድሜ ክልል፦ {cls.ageGroup}</p>
                  </div>
                  <span
                    className="w-10 h-10 rounded-xl flex items-center justify-center bg-slate-50 border border-slate-100 font-bold text-xs"
                    style={{ color: cls.classColor }}
                  >
                    🏫
                  </span>
                </div>

                {/* Capacity alert tags */}
                {isFull && (
                  <div className="p-2 bg-red-50 border border-red-100 rounded-xl text-[10px] text-red-600 font-bold flex items-center gap-1">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    ክፍሉ ሙሉ በሙሉ ተሞልቷል!
                  </div>
                )}
                {isNearlyFull && (
                  <div className="p-2 bg-orange-50 border border-orange-100 rounded-xl text-[10px] text-orange-700 font-bold flex items-center gap-1">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    ክፍሉ ሊሞላ ጥቂት ተማሪዎች ብቻ ቀርተዋል!
                  </div>
                )}

                <p className="text-[11px] text-slate-500 leading-relaxed truncate">{cls.description}</p>

                {/* Statistics layout */}
                <div className="grid grid-cols-2 gap-3 pt-2 text-[11px] border-t border-slate-50 text-slate-500">
                  <div>
                    <span className="block text-[9px] font-bold uppercase text-slate-400">ተማሪዎች፦</span>
                    <strong className="text-slate-800 font-extrabold text-xs">
                      {currentCount} / {cls.maxCapacity}
                    </strong>
                  </div>
                  <div>
                    <span className="block text-[9px] font-bold uppercase text-slate-400">መምህር፦</span>
                    <strong className="text-slate-800 truncate block">
                      {assignedTeacher ? assignedTeacher.fullNameAmharic : 'ያልተመደበ'}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Actions Footer */}
              <div className="pl-3 flex justify-between items-center pt-3 border-t border-slate-50">
                <div className="text-[10px] font-semibold text-slate-400">
                  📍 ክፍል {cls.roomNumber || 'A-01'} • {cls.floor}
                </div>
                <div className="flex gap-1.5 text-xs font-bold">
                  <button
                    onClick={() => {
                      setSelectedClass(cls);
                      setShowRosterModal(true);
                    }}
                    className="px-3 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-lg flex items-center gap-1 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    ተማሪዎች
                  </button>

                  {userRole !== 'ወላጅ' && userRole !== 'ተማሪ' && (
                    <button
                      onClick={() => handleOpenAttendance(cls)}
                      className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-900 rounded-lg flex items-center gap-1 cursor-pointer"
                      title="የመገኘት መዝገብ ውሰድ"
                    >
                      <CalendarDays className="w-3.5 h-3.5" />
                      መገኘት ውሰድ
                    </button>
                  )}

                  {userRole !== 'ወላጅ' && userRole !== 'ተማሪ' && (
                    <>
                      <button
                        onClick={() => {
                          setSelectedClass(cls);
                          setFormData({ ...cls });
                          setIsEditMode(true);
                          setShowAddModal(true);
                        }}
                        className="p-1.5 hover:bg-slate-100 text-slate-500 rounded-lg cursor-pointer"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteClass(cls.id, cls.name)}
                        className="p-1.5 hover:bg-slate-100 text-slate-500 hover:text-red-600 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* MODAL: Class Student Roster list */}
      {showRosterModal && selectedClass && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden max-h-[85vh] flex flex-col">
            <div className="bg-gradient-to-r from-blue-950 to-blue-900 p-5 text-white flex items-center justify-between shrink-0">
              <div>
                <h2 className="text-base font-bold flex items-center gap-1.5">
                  <Users className="w-5 h-5 text-amber-400" />
                  የክፍሉ ተማሪዎች ዝርዝር (Roster)
                </h2>
                <p className="text-[10px] text-slate-300 mt-0.5">የመማሪያ ክፍል፦ {selectedClass.name}</p>
              </div>
              <div className="flex items-center gap-2">
                {userRole !== 'ወላጅ' && userRole !== 'ተማሪ' && (
                  <button
                    onClick={() => {
                      setShowRosterModal(false);
                      handleOpenAttendance(selectedClass);
                    }}
                    className="px-3 py-1.5 bg-amber-400 hover:bg-amber-500 text-blue-950 font-black rounded-lg text-[10px] flex items-center gap-1 cursor-pointer shadow"
                  >
                    <CalendarDays className="w-3.5 h-3.5" />
                    መገኘት ውሰድ
                  </button>
                )}
                <button onClick={() => setShowRosterModal(false)} className="text-white">
                  <X className="w-6 h-6" />
                </button>
              </div>
            </div>

            {/* Student List roster table */}
            <div className="p-6 overflow-y-auto flex-1">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400 font-bold">
                    <th className="py-2.5 px-2">ተማሪ</th>
                    <th className="py-2.5 px-2">መለያ ቁጥር</th>
                    <th className="py-2.5 px-2">ጾታ</th>
                    <th className="py-2.5 px-2">ዕድሜ</th>
                    <th className="py-2.5 px-2">የክርስትና ስም</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {students.filter((s) => s.currentClassId === selectedClass.id).length > 0 ? (
                    students
                      .filter((s) => s.currentClassId === selectedClass.id)
                      .map((st) => (
                        <tr key={st.id} className="hover:bg-slate-50/50">
                          <td className="py-3 px-2 flex items-center gap-2">
                            <img
                              src={st.photo || 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=200'}
                              className="w-8 h-8 rounded-full object-cover border border-slate-200"
                              alt=""
                            />
                            <span className="font-bold text-slate-800">{st.fullNameAmharic}</span>
                          </td>
                          <td className="py-3 px-2 font-mono font-bold text-blue-900">{st.studentId}</td>
                          <td className="py-3 px-2">{st.gender}</td>
                          <td className="py-3 px-2">{st.age} ዓመት</td>
                          <td className="py-3 px-2 text-amber-800 font-semibold">{st.baptismalName}</td>
                        </tr>
                      ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-400">
                        በዚህ ክፍል ውስጥ ምንም ተማሪ አልተመደበም።
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Create/Edit Class Form */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <form onSubmit={handleFormSubmit} className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden">
            <div className="bg-gradient-to-r from-blue-950 to-blue-900 p-5 text-white flex items-center justify-between shrink-0">
              <h2 className="text-sm font-extrabold flex items-center gap-1.5">
                <BookOpen className="w-5 h-5 text-amber-400" />
                {isEditMode ? 'የመማሪያ ክፍል ማስተካከያ' : 'አዲስ የመማሪያ ክፍል ፈጠራ'}
              </h2>
              <button type="button" onClick={() => setShowAddModal(false)} className="text-white">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs text-slate-700">
              <div className="space-y-1">
                <label className="block font-semibold">የመማሪያ ክፍሉ ስም *</label>
                <input
                  type="text"
                  required
                  value={formData.name || ''}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="ለምሳሌ: አቡነ ተክለሃይማኖት ክፍል"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-800 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block font-semibold">የዕድሜ ክልል *</label>
                  <input
                    type="text"
                    required
                    value={formData.ageGroup || ''}
                    onChange={(e) => setFormData({ ...formData, ageGroup: e.target.value })}
                    placeholder="ለምሳሌ: ከ7-10 ዓመት"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block font-semibold">የተማሪዎች ይዘት ገደብ (Capacity) *</label>
                  <input
                    type="number"
                    required
                    value={formData.maxCapacity || 25}
                    onChange={(e) => setFormData({ ...formData, maxCapacity: parseInt(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block font-semibold">የክፍል መለያ ቁጥር (Room) *</label>
                  <input
                    type="text"
                    required
                    value={formData.roomNumber || ''}
                    onChange={(e) => setFormData({ ...formData, roomNumber: e.target.value })}
                    placeholder="ለምሳሌ: B-201"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block font-semibold">የመማሪያ መምህር *</label>
                  <select
                    value={formData.assignedTeacherId || ''}
                    onChange={(e) => setFormData({ ...formData, assignedTeacherId: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5"
                  >
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>{t.fullNameAmharic}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="bg-slate-50 border-t border-slate-100 p-4 flex justify-end gap-2 text-xs">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 bg-white border border-slate-200 text-slate-600 font-bold rounded-xl cursor-pointer"
              >
                ይቅር
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-blue-950 hover:bg-blue-900 text-amber-300 font-extrabold rounded-xl shadow cursor-pointer"
              >
                አስቀምጥ
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: Take Attendance for selected class */}
      {showAttendanceModal && selectedClass && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <form onSubmit={handleAttendanceSubmitInClass} className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="bg-gradient-to-r from-blue-950 to-blue-900 p-5 text-white flex items-center justify-between shrink-0">
              <div>
                <h2 className="text-base font-bold flex items-center gap-1.5">
                  <CalendarDays className="w-5 h-5 text-amber-400" />
                  የመገኘት መዝገብ ውሰድ (Take Attendance)
                </h2>
                <p className="text-[10px] text-slate-300 mt-0.5">የመማሪያ ክፍል፦ {selectedClass.name}</p>
              </div>
              <button type="button" onClick={() => setShowAttendanceModal(false)} className="text-white">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-4 bg-slate-50 border-b border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-4 shrink-0 text-xs text-slate-700">
              <div className="space-y-1">
                <label className="block font-bold">ዕለት (Date)</label>
                <input
                  type="date"
                  required
                  value={attendanceDate}
                  onChange={(e) => setAttendanceDate(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-800 font-mono focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="block font-bold">የዕለቱ ትምህርት / መዝሙር ርዕስ *</label>
                <input
                  type="text"
                  required
                  value={lessonName}
                  onChange={(e) => setLessonName(e.target.value)}
                  placeholder="ለምሳሌ: አምስቱ አዕማደ ምስጢር"
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none"
                />
              </div>
            </div>

            {/* Bulk set */}
            <div className="p-3 bg-slate-100/50 border-b border-slate-100 flex items-center justify-between gap-3 text-[10px] font-bold shrink-0">
              <span className="text-slate-600">ሁሉም በአንድ ላይ ቀይር፦</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleBulkAction(AttendanceStatus.PRESENT)}
                  className="px-3 py-1 bg-green-50 text-green-700 border border-green-200 rounded-lg cursor-pointer"
                >
                  ተገኝቷል
                </button>
                <button
                  type="button"
                  onClick={() => handleBulkAction(AttendanceStatus.ABSENT)}
                  className="px-3 py-1 bg-red-50 text-red-700 border border-red-200 rounded-lg cursor-pointer"
                >
                  አልተገኘም
                </button>
              </div>
            </div>

            {/* Roster of student rows */}
            <div className="p-6 overflow-y-auto flex-1 space-y-3">
              {students.filter((s) => s.currentClassId === selectedClass.id).length > 0 ? (
                students
                  .filter((s) => s.currentClassId === selectedClass.id)
                  .map((st) => {
                    const record = rosterRecords[st.id] || { status: AttendanceStatus.PRESENT, remarks: '' };
                    return (
                      <div
                        key={st.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between p-3 bg-slate-50 rounded-2xl border border-slate-100 gap-3 text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <img
                            src={st.photo || 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=200'}
                            className="w-8 h-8 rounded-full object-cover border border-slate-200"
                            alt=""
                          />
                          <div>
                            <p className="font-bold text-slate-800 leading-tight">{st.fullNameAmharic}</p>
                            <p className="text-[9px] text-slate-400 font-mono">{st.studentId} • የክርስትና፦ {st.baptismalName}</p>
                          </div>
                        </div>

                        {/* Attendance state options */}
                        <div className="flex gap-1.5 text-[9px] font-black">
                          {[
                            { status: AttendanceStatus.PRESENT, label: 'ተገኝቷል', color: 'bg-green-50 text-green-700 border-green-200' },
                            { status: AttendanceStatus.ABSENT, label: 'አልተገኘም', color: 'bg-red-50 text-red-700 border-red-200' },
                            { status: AttendanceStatus.LATE, label: 'ዘግይቷል', color: 'bg-amber-50 text-amber-700 border-amber-200' },
                            { status: AttendanceStatus.EXCUSED, label: 'ፈቃድ', color: 'bg-blue-50 text-blue-700 border-blue-200' }
                          ].map((opt) => {
                            const isSel = record.status === opt.status;
                            return (
                              <button
                                key={opt.status}
                                type="button"
                                onClick={() => handleStatusChange(st.id, opt.status)}
                                className={`px-2 py-1 rounded-lg border cursor-pointer ${
                                  isSel ? opt.color + ' ring-1 ring-blue-950 font-black' : 'bg-white text-slate-500 border-slate-200'
                                }`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>

                        <div className="min-w-[120px]">
                          <input
                            type="text"
                            placeholder="ማስታወሻ..."
                            value={record.remarks || ''}
                            onChange={(e) => handleRemarksChange(st.id, e.target.value)}
                            className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-[10px] text-slate-800 focus:outline-none"
                          />
                        </div>
                      </div>
                    );
                  })
              ) : (
                <div className="py-8 text-center text-slate-400">
                  በዚህ ክፍል ውስጥ የተመዘገበ ተማሪ የለም።
                </div>
              )}
            </div>

            {/* Bottom Actions */}
            <div className="bg-slate-50 border-t border-slate-100 p-4 flex justify-end gap-2 text-xs">
              <button
                type="button"
                onClick={() => setShowAttendanceModal(false)}
                className="px-4 py-2 bg-white border border-slate-200 text-slate-600 font-bold rounded-xl cursor-pointer"
              >
                ይቅር
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-blue-950 hover:bg-blue-900 text-amber-300 font-extrabold rounded-xl shadow cursor-pointer flex items-center gap-1"
              >
                <Save className="w-4 h-4" />
                መዝገብ አስቀምጥ
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
}
