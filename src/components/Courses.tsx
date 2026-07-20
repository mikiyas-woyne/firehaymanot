/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Plus,
  Search,
  Edit2,
  Trash2,
  BookMarked,
  Layers,
  User,
  School,
  X,
  FileText,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import { Course, Class, Teacher, UserRole } from '../types';
import { LocalDB } from '../data';

interface CoursesProps {
  userRole: string;
}

export default function Courses({ userRole }: CoursesProps) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClassId, setSelectedClassId] = useState('all');

  // Modals state
  const [showModal, setShowModal] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);

  // Form Data
  const [formData, setFormData] = useState<Partial<Course>>({
    code: '',
    name: '',
    description: '',
    chaptersCount: 5,
    classId: '',
    teacherId: '',
    textbookUrl: ''
  });

  const [formError, setFormError] = useState('');

  // Permission Checks
  const canManage = userRole === UserRole.SUPER_ADMIN || userRole === UserRole.ADMIN || userRole === UserRole.DIRECTOR;

  useEffect(() => {
    const loadData = () => {
      setCourses(LocalDB.getCourses());
      setClasses(LocalDB.getClasses());
      setTeachers(LocalDB.getTeachers());
    };

    loadData();
    window.addEventListener('sms-db-sync', loadData);
    return () => window.removeEventListener('sms-db-sync', loadData);
  }, []);

  const handleOpenAddModal = () => {
    setIsEditMode(false);
    setSelectedCourse(null);
    setFormData({
      code: `CRS-${100 + courses.length + 1}`,
      name: '',
      description: '',
      chaptersCount: 6,
      classId: classes[0]?.id || '',
      teacherId: teachers[0]?.id || '',
      textbookUrl: ''
    });
    setFormError('');
    setShowModal(true);
  };

  const handleOpenEditModal = (course: Course) => {
    setIsEditMode(true);
    setSelectedCourse(course);
    setFormData({ ...course });
    setFormError('');
    setShowModal(true);
  };

  const handleDeleteCourse = (id: string) => {
    if (window.confirm('እርግጠኛ ነዎት ይህንን የትምህርት ኮርስ መሰረዝ ይፈልጋሉ?')) {
      const updated = courses.filter((c) => c.id !== id);
      LocalDB.saveCourses(updated);
      setCourses(updated);
      LocalDB.addLog('u-1', 'admin', 'አስተዳዳሪ', 'የትምህርት ኮርስ ሰረዘ', id);
      alert('ኮርሱ በተሳካ ሁኔታ ተሰርዟል!');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!formData.code || !formData.name || !formData.description || !formData.classId) {
      setFormError('እባክዎ ሁሉንም አስገዳጅ መረጃዎች በትክክል ያስገቡ።');
      return;
    }

    if (isEditMode && selectedCourse) {
      const updated = courses.map((c) => {
        if (c.id === selectedCourse.id) {
          return { ...(formData as Course) };
        }
        return c;
      });
      LocalDB.saveCourses(updated);
      setCourses(updated);
      LocalDB.addLog('u-1', 'admin', 'አስተዳዳሪ', 'የትምህርት ኮርስ መረጃ አሻሻለ', formData.name);
      alert('የትምህርት ኮርስ መረጃ በተሳካ ሁኔታ ተሻሽሏል!');
    } else {
      const newCourse: Course = {
        ...(formData as Course),
        id: `crs-${Date.now()}`
      };
      const updated = [...courses, newCourse];
      LocalDB.saveCourses(updated);
      setCourses(updated);
      LocalDB.addLog('u-1', 'admin', 'አስተዳዳሪ', 'አዲስ የትምህርት ኮርስ መዘገበ', newCourse.name);
      alert('አዲስ የትምህርት ኮርስ በተሳካ ሁኔታ ተመዝግቧል!');
    }

    setShowModal(false);
  };

  // Filtered list
  const filteredCourses = courses.filter((c) => {
    const matchesSearch = c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.description.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesClass = selectedClassId === 'all' || c.classId === selectedClassId;

    return matchesSearch && matchesClass;
  });

  return (
    <div className="space-y-6 font-sans text-slate-800">
      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h1 className="text-xl md:text-2xl font-black text-slate-800 tracking-tight flex items-center gap-2">
            <BookOpen className="w-7 h-7 text-blue-950" />
            የትምህርት ኮርሶች አስተዳደር (Sunday School Curriculum)
          </h1>
          <p className="text-xs text-slate-500">በሰንበት ትምህርት ቤቱ ለተለያዩ ክፍሎች የሚሰጡ የመጽሐፍ ቅዱስ፣ የስነ-ምግባር፣ የታሪክ እና የዶግማ ትምህርቶች (Curriculums) ዝርዝር</p>
        </div>

        {canManage && (
          <button
            onClick={handleOpenAddModal}
            className="px-4 py-2.5 bg-blue-950 hover:bg-blue-900 text-amber-300 font-extrabold rounded-xl text-xs flex items-center gap-1.5 shadow cursor-pointer transition-all active:scale-95 shrink-0"
          >
            <Plus className="w-4.5 h-4.5" />
            አዲስ ኮርስ መዝግብ
          </button>
        )}
      </div>

      {/* Search & Filter bar */}
      <div className="bg-white rounded-3xl p-4 border border-slate-150 shadow-xs flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="w-full md:max-w-md relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ኮርሶችን በስም፣ መለያ ቁጥር ወይም መግለጫ ይፈልጉ..."
            className="w-full bg-slate-50 border border-slate-200 rounded-2xl pl-10 pr-4 py-2.5 text-xs focus:outline-none focus:border-blue-950 focus:bg-white text-slate-800"
          />
        </div>

        <div className="w-full md:w-auto flex items-center gap-2 text-xs font-bold">
          <span className="text-slate-400 shrink-0">በክፍል ማጣሪያ፦</span>
          <select
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 focus:outline-none focus:bg-white cursor-pointer"
          >
            <option value="all">ሁሉንም ክፍሎች</option>
            {classes.map((cls) => (
              <option key={cls.id} value={cls.id}>{cls.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Grid List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredCourses.map((course) => {
          const courseClass = classes.find((c) => c.id === course.classId);
          const courseTeacher = teachers.find((t) => t.id === course.teacherId);

          return (
            <div
              key={course.id}
              className="bg-white rounded-3xl p-5 border border-slate-150 hover:shadow transition-all space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black bg-blue-50 text-blue-900 border border-blue-100 px-2.5 py-0.5 rounded-full font-mono">
                    {course.code}
                  </span>
                  <span className="text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-100 px-2.5 py-0.5 rounded-full">
                    {course.chaptersCount} ምዕራፎች
                  </span>
                </div>

                <div>
                  <h3 className="font-extrabold text-slate-800 text-sm leading-snug">{course.name}</h3>
                  <p className="text-xs text-slate-500 leading-relaxed mt-1.5 line-clamp-3">{course.description}</p>
                </div>
              </div>

              <div className="space-y-3 border-t border-slate-100 pt-3">
                <div className="grid grid-cols-2 gap-2 text-[10px] font-bold">
                  <div className="bg-slate-50 p-2 rounded-xl flex items-center gap-1.5">
                    <School className="w-3.5 h-3.5 text-blue-900" />
                    <div className="min-w-0">
                      <span className="block text-slate-400 text-[8px]">ክፍል</span>
                      <span className="text-slate-700 truncate block">{courseClass?.name || 'ያልተመደበ'}</span>
                    </div>
                  </div>

                  <div className="bg-slate-50 p-2 rounded-xl flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-amber-600" />
                    <div className="min-w-0">
                      <span className="block text-slate-400 text-[8px]">መምህር</span>
                      <span className="text-slate-700 truncate block">{courseTeacher?.fullNameAmharic || 'ያልተመደበ'}</span>
                    </div>
                  </div>
                </div>

                {canManage && (
                  <div className="flex gap-2 pt-1 justify-end">
                    <button
                      type="button"
                      onClick={() => handleOpenEditModal(course)}
                      className="p-2 text-slate-500 hover:text-blue-900 hover:bg-slate-50 border border-slate-100 rounded-lg cursor-pointer"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCourse(course.id)}
                      className="p-2 text-slate-500 hover:text-red-600 hover:bg-slate-50 border border-slate-100 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {filteredCourses.length === 0 && (
          <div className="col-span-full bg-white rounded-3xl p-12 text-center border border-slate-150 space-y-3 shadow-xs">
            <BookMarked className="w-12 h-12 text-slate-300 mx-auto" />
            <p className="text-slate-400 text-xs font-bold italic">ምንም የተመዘገበ ኮርስ አልተገኘም።</p>
          </div>
        )}
      </div>

      {/* COURSE DIALOG MODAL */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <form onSubmit={handleSubmit} className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden flex flex-col">
            <div className="bg-gradient-to-r from-blue-950 to-blue-900 p-5 text-white flex items-center justify-between shrink-0">
              <h2 className="text-sm font-extrabold flex items-center gap-1.5">
                <BookOpen className="w-5 h-5 text-amber-400" />
                {isEditMode ? 'የትምህርት ኮርስ መረጃ ማስተካከያ' : 'አዲስ የትምህርት ኮርስ መመዝገቢያ ፎርም'}
              </h2>
              <button type="button" onClick={() => setShowModal(false)} className="text-white hover:opacity-80">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs text-slate-700 overflow-y-auto max-h-[70vh]">
              {formError && (
                <div className="bg-red-50 border border-red-200 text-red-700 p-3.5 rounded-xl font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block font-semibold">የኮርስ መለያ (Code) *</label>
                  <input
                    type="text"
                    required
                    value={formData.code || ''}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                    placeholder="CRS-101"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-800 font-mono focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block font-semibold">የምዕራፎች ብዛት (Chapters) *</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={formData.chaptersCount || 5}
                    onChange={(e) => setFormData({ ...formData, chaptersCount: parseInt(e.target.value) || 1 })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-800 font-mono focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block font-semibold">የትምህርት ኮርስ ስም *</label>
                <input
                  type="text"
                  required
                  value={formData.name || ''}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="ለምሳሌ: ነገረ ሃይማኖት"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-800 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block font-semibold">ለየትኛው ክፍል *</label>
                  <select
                    required
                    value={formData.classId || ''}
                    onChange={(e) => setFormData({ ...formData, classId: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-800"
                  >
                    <option value="">ክፍል ይምረጡ</option>
                    {classes.map((cls) => (
                      <option key={cls.id} value={cls.id}>{cls.name}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block font-semibold">አስተማሪ መምህር *</label>
                  <select
                    required
                    value={formData.teacherId || ''}
                    onChange={(e) => setFormData({ ...formData, teacherId: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-800"
                  >
                    <option value="">መምህር ይምረጡ</option>
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>{t.fullNameAmharic}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block font-semibold">የትምህርቱ ማጠቃለያ መግለጫ *</label>
                <textarea
                  required
                  rows={4}
                  value={formData.description || ''}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="የትምህርቱን ይዘት ወይም ማጠቃለያ እዚህ ይጻፉ..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:outline-none"
                ></textarea>
              </div>
            </div>

            <div className="bg-slate-50 border-t border-slate-100 p-4 flex justify-end gap-2 text-xs">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-4 py-2 bg-white border border-slate-200 text-slate-600 font-bold rounded-xl cursor-pointer"
              >
                ይቅር
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-blue-950 hover:bg-blue-900 text-amber-300 font-extrabold rounded-xl shadow cursor-pointer"
              >
                {isEditMode ? 'መረጃ አሻሽል' : 'ኮርስ መዝግብ'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
