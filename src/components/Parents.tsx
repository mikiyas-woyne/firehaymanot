/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  UserCheck,
  Plus,
  Search,
  Eye,
  Edit,
  Phone,
  Mail,
  X,
  Bookmark,
  GraduationCap
} from 'lucide-react';
import { Parent, Student, Class } from '../types';
import { LocalDB } from '../data';

interface ParentsProps {
  userRole: string;
}

export default function Parents({ userRole }: ParentsProps) {
  const [parents, setParents] = useState<Parent[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  
  // State variables for searching, editing, profile viewing
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedParent, setSelectedParent] = useState<Parent | null>(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);

  // Form State
  const [formData, setFormData] = useState<Partial<Parent>>({
    fullNameAmharic: '',
    fullNameEnglish: '',
    gender: 'ወንድ',
    phoneNumber: '',
    alternativePhone: '',
    email: '',
    occupation: '',
    workplace: '',
    homeAddress: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    linkedStudentIds: [],
    status: 'ንቁ' as any
  });

  useEffect(() => {
    const loadData = () => {
      setParents(LocalDB.getParents());
      setStudents(LocalDB.getStudents());
      setClasses(LocalDB.getClasses());
    };
    loadData();
    window.addEventListener('sms-db-sync', loadData);
    return () => window.removeEventListener('sms-db-sync', loadData);
  }, []);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.fullNameAmharic || !formData.phoneNumber) {
      alert('እባክዎ የወላጅን ሙሉ ስም እና ስልክ ቁጥር ያስገቡ።');
      return;
    }

    const parentsList = LocalDB.getParents();

    if (isEditMode && selectedParent) {
      const updated = parentsList.map((p) => {
        if (p.id === selectedParent.id) {
          return { ...p, ...formData } as Parent;
        }
        return p;
      });
      LocalDB.saveParents(updated);
      setParents(updated);
      LocalDB.addLog('u-1', 'admin', 'አስተዳዳሪ', 'የወላጅ መረጃን አስተካከለ', formData.fullNameAmharic);
    } else {
      const nextId = parentsList.length + 5001;
      const parentId = `SMS-PR-${nextId}`;
      const newParent: Parent = {
        ...(formData as Parent),
        id: `p-${Date.now()}`,
        parentId,
        status: 'ንቁ' as any,
        linkedStudentIds: formData.linkedStudentIds || []
      };

      const updated = [...parentsList, newParent];
      LocalDB.saveParents(updated);
      setParents(updated);
      LocalDB.addLog('u-1', 'admin', 'አስተዳዳሪ', 'አዲስ ወላጅ መዘገበ', newParent.fullNameAmharic);
    }

    setShowAddModal(false);
    alert('የወላጅ መረጃ በተሳካ ሁኔታ ተቀምጧል!');
  };

  // Filter parents list
  const filteredParents = parents.filter((p) => {
    return (
      p.fullNameAmharic.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.fullNameEnglish.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.phoneNumber.includes(searchQuery) ||
      p.parentId.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  return (
    <div className="space-y-6 font-sans text-slate-800">
      
      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h1 className="text-xl md:text-2xl font-black text-slate-800 tracking-tight flex items-center gap-2">
            <UserCheck className="w-7 h-7 text-blue-950" />
            ወላጆች እና አሳዳጊዎች (Parents & Guardians)
          </h1>
          <p className="text-xs text-slate-500">የተማሪ ወላጆችን ዝርዝር፣ ስልክ፣ የመኖሪያ አድራሻ እና ከልጆቻቸው ጋር የመቆራኘት መረጃዎች ማስተዳደሪያ</p>
        </div>

        {userRole !== 'ወላጅ' && userRole !== 'ተማሪ' && (
          <button
            onClick={() => {
              setFormData({
                fullNameAmharic: '',
                fullNameEnglish: '',
                gender: 'ወንድ',
                phoneNumber: '',
                alternativePhone: '',
                email: '',
                occupation: '',
                workplace: '',
                homeAddress: '',
                emergencyContactName: '',
                emergencyContactPhone: '',
                linkedStudentIds: [],
                status: 'ንቁ' as any
              });
              setIsEditMode(false);
              setShowAddModal(true);
            }}
            className="px-4 py-2 bg-blue-950 hover:bg-blue-900 text-amber-300 font-black rounded-xl text-xs flex items-center gap-1.5 shadow cursor-pointer"
          >
            <Plus className="w-4.5 h-4.5" />
            አዲስ ወላጅ መዝግብ
          </button>
        )}
      </div>

      {/* Directory filters */}
      <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm">
        <div className="relative">
          <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="በወላጅ ስም፣ መለያ ቁጥር፣ ወይም በስልክ ቁጥር ይፈልጉ..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-950 focus:bg-white transition-all"
          />
        </div>
      </div>

      {/* Parents list directory cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filteredParents.map((pr) => {
          const children = students.filter((s) => pr.linkedStudentIds.includes(s.id));
          return (
            <div
              key={pr.id}
              className="bg-white rounded-3xl border border-slate-150 p-5 shadow-sm space-y-4 hover:translate-y-[-2px] transition-transform duration-300"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex items-center justify-center shrink-0">
                    <UserCheck className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-slate-800 text-sm leading-tight">{pr.fullNameAmharic}</h3>
                    <p className="text-[10px] text-slate-400 font-bold">{pr.fullNameEnglish} • {pr.parentId}</p>
                  </div>
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => {
                      setSelectedParent(pr);
                      setShowProfileModal(true);
                    }}
                    className="p-1.5 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-lg cursor-pointer"
                    title="ወላጅ እይ"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  {userRole !== 'ወላጅ' && userRole !== 'ተማሪ' && (
                    <button
                      onClick={() => {
                        setSelectedParent(pr);
                        setFormData({ ...pr });
                        setIsEditMode(true);
                        setShowAddModal(true);
                      }}
                      className="p-1.5 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-lg cursor-pointer"
                      title="አስተካክል"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Linked children listing */}
              <div className="border-t border-slate-100 pt-3 space-y-2">
                <span className="text-[10px] text-slate-400 font-bold tracking-wider uppercase">የተቆራኙ ተማሪዎች (ልጆች)፦</span>
                <div className="flex flex-wrap gap-1.5">
                  {children.length > 0 ? (
                    children.map((child) => {
                      const cls = classes.find((c) => c.id === child.currentClassId);
                      return (
                        <div
                          key={child.id}
                          className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-50 border border-slate-150 rounded-xl text-[10px]"
                        >
                          <GraduationCap className="w-3.5 h-3.5 text-blue-900 shrink-0" />
                          <span className="font-bold text-slate-700">{child.fullNameAmharic}</span>
                          <span className="text-slate-400 font-semibold">•</span>
                          <span className="text-amber-800 font-medium">{cls?.name || 'ያልተመደበ'}</span>
                        </div>
                      );
                    })
                  ) : (
                    <span className="text-xs text-slate-400 italic">የተቆራኘ ተማሪ የለም</span>
                  )}
                </div>
              </div>

              {/* Contacts info footer */}
              <div className="text-[11px] grid grid-cols-2 gap-2 text-slate-500 pt-2 border-t border-slate-50">
                <span className="flex items-center gap-1 font-semibold">
                  📞 <span className="font-mono text-slate-700 font-bold">{pr.phoneNumber}</span>
                </span>
                <span className="truncate">
                  📍 <span className="text-slate-700 font-medium">{pr.homeAddress}</span>
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* MODAL: View Parent and child connection profile */}
      {showProfileModal && selectedParent && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl p-6 space-y-4 relative border-t-8 border-amber-400">
            <button onClick={() => setShowProfileModal(false)} className="absolute top-4 right-4 text-slate-400 hover:text-slate-700">
              <X className="w-6 h-6" />
            </button>

            <div className="text-center space-y-1 pb-3 border-b border-slate-100">
              <div className="mx-auto w-14 h-14 bg-amber-50 border border-amber-200 rounded-2xl flex items-center justify-center text-amber-900">
                <UserCheck className="w-8 h-8" />
              </div>
              <h2 className="text-base font-extrabold text-slate-800">{selectedParent.fullNameAmharic}</h2>
              <p className="text-xs text-slate-400 font-bold">{selectedParent.fullNameEnglish} • {selectedParent.parentId}</p>
            </div>

            <div className="text-xs space-y-2 text-slate-600">
              <p>• ስልክ ቁጥር፦ <strong className="text-slate-900 font-mono">{selectedParent.phoneNumber}</strong></p>
              <p>• አማራጭ ስልክ፦ <strong className="text-slate-900 font-mono">{selectedParent.alternativePhone || 'የለም'}</strong></p>
              <p>• ኢሜይል፦ <strong className="text-slate-900 font-mono">{selectedParent.email || 'የለም'}</strong></p>
              <p>• የስራ መስክ፦ <strong className="text-slate-900">{selectedParent.occupation || 'የለም'}</strong></p>
              <p>• የመኖሪያ አድራሻ፦ <strong className="text-slate-900">{selectedParent.homeAddress}</strong></p>
              <p>• የአደጋ ጊዜ ተጠሪ፦ <strong className="text-slate-900">{selectedParent.emergencyContactName} ({selectedParent.emergencyContactPhone})</strong></p>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Add/Edit Parent */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <form onSubmit={handleFormSubmit} className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="bg-gradient-to-r from-blue-950 to-blue-900 p-5 text-white flex items-center justify-between shrink-0">
              <h2 className="text-sm font-extrabold flex items-center gap-1.5">
                <UserCheck className="w-5 h-5 text-amber-400" />
                {isEditMode ? 'የወላጅ መረጃ ማስተካከያ' : 'አዲስ ወላጅ መመዝገቢያ'}
              </h2>
              <button type="button" onClick={() => setShowAddModal(false)} className="text-white">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1 space-y-4 text-xs text-slate-700">
              <div className="space-y-1">
                <label className="block font-semibold">ሙሉ ስም (አማርኛ) *</label>
                <input
                  type="text"
                  required
                  value={formData.fullNameAmharic || ''}
                  onChange={(e) => setFormData({ ...formData, fullNameAmharic: e.target.value })}
                  placeholder="ለምሳሌ: አቶ ካሳሁን ደበላ"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-800 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block font-semibold">ጾታ *</label>
                  <select
                    value={formData.gender || 'ወንድ'}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value as 'ወንድ' | 'ሴት' })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5"
                  >
                    <option value="ወንድ">ወንድ</option>
                    <option value="ሴት">ሴት</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block font-semibold">የአሳዳጊ ስልክ *</label>
                  <input
                    type="text"
                    required
                    value={formData.phoneNumber || ''}
                    onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                    placeholder="+251 9--"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-mono"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block font-semibold">የመኖሪያ አድራሻ *</label>
                <input
                  type="text"
                  required
                  value={formData.homeAddress || ''}
                  onChange={(e) => setFormData({ ...formData, homeAddress: e.target.value })}
                  placeholder="አድራሻ"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-800"
                />
              </div>

              <div className="space-y-1">
                <label className="block font-semibold">የተማሪዎች መቆራኛ (የተማሪዎች መለያ ቁጥር በኮማ በመለየት ያስገቡ) - አማራጭ</label>
                <input
                  type="text"
                  placeholder="SMS-ST-2001, SMS-ST-2002"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-mono text-slate-800"
                  onChange={(e) => {
                    const stIds = e.target.value.split(',').map((id) => id.trim());
                    // find students with these matching studentIds
                    const matched = students.filter((s) => stIds.includes(s.studentId)).map((s) => s.id);
                    setFormData({ ...formData, linkedStudentIds: matched });
                  }}
                />
              </div>
            </div>

            <div className="bg-slate-50 border-t border-slate-100 p-4 flex justify-end shrink-0 text-xs gap-2">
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

    </div>
  );
}
