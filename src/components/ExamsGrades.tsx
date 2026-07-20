/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  FileSpreadsheet,
  Plus,
  Award,
  Edit,
  Trash2,
  Printer,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  CheckCircle2,
  X,
  RefreshCw
} from 'lucide-react';
import { Exam, ExamResult, Student, Class, ExamType } from '../types';
import { LocalDB } from '../data';

interface ExamsGradesProps {
  userRole: string;
}

export default function ExamsGrades({ userRole }: ExamsGradesProps) {
  const [exams, setExams] = useState<Exam[]>([]);
  const [results, setResults] = useState<ExamResult[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);

  // Modals state
  const [showAddExamModal, setShowAddExamModal] = useState(false);
  const [showGradesEntryModal, setShowGradesEntryModal] = useState(false);
  const [selectedExam, setSelectedExam] = useState<Exam | null>(null);
  const [showReportCardModal, setShowReportCardModal] = useState(false);
  const [selectedStudentForReport, setSelectedStudentForReport] = useState<Student | null>(null);

  // Score Entry state
  const [scoresInput, setScoresInput] = useState<Record<string, { score: number; remarks?: string }>>({});

  // Add Exam Form State
  const [newExamData, setNewExamData] = useState<Partial<Exam>>({
    name: '',
    subject: '',
    classId: '',
    teacherId: 't-1',
    date: '',
    maxScore: 100,
    passingScore: 50,
    type: ExamType.QUIZ,
    description: ''
  });

  useEffect(() => {
    const loadData = () => {
      setExams(LocalDB.getExams());
      setResults(LocalDB.getResults());
      setStudents(LocalDB.getStudents());
      const cls = LocalDB.getClasses();
      setClasses(cls);

      if (cls.length > 0) {
        setNewExamData((prev) => {
          if (prev.classId) return prev;
          return { ...prev, classId: cls[0].id };
        });
      }
    };

    loadData();
    window.addEventListener('sms-db-sync', loadData);
    return () => window.removeEventListener('sms-db-sync', loadData);
  }, []);

  const handleCreateExam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExamData.name || !newExamData.classId || !newExamData.subject) {
      alert('እባክዎ ሁሉንም አስፈላጊ መረጃዎች ያስገቡ።');
      return;
    }

    const nextEx: Exam = {
      ...(newExamData as Exam),
      id: `ex-${Date.now()}`
    };

    const updated = [...exams, nextEx];
    LocalDB.saveExams(updated);
    setExams(updated);
    LocalDB.addLog('u-1', 'admin', 'አስተዳዳሪ', 'አዲስ ፈተና አዘጋጀ', nextEx.name);

    setShowAddExamModal(false);
    alert('ፈተናው በተሳካ ሁኔታ ተፈጥሯል።');
  };

  // Score Calculations according to AppSettings
  const getGradeForScore = (score: number) => {
    const settings = LocalDB.getSettings();
    const matched = settings.gradingSystem.find((g) => score >= g.minScore && score <= g.maxScore);
    return matched ? matched.grade : 'F';
  };

  // Submit Exam Scores
  const handleScoresSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExam) return;

    // Filter students belonging to this class
    const classStudents = students.filter((s) => s.currentClassId === selectedExam.classId);

    // Build exam results array
    const newResults: ExamResult[] = classStudents.map((st) => {
      const input = scoresInput[st.id] || { score: 0, remarks: '' };
      return {
        id: `er-${selectedExam.id}-${st.id}`,
        examId: selectedExam.id,
        studentId: st.id,
        score: input.score,
        grade: getGradeForScore(input.score),
        remarks: input.remarks || 'የለም',
        submittedBy: 'u-1',
        date: new Date().toISOString().split('T')[0]
      };
    });

    // Update results list (merge new results)
    const filteredResultsList = results.filter((r) => r.examId !== selectedExam.id);
    const updatedResultsList = [...filteredResultsList, ...newResults];

    LocalDB.saveResults(updatedResultsList);
    setResults(updatedResultsList);
    LocalDB.addLog('u-1', 'admin', 'አስተዳዳሪ', `የፈተና ውጤት መዝገብ አስገባ (ፈተና፦ ${selectedExam.name})`);

    setShowGradesEntryModal(false);
    alert('የተማሪዎች ውጤቶች በተሳካ ሁኔታ ተቀምጠዋል!');
  };

  // Report Card Generator Details
  const getStudentGPA = (studentId: string) => {
    const stResults = results.filter((r) => r.studentId === studentId);
    if (stResults.length === 0) return { avg: 0, grade: 'F' };
    const sum = stResults.reduce((acc, curr) => acc + curr.score, 0);
    const avg = Math.round(sum / stResults.length);
    return { avg, grade: getGradeForScore(avg) };
  };

  return (
    <div className="space-y-6 font-sans text-slate-800">
      
      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h1 className="text-xl md:text-2xl font-black text-slate-800 tracking-tight flex items-center gap-2">
            <FileSpreadsheet className="w-7 h-7 text-blue-950" />
            ፈተናዎች እና ውጤቶች (Exams & Grades)
          </h1>
          <p className="text-xs text-slate-500">የሳምንት ምዘናዎች፣ የቃል ጥያቄዎች፣ የቤት ስራ ውጤቶች እና የክረምት ማጠቃለያ ፈተና መቆጣጠሪያ</p>
        </div>

        {userRole !== 'ወላጅ' && userRole !== 'ተማሪ' && (
          <button
            onClick={() => {
              setNewExamData({
                name: '',
                subject: '',
                classId: classes[0]?.id || '',
                teacherId: 't-1',
                date: '',
                maxScore: 100,
                passingScore: 50,
                type: ExamType.QUIZ,
                description: ''
              });
              setShowAddExamModal(true);
            }}
            className="px-4 py-2 bg-blue-950 hover:bg-blue-900 text-amber-300 font-black rounded-xl text-xs flex items-center gap-1.5 shadow cursor-pointer"
          >
            <Plus className="w-4.5 h-4.5" />
            አዲስ ፈተና ፍጠር
          </button>
        )}
      </div>

      {/* Directory of Exams */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-4 bg-slate-50/50 border-b border-slate-100 flex items-center justify-between">
          <span className="text-xs font-black text-slate-500 uppercase tracking-wider">የተፈጠሩ የፈተና መዛግብት</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-slate-500 font-bold">
                <th className="py-3 px-4">የፈተናው ስም</th>
                <th className="py-3 px-4">ክፍል (Class)</th>
                <th className="py-3 px-4">ትምህርት / ምዕራፍ</th>
                <th className="py-3 px-4">ቀን</th>
                <th className="py-3 px-4 text-center">ከፍተኛ ውጤት</th>
                <th className="py-3 px-4 text-center">ማለፊያ</th>
                <th className="py-3 px-4 text-right">ድርጊቶች</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {exams.length > 0 ? (
                exams.map((ex) => {
                  const cls = classes.find((c) => c.id === ex.classId);
                  return (
                    <tr key={ex.id} className="hover:bg-slate-50/50">
                      <td className="py-3 px-4 font-bold text-slate-800">{ex.name}</td>
                      <td className="py-3 px-4 font-semibold text-slate-600">{cls?.name || 'ያልተመደበ'}</td>
                      <td className="py-3 px-4 text-slate-600 font-medium">{ex.subject}</td>
                      <td className="py-3 px-4 font-mono">{ex.date || 'ያልተጠቀሰ'}</td>
                      <td className="py-3 px-4 text-center font-bold font-mono text-slate-700">{ex.maxScore}</td>
                      <td className="py-3 px-4 text-center font-bold font-mono text-red-600">{ex.passingScore}</td>
                      <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                        {userRole !== 'ወላጅ' && userRole !== 'ተማሪ' && (
                          <button
                            onClick={() => {
                              setSelectedExam(ex);
                              // Seed previous scores if any
                              const input: typeof scoresInput = {};
                              students.filter((s) => s.currentClassId === ex.classId).forEach((s) => {
                                const prev = results.find((r) => r.examId === ex.id && r.studentId === s.id);
                                input[s.id] = {
                                  score: prev ? prev.score : 0,
                                  remarks: prev ? prev.remarks : ''
                                };
                              });
                              setScoresInput(input);
                              setShowGradesEntryModal(true);
                            }}
                            className="px-3 py-1.5 bg-blue-950 hover:bg-blue-900 text-amber-300 font-extrabold rounded-lg flex items-center gap-1 cursor-pointer"
                          >
                            <Award className="w-3.5 h-3.5" />
                            ውጤት አስገባ
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    ምንም የተመዘገበ ፈተና የለም።
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Report Cards Generator Section */}
      <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm space-y-4">
        <div>
          <h2 className="text-sm font-black text-slate-800">የተማሪዎች የውጤት ወረቀት (Report Cards)</h2>
          <p className="text-[10px] text-slate-400">የእያንዳንዱ ተማሪ አጠቃላይ የውጤት ሪፖርት ካርድ ማተሚያ እና ማዘጋጃ ገጽ</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          {students.map((st) => {
            const cls = classes.find((c) => c.id === st.currentClassId);
            const gpa = getStudentGPA(st.id);
            return (
              <div
                key={st.id}
                className="p-4 bg-slate-50 border border-slate-150 rounded-2xl flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={st.photo || 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=200'}
                    alt=""
                    className="w-10 h-10 rounded-full object-cover border border-slate-200"
                  />
                  <div>
                    <h4 className="font-bold text-slate-800">{st.fullNameAmharic}</h4>
                    <p className="text-[9px] text-slate-400 font-bold">{st.studentId} • {cls?.name || 'ያልተመደበ'}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3.5">
                  <div className="text-right">
                    <p className="text-[10px] text-slate-400 font-bold leading-none">አማካይ ውጤት</p>
                    <p className="text-sm font-black text-blue-950 font-mono mt-0.5">{gpa.avg}% ({gpa.grade})</p>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedStudentForReport(st);
                      setShowReportCardModal(true);
                    }}
                    className="p-2 bg-white hover:bg-slate-100 text-slate-600 rounded-xl border border-slate-200 cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* MODAL 1: Create Exam Form */}
      {showAddExamModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <form onSubmit={handleCreateExam} className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden">
            <div className="bg-gradient-to-r from-blue-950 to-blue-900 p-5 text-white flex items-center justify-between shrink-0">
              <h2 className="text-sm font-extrabold flex items-center gap-1.5">
                <FileSpreadsheet className="w-5 h-5 text-amber-400" />
                አዲስ ፈተና ማዘጋጃ ፎርም
              </h2>
              <button type="button" onClick={() => setShowAddExamModal(false)} className="text-white">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs text-slate-700">
              <div className="space-y-1">
                <label className="block font-semibold">የፈተናው ስም *</label>
                <input
                  type="text"
                  required
                  value={newExamData.name || ''}
                  onChange={(e) => setNewExamData({ ...newExamData, name: e.target.value })}
                  placeholder="ለምሳሌ: የአዲስ ኪዳን ማጠቃለያ ፈተና"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-800 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block font-semibold">ክፍል (Class) *</label>
                  <select
                    value={newExamData.classId || ''}
                    onChange={(e) => setNewExamData({ ...newExamData, classId: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5"
                  >
                    {classes.map((cls) => (
                      <option key={cls.id} value={cls.id}>{cls.name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block font-semibold">ትምህርት / ምዕራፍ *</label>
                  <input
                    type="text"
                    required
                    value={newExamData.subject || ''}
                    onChange={(e) => setNewExamData({ ...newExamData, subject: e.target.value })}
                    placeholder="ለምሳሌ: ሃዲስ ኪዳን ጥናት"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="block font-semibold">የፈተና ዓይነት *</label>
                  <select
                    value={newExamData.type || ExamType.QUIZ}
                    onChange={(e) => setNewExamData({ ...newExamData, type: e.target.value as ExamType })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5"
                  >
                    <option value={ExamType.QUIZ}>{ExamType.QUIZ}</option>
                    <option value={ExamType.MID_YEAR}>{ExamType.MID_YEAR}</option>
                    <option value={ExamType.FINAL}>{ExamType.FINAL}</option>
                    <option value={ExamType.ORAL}>{ExamType.ORAL}</option>
                    <option value={ExamType.MEMORY_VERSE}>{ExamType.MEMORY_VERSE}</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block font-semibold">ከፍተኛ ውጤት *</label>
                  <input
                    type="number"
                    required
                    value={newExamData.maxScore || 100}
                    onChange={(e) => setNewExamData({ ...newExamData, maxScore: parseInt(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block font-semibold">ማለፊያ ውጤት *</label>
                  <input
                    type="number"
                    required
                    value={newExamData.passingScore || 50}
                    onChange={(e) => setNewExamData({ ...newExamData, passingScore: parseInt(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5"
                  />
                </div>
              </div>
            </div>

            <div className="bg-slate-50 border-t border-slate-100 p-4 flex justify-end gap-2 text-xs">
              <button
                type="button"
                onClick={() => setShowAddExamModal(false)}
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

      {/* MODAL 2: Score entry Worksheet */}
      {showGradesEntryModal && selectedExam && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
          <form onSubmit={handleScoresSubmit} className="bg-white rounded-3xl w-full max-w-xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="bg-gradient-to-r from-blue-950 to-blue-900 p-5 text-white flex items-center justify-between shrink-0">
              <div>
                <h2 className="text-base font-bold flex items-center gap-1.5">
                  <Award className="w-5 h-5 text-amber-400" />
                  የተማሪዎች ውጤት ማስገቢያ ቅጽ
                </h2>
                <p className="text-[10px] text-slate-300 mt-0.5">ፈተና፦ {selectedExam.name} ({classes.find((c) => c.id === selectedExam.classId)?.name})</p>
              </div>
              <button type="button" onClick={() => setShowGradesEntryModal(false)} className="text-white">
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Score inputs worksheet list */}
            <div className="p-6 overflow-y-auto flex-1 space-y-3.5">
              {students.filter((s) => s.currentClassId === selectedExam.classId).length > 0 ? (
                students
                  .filter((s) => s.currentClassId === selectedExam.classId)
                  .map((st) => {
                    const inp = scoresInput[st.id] || { score: 0, remarks: '' };
                    return (
                      <div
                        key={st.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 bg-slate-50/40 rounded-2xl border border-slate-150 gap-4"
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={st.photo || 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=200'}
                            className="w-9 h-9 rounded-full object-cover border border-slate-200"
                            alt=""
                          />
                          <div>
                            <p className="text-xs font-bold text-slate-800">{st.fullNameAmharic}</p>
                            <p className="text-[10px] text-slate-400 font-semibold">{st.studentId}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] text-slate-400 font-bold">ውጤት፦</span>
                            <input
                              type="number"
                              min={0}
                              max={selectedExam.maxScore}
                              required
                              value={inp.score}
                              onChange={(e) => {
                                setScoresInput({
                                  ...scoresInput,
                                  [st.id]: { ...inp, score: parseInt(e.target.value) || 0 }
                                });
                              }}
                              className="w-16 bg-white border border-slate-250 rounded-xl px-2 py-1.5 text-center text-xs font-bold font-mono focus:outline-none"
                            />
                            <span className="text-xs text-slate-400 font-semibold">/ {selectedExam.maxScore}</span>
                          </div>

                          <input
                            type="text"
                            placeholder="ማስታወሻ..."
                            value={inp.remarks || ''}
                            onChange={(e) => {
                              setScoresInput({
                                ...scoresInput,
                                [st.id]: { ...inp, remarks: e.target.value }
                              });
                            }}
                            className="w-32 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-[10px] focus:outline-none"
                          />
                        </div>
                      </div>
                    );
                  })
              ) : (
                <p className="text-center py-8 text-slate-400 text-xs">በዚህ ክፍል ውስጥ ምንም ተማሪ የለም።</p>
              )}
            </div>

            <div className="bg-slate-50 border-t border-slate-100 p-4 flex justify-end shrink-0 text-xs gap-2">
              <button
                type="button"
                onClick={() => setShowGradesEntryModal(false)}
                className="px-4 py-2 bg-white border border-slate-200 text-slate-600 font-bold rounded-xl cursor-pointer"
              >
                ይቅር
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 bg-blue-950 hover:bg-blue-900 text-amber-300 font-extrabold rounded-xl shadow cursor-pointer"
              >
                ውጤቶች አስቀምጥ
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 3: Printable Report Card (የውጤት ወረቀት) */}
      {showReportCardModal && selectedStudentForReport && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl p-6 relative flex flex-col max-h-[90vh]">
            <button
              onClick={() => setShowReportCardModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700"
            >
              <X className="w-6 h-6" />
            </button>

            <div className="text-center pb-3 border-b border-slate-100 shrink-0">
              <h2 className="text-base font-black text-slate-800">የተማሪ የውጤት ሪፖርት ወረቀት</h2>
              <p className="text-[10px] text-slate-400">ደብረ ሰላም ቅዱስ እስጢፋኖስ ሰንበት ትምህርት ቤት</p>
            </div>

            {/* Print Area */}
            <div id="report-card-print" className="p-6 border border-slate-150 rounded-2xl space-y-6 text-xs text-slate-800 my-4 flex-1 overflow-y-auto bg-slate-50/20 relative">
              
              {/* Seal watermark */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-[0.03]">
                <svg viewBox="0 0 100 100" className="w-80 h-80 text-blue-900">
                  <circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" strokeWidth="4" />
                  <path d="M50 15 v55 M30 32 h40" stroke="currentColor" strokeWidth="8" />
                </svg>
              </div>

              {/* Card top banner */}
              <div className="flex justify-between items-start border-b-2 border-slate-200 pb-4 relative z-10">
                <div className="flex gap-3">
                  <div className="w-12 h-12 bg-blue-950 rounded-full flex items-center justify-center p-1">
                    <svg viewBox="0 0 100 100" className="w-9 h-9 text-amber-400">
                      <path d="M50 15 v55 M30 32 h40" stroke="currentColor" strokeWidth="8" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="font-extrabold text-blue-950 text-sm">ደብረ ሰላም ቅዱስ እስጢፋኖስ ቤተ ክርስቲያን</h3>
                    <p className="text-[10px] text-amber-800 font-extrabold">ፍሬ ሃይማኖት ሰንበት ትምህርት ቤት</p>
                    <p className="text-[8px] text-slate-400 uppercase tracking-widest font-bold mt-0.5">Academic & Spiritual Report Card</p>
                  </div>
                </div>

                <img
                  src={selectedStudentForReport.photo || 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=200'}
                  alt=""
                  className="w-14 h-16 rounded object-cover border border-slate-300"
                />
              </div>

              {/* Student General Information Grid */}
              <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl relative z-10 text-[11px] leading-relaxed">
                <div>
                  <p>• የተማሪው ስም፦ <strong className="text-slate-900">{selectedStudentForReport.fullNameAmharic}</strong></p>
                  <p>• መለያ ቁጥር፦ <strong className="text-slate-900 font-mono font-bold">{selectedStudentForReport.studentId}</strong></p>
                  <p>• ክፍል፦ <strong className="text-slate-900">{classes.find((c) => c.id === selectedStudentForReport.currentClassId)?.name}</strong></p>
                </div>
                <div>
                  <p>• የክርስትና ስም፦ <strong className="text-slate-900">{selectedStudentForReport.baptismalName}</strong></p>
                  <p>• ወላጅ / ጠሪ፦ <strong className="text-slate-900">{selectedStudentForReport.guardianName}</strong></p>
                  <p>• የትምህርት ዘመን፦ <strong className="text-slate-900">፪፲፲፰ ዓ.ም (2018 E.C)</strong></p>
                </div>
              </div>

              {/* Scores List table */}
              <div className="space-y-2 relative z-10">
                <h4 className="font-extrabold text-blue-950 text-xs">የትምህርት ውጤት መዝገብ (Grades Statement)</h4>
                <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
                  <table className="w-full text-left border-collapse text-[10px]">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 font-bold">
                        <th className="py-2 px-3">የፈተናው ስም (Subject / Exam)</th>
                        <th className="py-2 px-3 text-center">ከፍተኛ</th>
                        <th className="py-2 px-3 text-center">ያገኘው ውጤት</th>
                        <th className="py-2 px-3 text-center">ፊደል (Grade)</th>
                        <th className="py-2 px-3">አስተያየት (Remarks)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {results.filter((r) => r.studentId === selectedStudentForReport.id).length > 0 ? (
                        results
                          .filter((r) => r.studentId === selectedStudentForReport.id)
                          .map((r) => {
                            const ex = exams.find((e) => e.id === r.examId);
                            return (
                              <tr key={r.id}>
                                <td className="py-2 px-3 font-semibold text-slate-800">{ex?.name}</td>
                                <td className="py-2 px-3 text-center font-mono">{ex?.maxScore}</td>
                                <td className="py-2 px-3 text-center font-bold font-mono text-blue-950">{r.score}</td>
                                <td className="py-2 px-3 text-center font-bold text-amber-800">{r.grade}</td>
                                <td className="py-2 px-3 font-medium text-slate-600">{r.remarks}</td>
                              </tr>
                            );
                          })
                      ) : (
                        <tr>
                          <td colSpan={5} className="py-6 text-center text-slate-400">
                            በዚህ የትምህርት ዘመን እስካሁን ምንም አይነት የፈተና ውጤት አልተመዘገበም።
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Cumulative Gpa Summary */}
              <div className="flex justify-between items-center bg-slate-50 p-3 rounded-xl border border-slate-100 relative z-10 text-[11px]">
                <span className="font-bold text-slate-500">አጠቃላይ ውጤት ማጠቃለያ፦</span>
                <div className="flex gap-4 font-extrabold text-blue-950 font-mono">
                  <span>አማካይ፦ {getStudentGPA(selectedStudentForReport.id).avg}%</span>
                  <span>ደረጃ፦ {getStudentGPA(selectedStudentForReport.id).grade}</span>
                  <span className="text-green-700">ሁኔታ፦ አልፏል (Pass)</span>
                </div>
              </div>

              {/* Signatures footer with stamp seal */}
              <div className="pt-8 grid grid-cols-2 gap-6 relative z-10">
                <div className="text-center space-y-1.5 border-t border-slate-200 pt-2 text-[10px]">
                  <p className="font-medium text-slate-500">የክፍሉ መምህር ፊርማ</p>
                  <p className="font-black text-slate-800">ያሬድ ተስፋዬ</p>
                </div>
                <div className="text-center space-y-1.5 border-t border-slate-200 pt-2 text-[10px] relative">
                  <p className="font-medium text-slate-500">የሰንበት ት/ቤት ዋና ዳይሬክተር ፊርማ</p>
                  <p className="font-black text-slate-800">ኪሩቤል ደጀኔ (ዋና መምህር)</p>
                  
                  {/* Decorative stamp graphic */}
                  <div className="absolute right-2 -top-6 w-14 h-14 border-2 border-red-500/25 rounded-full flex items-center justify-center p-0.5 text-red-500/25 rotate-12 uppercase font-black text-[7px] leading-none shrink-0 select-none">
                    <div className="border border-red-500/25 rounded-full w-full h-full flex items-center justify-center text-center">
                      OFFICIAL<br />STAMP
                    </div>
                  </div>
                </div>
              </div>

            </div>

            {/* Print trigger button */}
            <div className="shrink-0 flex gap-2">
              <button
                onClick={() => {
                  window.print();
                }}
                className="flex-1 bg-blue-950 hover:bg-blue-900 text-white font-bold py-2.5 rounded-xl transition-all shadow text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                ውጤት ወረቀቱን አትም (Print Report Card)
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
