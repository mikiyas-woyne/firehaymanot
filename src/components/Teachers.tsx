/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Users,
  Plus,
  Search,
  Eye,
  Edit,
  Trash2,
  Mail,
  Phone,
  BookOpen,
  Award,
  TrendingUp,
  X,
  CheckCircle2,
  AlertCircle,
  Upload
} from 'lucide-react';
import { Teacher, Class, AccountStatus } from '../types';
import { LocalDB } from '../data';
import { triggerToast } from './Toast';

interface TeachersProps {
  userRole: string;
}

export default function Teachers({ userRole }: TeachersProps) {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  
  // State variables for search, sort and modals
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedTeacher, setSelectedTeacher] = useState<Teacher | null>(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);

  // Form State
  const [formStep, setFormStep] = useState(1);
  const [formError, setFormError] = useState('');
  const [formData, setFormData] = useState<Partial<Teacher>>({
    fullNameAmharic: '',
    fullNameEnglish: '',
    gender: 'ወንድ',
    dateOfBirth: '',
    age: 30,
    phoneNumber: '',
    email: '',
    address: '',
    baptismalName: '',
    churchName: 'ደብረ ሰላም ቅዱስ እስጢፋኖስ ቤተ ክርስቲያን',
    educationLevel: 'ባችለር ዲግሪ',
    sundaySchoolExperienceYears: 5,
    spiritualServiceRole: 'ዲያቆን እና መሪ መምህር',
    assignedClassIds: [],
    status: AccountStatus.ACTIVE
  });

  useEffect(() => {
    const loadData = () => {
      setTeachers(LocalDB.getTeachers());
      setClasses(LocalDB.getClasses());
    };
    loadData();
    window.addEventListener('sms-db-sync', loadData);
    return () => window.removeEventListener('sms-db-sync', loadData);
  }, []);

  const handleArchiveTeacher = (id: string) => {
    if (window.confirm('እርግጠኛ ነዎት ይህንን መምህር ማገድ ወይም ማሰናበት ይፈልጋሉ?')) {
      const updated = teachers.map((t) => {
        if (t.id === id) {
          return { ...t, status: AccountStatus.SUSPENDED };
        }
        return t;
      });
      LocalDB.saveTeachers(updated);
      setTeachers(updated);
      LocalDB.addLog('u-1', 'admin', 'አስተዳዳሪ', 'መምህርን አገደ', id);
      alert('የመምህሩ ሁኔታ ተቀይሯል!');
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        triggerToast('የምስሉ መጠን ከ 2MB መብለጥ የለበትም!', 'error');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData({ ...formData, photo: reader.result as string });
        triggerToast('የመምህሩ ፎቶ በተሳካ ሁኔታ ተጭኗል!', 'success');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formStep < 3) {
      setFormStep(formStep + 1);
      return;
    }

    if (!formData.fullNameAmharic || !formData.fullNameEnglish || !formData.phoneNumber) {
      setFormError('እባክዎ ሁሉንም አስፈላጊ መረጃዎች ያስገቡ።');
      return;
    }

    const teacherList = LocalDB.getTeachers();

    if (isEditMode && selectedTeacher) {
      const updated = teacherList.map((t) => {
        if (t.id === selectedTeacher.id) {
          return { ...t, ...formData } as Teacher;
        }
        return t;
      });
      LocalDB.saveTeachers(updated);
      setTeachers(updated);
      LocalDB.addLog('u-1', 'admin', 'አስተዳዳሪ', 'የመምህር መረጃን አስተካከለ', formData.fullNameAmharic);
      triggerToast('የመምህር መረጃ በተሳካ ሁኔታ ተስተካክሏል!', 'success');
    } else {
      const nextId = teacherList.length + 1001;
      const teacherId = `SMS-TC-${nextId}`;
      const newTeacher: Teacher = {
        ...(formData as Teacher),
        id: `t-${Date.now()}`,
        teacherId,
        joiningDate: new Date().toISOString().split('T')[0],
        status: AccountStatus.ACTIVE,
        assignedClassIds: formData.assignedClassIds || []
      };

      const updated = [...teacherList, newTeacher];
      LocalDB.saveTeachers(updated);
      setTeachers(updated);
      LocalDB.addLog('u-1', 'admin', 'አስተዳዳሪ', 'አዲስ መምህር መዘገበ', newTeacher.fullNameAmharic);
      triggerToast(`መምህሩ በተሳካ ሁኔታ ተመዝግቧል። መለያ ቁጥሩ፦ ${teacherId}`, 'success');
    }

    setShowAddModal(false);
    setFormStep(1);
    setFormError('');
  };

  // Filter teachers list
  const filteredTeachers = teachers.filter((t) => {
    const matchSearch =
      t.fullNameAmharic.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.fullNameEnglish.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.teacherId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.phoneNumber.includes(searchQuery);

    const matchStatus = selectedStatus === 'all' || t.status === selectedStatus;
    return matchSearch && matchStatus;
  });

  return (
    <div className="space-y-6 font-sans text-slate-800">
      
      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h1 className="text-xl md:text-2xl font-black text-slate-800 tracking-tight flex items-center gap-2">
            <Users className="w-7 h-7 text-blue-950" />
            መምህራን (Sunday School Teachers)
          </h1>
          <p className="text-xs text-slate-500">በሰንበት ትምህርት ቤቱ የሚያስተምሩ መምህራንን መረጃ፣ ትምህርት ታሪክ እና ደረጃ መከታተያ</p>
        </div>

        {userRole !== 'ወላጅ' && userRole !== 'ተማሪ' && (
          <button
            onClick={() => {
              setFormData({
                fullNameAmharic: '',
                fullNameEnglish: '',
                gender: 'ወንድ',
                dateOfBirth: '',
                age: 30,
                phoneNumber: '',
                email: '',
                address: '',
                baptismalName: '',
                churchName: 'ደብረ ሰላም ቅዱስ እስጢፋኖስ ቤተ ክርስቲያን',
                educationLevel: 'ባችለር ዲግሪ',
                sundaySchoolExperienceYears: 5,
                spiritualServiceRole: 'ዲያቆን እና መሪ መምህር',
                assignedClassIds: [],
                status: AccountStatus.ACTIVE
              });
              setIsEditMode(false);
              setFormStep(1);
              setShowAddModal(true);
            }}
            className="px-4 py-2 bg-blue-950 hover:bg-blue-900 text-amber-300 font-black rounded-xl text-xs flex items-center gap-1.5 shadow cursor-pointer"
          >
            <Plus className="w-4.5 h-4.5" />
            አዲስ መምህር መዝግብ
          </button>
        )}
      </div>

      {/* Directory filters */}
      <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="relative md:col-span-2">
          <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="በስም፣ በመለያ ቁጥር፣ ወይም በስልክ ቁጥር ይፈልጉ..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-950 focus:bg-white transition-all"
          />
        </div>

        <select
          value={selectedStatus}
          onChange={(e) => setSelectedStatus(e.target.value)}
          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-700 focus:outline-none focus:border-blue-950 transition-all"
        >
          <option value="all">የአገልግሎት ሁኔታ (ሁሉም)</option>
          <option value="ንቁ">ንቁ</option>
          <option value="የታገደ">የታገደ</option>
        </select>
      </div>

      {/* Teachers Directory Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {filteredTeachers.map((tc) => {
          const assClsNames = classes.filter((c) => tc.assignedClassIds.includes(c.id)).map((c) => c.name);
          return (
            <div
              key={tc.id}
              className="bg-white rounded-3xl border border-slate-150 p-5 shadow-sm space-y-4 hover:translate-y-[-2px] transition-transform duration-300 flex flex-col justify-between"
            >
              <div className="space-y-4">
                {/* Photo and general name */}
                <div className="flex items-center gap-3">
                  <img
                    src={tc.photo || 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&q=80&w=200'}
                    alt={tc.fullNameAmharic}
                    className="w-14 h-14 rounded-2xl object-cover border border-slate-200"
                  />
                  <div>
                    <h3 className="font-extrabold text-slate-800 text-sm leading-tight">{tc.fullNameAmharic}</h3>
                    <p className="text-[10px] text-slate-400 font-bold">{tc.fullNameEnglish}</p>
                    <span className="text-[9px] text-blue-900 font-bold bg-blue-50 px-2 py-0.5 rounded mt-1 inline-block">
                      {tc.teacherId}
                    </span>
                  </div>
                </div>

                {/* Details and services */}
                <div className="text-xs space-y-2 border-t border-b border-slate-100 py-3 text-slate-600">
                  <p>• የክርስትና ስም፦ <strong className="text-slate-800">{tc.baptismalName}</strong></p>
                  <p>• ስልክ ቁጥር፦ <strong className="text-slate-800 font-mono">{tc.phoneNumber}</strong></p>
                  <p>• ትምህርት ደረጃ፦ <strong className="text-slate-800">{tc.educationLevel}</strong></p>
                  <p>
                    • ክፍል፦{' '}
                    <strong className="text-amber-800">
                      {assClsNames.length > 0 ? assClsNames.join('፣ ') : 'ክፍል አልተመደበም'}
                    </strong>
                  </p>
                </div>
              </div>

              {/* Card Footer Actions */}
              <div className="flex items-center justify-between text-xs pt-2">
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[9px] font-extrabold ${
                    tc.status === AccountStatus.ACTIVE ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
                  }`}
                >
                  {tc.status}
                </span>

                <div className="flex gap-1.5">
                  <button
                    onClick={() => {
                      setSelectedTeacher(tc);
                      setShowProfileModal(true);
                    }}
                    className="px-3 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-lg font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    እይ
                  </button>

                  {userRole !== 'ወላጅ' && userRole !== 'ተማሪ' && (
                    <>
                      <button
                        onClick={() => {
                          setSelectedTeacher(tc);
                          setFormData({ ...tc });
                          setIsEditMode(true);
                          setFormStep(1);
                          setShowAddModal(true);
                        }}
                        className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-700 rounded-lg font-bold flex items-center gap-1 cursor-pointer"
                        title="አስተካክል"
                      >
                        <Edit className="w-3.5 h-3.5" />
                        አስተካክል
                      </button>
                      <button
                        onClick={() => handleArchiveTeacher(tc.id)}
                        className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        አግድ
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* MODAL: View Teacher details profile */}
      {showProfileModal && selectedTeacher && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl p-6 space-y-4 relative border-t-8 border-blue-950">
            <button
              onClick={() => setShowProfileModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700"
            >
              <X className="w-6 h-6" />
            </button>

            <div className="text-center space-y-2 pb-4 border-b border-slate-100">
              <img
                src={selectedTeacher.photo || 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&q=80&w=200'}
                alt={selectedTeacher.fullNameAmharic}
                className="mx-auto w-20 h-20 rounded-2xl object-cover border-2 border-amber-400 shadow-md"
              />
              <h2 className="text-lg font-extrabold text-slate-800 leading-none">{selectedTeacher.fullNameAmharic}</h2>
              <p className="text-xs text-slate-400 font-bold">{selectedTeacher.fullNameEnglish} • {selectedTeacher.teacherId}</p>
              <span className="px-2.5 py-0.5 rounded text-[10px] font-black bg-green-50 text-green-700">
                {selectedTeacher.status}
              </span>
            </div>

            <div className="text-xs space-y-2.5 text-slate-700 leading-relaxed">
              <p>• የክርስትና ስም፦ <strong className="text-slate-900">{selectedTeacher.baptismalName} (ወልደ ያሬድ)</strong></p>
              <p>• ስልክ ቁጥር፦ <strong className="text-slate-900 font-mono">{selectedTeacher.phoneNumber}</strong></p>
              <p>• ኢሜይል፦ <strong className="text-slate-900 font-mono">{selectedTeacher.email}</strong></p>
              <p>• የመኖሪያ አድራሻ፦ <strong className="text-slate-900">{selectedTeacher.address}</strong></p>
              <p>• ሰንበት ት/ቤት የአገልግሎት ልምድ፦ <strong className="text-slate-900">{selectedTeacher.sundaySchoolExperienceYears} ዓመት</strong></p>
              <p>• መንፈሳዊ አገልግሎት ድርሻ፦ <strong className="text-amber-800 font-bold">{selectedTeacher.spiritualServiceRole}</strong></p>
              <p>• የተቀጠረበት / የተቀላቀለበት ቀን፦ <strong className="text-slate-900 font-mono">{selectedTeacher.joiningDate}</strong></p>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Multi-step registration Wizard (Add/Edit Teacher) */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <form onSubmit={handleFormSubmit} className="bg-white rounded-3xl w-full max-w-xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="bg-gradient-to-r from-blue-950 to-blue-900 p-5 text-white flex items-center justify-between shrink-0">
              <h2 className="text-sm font-extrabold flex items-center gap-1.5">
                <Users className="w-5 h-5 text-amber-400" />
                {isEditMode ? 'የመምህር መረጃ ማስተካከያ ፎርም' : 'አዲስ መምህር መመዝገቢያ ፎርም'}
              </h2>
              <button type="button" onClick={() => setShowAddModal(false)} className="text-white">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="bg-slate-50 border-b border-slate-100 px-6 py-3 flex justify-between items-center text-[10px] font-bold">
              <span>ደረጃ {formStep} (ከ3)</span>
              <span>{formStep === 1 ? 'ግል መረጃ' : formStep === 2 ? 'ቤተክርስቲያን ታሪክ' : 'አጠቃላይ ማረጋገጫ'}</span>
            </div>

            {formError && (
              <div className="mx-6 mt-4 p-3 bg-red-50 border border-red-150 text-red-600 rounded-xl text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4" />
                <span>{formError}</span>
              </div>
            )}

            <div className="p-6 overflow-y-auto flex-1 space-y-4 text-xs text-slate-700">
              {formStep === 1 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="block font-semibold">ሙሉ ስም (አማርኛ) *</label>
                      <input
                        type="text"
                        required
                        value={formData.fullNameAmharic || ''}
                        onChange={(e) => setFormData({ ...formData, fullNameAmharic: e.target.value })}
                        placeholder="ለምሳሌ: መምህር ገብረ ማርያም"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block font-semibold">ሙሉ ስም (እንግሊዝኛ) *</label>
                      <input
                        type="text"
                        required
                        value={formData.fullNameEnglish || ''}
                        onChange={(e) => setFormData({ ...formData, fullNameEnglish: e.target.value })}
                        placeholder="Full Name English"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="block font-semibold">ስልክ ቁጥር *</label>
                      <input
                        type="text"
                        required
                        value={formData.phoneNumber || ''}
                        onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                        placeholder="+251 9--"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:outline-none font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block font-semibold">የመኖሪያ አድራሻ *</label>
                      <input
                        type="text"
                        required
                        value={formData.address || ''}
                        onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                        placeholder="አድራሻ"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="block font-semibold">ቴሌግራም መለያ ስም (Telegram Username)</label>
                      <input
                        type="text"
                        value={formData.telegramUsername || ''}
                        onChange={(e) => setFormData({ ...formData, telegramUsername: e.target.value.replace('@', '') })}
                        placeholder="e.g. johndoe (ያለ @ ምልክት)"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:outline-none font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block font-semibold">የመምህር ፎቶግራፍ (Teacher Photo)</label>
                      <div className="flex items-center gap-3">
                        <img
                          src={formData.photo || 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&q=80&w=200'}
                          alt="preview"
                          className="w-10 h-10 rounded-xl object-cover border border-slate-200"
                        />
                        <label className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-250 rounded-xl cursor-pointer font-bold text-slate-600 transition-all text-[11px]">
                          <Upload className="w-3.5 h-3.5 text-slate-500" />
                          ፎቶ ምረጥ
                          <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                        </label>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {formStep === 2 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="block font-semibold">የክርስትና ስም *</label>
                      <input
                        type="text"
                        required
                        value={formData.baptismalName || ''}
                        onChange={(e) => setFormData({ ...formData, baptismalName: e.target.value })}
                        placeholder="ለምሳሌ: ወልደ ያሬድ"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block font-semibold">የእድገት / የክህነት ደረጃ *</label>
                      <select
                        value={formData.spiritualServiceRole || 'ዲያቆን እና መሪ መምህር'}
                        onChange={(e) => setFormData({ ...formData, spiritualServiceRole: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 focus:outline-none"
                      >
                        <option value="ዲያቆን እና መሪ መምህር">ዲያቆን</option>
                        <option value="ቀሲስ / ካህን">ቀሲስ (Priest)</option>
                        <option value="የዜማ መምህርት / መጋቢት">መምህርት (Sunday School Teacher)</option>
                        <option value="የዝማሬ እና የስነ-ጽሑፍ መሪ">የበጎ ፈቃደኞች መሪ</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {formStep === 3 && (
                <div className="space-y-4">
                  <div className="p-4 bg-green-50 border border-green-100 rounded-2xl flex items-start gap-2.5 text-xs">
                    <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0" />
                    <div>
                      <p className="font-extrabold text-green-900">ሁሉም መረጃዎች ዝግጁ ናቸው!</p>
                      <p className="text-green-700 mt-0.5">የመምህር መረጃ በትክክል ተሞልቷል። ምዝገባውን ለመጨረስ 'አስቀምጥ' የሚለውን ይጫኑ።</p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="bg-slate-50 border-t border-slate-100 p-4 flex justify-between shrink-0 text-xs">
              <button
                type="button"
                disabled={formStep === 1}
                onClick={() => setFormStep(formStep - 1)}
                className="px-4 py-2 bg-white border border-slate-200 text-slate-600 font-bold rounded-xl disabled:opacity-50 cursor-pointer"
              >
                ወደኋላ
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-blue-950 hover:bg-blue-900 text-amber-300 font-black rounded-xl cursor-pointer shadow"
              >
                {formStep === 3 ? 'መምህር መዝግብ' : 'ቀጣይ ደረጃ'}
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
}
