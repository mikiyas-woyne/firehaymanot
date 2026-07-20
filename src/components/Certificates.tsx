/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Award,
  Plus,
  Printer,
  Search,
  Trash2,
  X,
  CheckCircle2
} from 'lucide-react';
import { Student, Class } from '../types';
import { LocalDB } from '../data';

interface CertificatesProps {
  userRole: string;
}

interface GeneratedCertificate {
  id: string;
  studentAmharic: string;
  studentEnglish: string;
  classCompleted: string;
  dateGranted: string;
  serialNumber: string;
  blessingTextAmharic: string;
}

export default function Certificates({ userRole }: CertificatesProps) {
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [certificates, setCertificates] = useState<GeneratedCertificate[]>([]);

  // Modal & Form state
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedCert, setSelectedCert] = useState<GeneratedCertificate | null>(null);
  const [showTemplateModal, setShowTemplateModal] = useState(false);

  // Form input state
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [customBlessing, setCustomBlessing] = useState('በትምህርተ ሃይማኖት እና በክርስቲያናዊ ስነ-ምግባር የታነፀ');
  const [dateGranted, setDateGranted] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    const loadData = () => {
      setStudents(LocalDB.getStudents());
      setClasses(LocalDB.getClasses());

      // Pull previously created mock certificates or generate initial ones
      const stored = localStorage.getItem('sms_certificates');
      if (stored) {
        setCertificates(JSON.parse(stored));
      } else {
        const initial: GeneratedCertificate[] = [
          {
            id: 'cert-1',
            studentAmharic: 'ኪሩቤል ወልደ ያሬድ',
            studentEnglish: 'Kirubel Wolde Yared',
            classCompleted: 'ቅዱስ ያሬድ ክፍል (ከ7-10 ዓመት)',
            dateGranted: '2026-06-21',
            serialNumber: 'SMS-CERT-2026-001',
            blessingTextAmharic: 'በሰንበት ትምህርት ቤቱ የሰማያዊ ዝማሬ እና ቅዱሳት መጻሕፍት ትምህርት በጥሩ ውጤት ያጠናቀቀ'
          }
        ];
        localStorage.setItem('sms_certificates', JSON.stringify(initial));
        setCertificates(initial);
      }
    };

    loadData();
    window.addEventListener('sms-db-sync', loadData);
    return () => window.removeEventListener('sms-db-sync', loadData);
  }, []);

  const handleCreateCertificate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentId) {
      alert('እባክዎ መጀመሪያ ተማሪ ይምረጡ።');
      return;
    }

    const student = students.find((s) => s.id === selectedStudentId);
    if (!student) return;

    const cls = classes.find((c) => c.id === student.currentClassId);
    const serialNumber = `SMS-CERT-${new Date().getFullYear()}-${100 + certificates.length + 1}`;

    const newCert: GeneratedCertificate = {
      id: `cert-${Date.now()}`,
      studentAmharic: student.fullNameAmharic,
      studentEnglish: student.fullNameEnglish,
      classCompleted: cls?.name || 'አጠቃላይ ሰንበት ት/ቤት',
      dateGranted,
      serialNumber,
      blessingTextAmharic: customBlessing
    };

    const updated = [newCert, ...certificates];
    localStorage.setItem('sms_certificates', JSON.stringify(updated));
    setCertificates(updated);
    LocalDB.addLog('u-1', 'admin', 'አስተዳዳሪ', 'የምስክር ወረቀት አዘጋጀ ለተማሪ', student.fullNameAmharic);

    setShowAddModal(false);
    alert('የምስክር ወረቀቱ በተሳካ ሁኔታ ተፈጥሯል!');
  };

  const handleDeleteCert = (id: string) => {
    if (window.confirm('ይህንን የምስክር ወረቀት መሰረዝ ይፈልጋሉ?')) {
      const updated = certificates.filter((c) => c.id !== id);
      localStorage.setItem('sms_certificates', JSON.stringify(updated));
      setCertificates(updated);
      alert('የምስክር ወረቀቱ ተሰርዟል!');
    }
  };

  return (
    <div className="space-y-6 font-sans text-slate-800">
      
      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h1 className="text-xl md:text-2xl font-black text-slate-800 tracking-tight flex items-center gap-2">
            <Award className="w-7 h-7 text-blue-950" />
            የምስክር ወረቀቶች (Certificates Hub)
          </h1>
          <p className="text-xs text-slate-500">የትምህርት ዓመት ማጠናቀቂያ ማረጋገጫዎች፣ ልዩ ልዩ ሽልማቶች እና የምስክር ወረቀቶች ዝርዝር</p>
        </div>

        {userRole !== 'ወላጅ' && userRole !== 'ተማሪ' && (
          <button
            onClick={() => {
              setSelectedStudentId(students[0]?.id || '');
              setShowAddModal(true);
            }}
            className="px-4 py-2 bg-blue-950 hover:bg-blue-900 text-amber-300 font-black rounded-xl text-xs flex items-center gap-1.5 shadow cursor-pointer"
          >
            <Plus className="w-4.5 h-4.5" />
            አዲስ ምስክር ወረቀት አዘጋጅ
          </button>
        )}
      </div>

      {/* Directory of Generated Certificates */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50/50 border-b border-slate-100 text-slate-500 font-bold">
              <th className="py-3 px-4">የተማሪው ስም</th>
              <th className="py-3 px-4">ያጠናቀቀው ክፍል</th>
              <th className="py-3 px-4">የተሰጠበት ቀን</th>
              <th className="py-3 px-4">ሰሪያል ቁጥር (Serial)</th>
              <th className="py-3 px-4 text-right">ማተሚያ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {certificates.map((cert) => (
              <tr key={cert.id} className="hover:bg-slate-50/50">
                <td className="py-3 px-4 font-bold text-slate-800">{cert.studentAmharic}</td>
                <td className="py-3 px-4 text-slate-600 font-semibold">{cert.classCompleted}</td>
                <td className="py-3 px-4 font-mono">{cert.dateGranted}</td>
                <td className="py-3 px-4 font-mono font-bold text-blue-900">{cert.serialNumber}</td>
                <td className="py-3 px-4 text-right space-x-2">
                  <button
                    onClick={() => {
                      setSelectedCert(cert);
                      setShowTemplateModal(true);
                    }}
                    className="p-1.5 hover:bg-slate-100 text-slate-600 rounded-lg cursor-pointer"
                    title="ምስክር ወረቀት እይ"
                  >
                    <Printer className="w-4 h-4" />
                  </button>

                  {userRole !== 'ወላጅ' && userRole !== 'ተማሪ' && (
                    <button
                      onClick={() => handleDeleteCert(cert.id)}
                      className="p-1.5 hover:bg-slate-100 text-red-600 rounded-lg cursor-pointer"
                      title="ሰርዝ"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* MODAL 1: Create New Certificate Form */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <form onSubmit={handleCreateCertificate} className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden">
            <div className="bg-gradient-to-r from-blue-950 to-blue-900 p-5 text-white flex items-center justify-between shrink-0">
              <h2 className="text-sm font-extrabold flex items-center gap-1.5">
                <Award className="w-5 h-5 text-amber-400" />
                አዲስ የምስክር ወረቀት ማዘጋጃ ፎርም
              </h2>
              <button type="button" onClick={() => setShowAddModal(false)} className="text-white">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs text-slate-700">
              <div className="space-y-1">
                <label className="block font-semibold">ተማሪ ይምረጡ *</label>
                <select
                  value={selectedStudentId}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5"
                >
                  <option value="">-- ተማሪ ይምረጡ --</option>
                  {students.map((st) => (
                    <option key={st.id} value={st.id}>{st.fullNameAmharic} ({st.studentId})</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="block font-semibold">ልዩ የብቃት / የምስጋና መግለጫ (Blessing Text) *</label>
                <input
                  type="text"
                  required
                  value={customBlessing}
                  onChange={(e) => setCustomBlessing(e.target.value)}
                  placeholder="ለምሳሌ: በሰንበት ትምህርት ቤቱ የሰማያዊ ዝማሬ"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="block font-semibold">የተሰጠበት ዕለት *</label>
                <input
                  type="date"
                  required
                  value={dateGranted}
                  onChange={(e) => setDateGranted(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-mono"
                />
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
                ምስክር ወረቀት ፍጠር
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 2: Premium printable Golden-bordered Certificate design */}
      {showTemplateModal && selectedCert && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-3xl w-full max-w-3xl shadow-2xl p-6 relative flex flex-col max-h-[90vh]">
            <button
              onClick={() => setShowTemplateModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700"
            >
              <X className="w-6 h-6" />
            </button>

            {/* Template Card body */}
            <div id="certificate-print" className="p-8 border-[12px] border-double border-amber-500 rounded-2xl space-y-6 text-center bg-amber-50/10 relative overflow-hidden flex-1 overflow-y-auto my-4">
              
              {/* Seal watermark */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-[0.03]">
                <svg viewBox="0 0 100 100" className="w-96 h-96 text-blue-900">
                  <path d="M50 15 v55 M30 32 h40" stroke="currentColor" strokeWidth="8" />
                </svg>
              </div>

              {/* Orthodox Top Header */}
              <div className="space-y-1">
                <h3 className="text-sm font-extrabold text-blue-950 leading-none">ደብረ ሰላም ቅዱስ እስጢፋኖስ አብያተ ክርስቲያን</h3>
                <h4 className="text-xs font-bold text-amber-800">ፍሬ ሃይማኖት ሰንበት ትምህርት ቤት</h4>
                <div className="w-24 h-0.5 bg-gradient-to-r from-amber-500 via-amber-300 to-amber-500 mx-auto mt-2"></div>
              </div>

              <div className="py-4 space-y-3">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">CERTIFICATE OF COMPLETION</span>
                <h2 className="text-xl font-black text-blue-950">የማጠናቀቂያ የምስክር ወረቀት</h2>
              </div>

              <div className="space-y-4 text-xs leading-loose text-slate-700 max-w-lg mx-auto">
                <p>ይህ የምስክር ወረቀት ለተማሪ</p>
                <p className="text-base font-extrabold text-slate-900 underline decoration-amber-500 underline-offset-4">{selectedCert.studentAmharic}</p>
                <p className="text-[11px] text-slate-400 italic">This is proudly presented to {selectedCert.studentEnglish}</p>
                
                <p>
                  በ፪፲፲፰ የትምህርት ዘመን በሰንበት ትምህርት ቤቱ የተዘጋጀውን የ{' '}
                  <strong className="text-slate-900 font-extrabold">{selectedCert.classCompleted}</strong> ትምህርት በስኬት ስላጠናቀቀ ተሰጥቷል።
                </p>

                <p className="text-amber-800 font-extrabold italic text-[11px]">
                  «{selectedCert.blessingTextAmharic}»
                </p>
              </div>

              {/* Signatures footer with stamp seal */}
              <div className="pt-8 grid grid-cols-2 gap-6 max-w-md mx-auto">
                <div className="text-center space-y-1 border-t border-slate-200 pt-2 text-[10px]">
                  <p className="font-semibold text-slate-500">የሰንበት ት/ቤት መምህር</p>
                  <p className="font-bold text-slate-800">ያሬድ ተስፋዬ</p>
                </div>
                <div className="text-center space-y-1 border-t border-slate-200 pt-2 text-[10px] relative">
                  <p className="font-semibold text-slate-500">የሰንበት ት/ቤት ዋና ዳይሬክተር</p>
                  <p className="font-bold text-slate-800">ኪሩቤል ደጀኔ</p>
                  
                  {/* Decorative gold stamp */}
                  <div className="absolute right-4 -top-8 w-14 h-14 border-2 border-amber-500/30 rounded-full flex items-center justify-center p-0.5 text-amber-500/40 rotate-12 uppercase font-black text-[7px] leading-none select-none">
                    <div className="border border-amber-500/30 rounded-full w-full h-full flex items-center justify-center text-center">
                      OFFICIAL<br />SEAL
                    </div>
                  </div>
                </div>
              </div>

              {/* Serial & Dates */}
              <div className="pt-4 flex justify-between items-center text-[9px] text-slate-400 font-mono">
                <span>የተሰጠበት ቀን፦ {selectedCert.dateGranted}</span>
                <span>መለያ ቁጥር፦ {selectedCert.serialNumber}</span>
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
                የምስክር ወረቀቱን አትም (Print Certificate)
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
