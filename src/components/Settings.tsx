/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Sliders,
  Database,
  ShieldAlert,
  Save,
  Trash2,
  Download,
  Upload,
  UserCheck,
  Key,
  Users,
  Search,
  Filter,
  BarChart3,
  GraduationCap,
  Award,
  Layers,
  History,
  CheckCircle2,
  Lock,
  LockKeyhole,
  X,
  AlertCircle
} from 'lucide-react';
import { AppSettings, AuditLog, Student, Teacher, User, UserRole, Class } from '../types';
import { LocalDB } from '../data';

interface SettingsProps {
  user: User;
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export default function Settings({ user, activeTab, setActiveTab }: SettingsProps) {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);

  // Local state for credentials manager
  const [credSearch, setCredSearch] = useState('');
  const [credRoleFilter, setCredRoleFilter] = useState<'all' | 'teacher' | 'student'>('all');
  const [showCredModal, setShowCredModal] = useState(false);
  const [credTargetUser, setCredTargetUser] = useState<{ id: string; role: 'student' | 'teacher'; fullName: string; username?: string; password?: string } | null>(null);
  
  // Credentials Form
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [credError, setCredError] = useState('');

  // Settings page feedback state
  const [isSaved, setIsSaved] = useState(false);

  // Load database
  useEffect(() => {
    setSettings(LocalDB.getSettings());
    setAuditLogs(LocalDB.getLogs());
    setStudents(LocalDB.getStudents());
    setTeachers(LocalDB.getTeachers());
    setClasses(LocalDB.getClasses());
  }, [activeTab]);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;

    LocalDB.saveSettings(settings);
    LocalDB.addLog(user.id, user.username, user.role, 'የስርዓቱን አጠቃላይ ቅንጅቶች ቀየረ');
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3000);
    alert('የስርዓቱ መቆጣጠሪያ ቅንጅቶች በተሳካ ሁኔታ ተቀምጠዋል!');
  };

  const handleExportBackup = () => {
    const backupObj: Record<string, string> = {};
    Object.keys(localStorage).forEach((key) => {
      backupObj[key] = localStorage.getItem(key) || '';
    });
    
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backupObj));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `FruitOfFaith_SundaySchool_Backup_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    
    LocalDB.addLog(user.id, user.username, user.role, 'የውሂብ ጎታውን ኮፒ (Backup) አወረደ');
    alert('የውሂብ ጎታው ኮፒ (JSON) ማውረድ በተሳካ ሁኔታ ተከናውኗል!');
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    if (e.target.files && e.target.files[0]) {
      fileReader.readAsText(e.target.files[0], "UTF-8");
      fileReader.onload = (event) => {
        try {
          const parsed = JSON.parse(event.target?.result as string);
          Object.keys(parsed).forEach((key) => {
            localStorage.setItem(key, parsed[key]);
          });
          LocalDB.addLog(user.id, user.username, user.role, 'የውሂብ ጎታውን ኮፒ ወደ ስርዓቱ መለሰ (Restore)');
          alert('የውሂብ ጎታው በተሳካ ሁኔታ ወደ ቀደመው ይዘት ተመልሷል! እባክዎ ገጹን እንደገና ይጫኑት።');
          window.location.reload();
        } catch (err) {
          alert('የውሂብ ጎታውን ኮፒ መመለስ አልተቻለም። እባክዎ ትክክለኛ የJSON ፋይል መሆኑን ያረጋግጡ።');
        }
      };
    }
  };

  const handleClearAuditLogs = () => {
    if (window.confirm('ሁሉንም የስርዓት ደህንነት መዛግብት (Audit Logs) ማጥፋት ይፈልጋሉ?')) {
      LocalDB.saveLogs([]);
      setAuditLogs([]);
      LocalDB.addLog(user.id, user.username, user.role, 'የደህንነት መዛግብትን በሙሉ አጠፋ');
      alert('የደህንነት መዛግብት በተሳካ ሁኔታ ተደምስሰዋል!');
    }
  };

  // User credentials assign handling
  const handleOpenCredModal = (target: { id: string; role: 'student' | 'teacher'; fullName: string; username?: string; password?: string }) => {
    setCredTargetUser(target);
    setNewUsername(target.username || '');
    setNewPassword(target.password || '');
    setCredError('');
    setShowCredModal(true);
  };

  const handleSaveCredentials = (e: React.FormEvent) => {
    e.preventDefault();
    setCredError('');

    if (!newUsername.trim() || !newPassword.trim()) {
      setCredError('የተጠቃሚ ስም እና የይለፍ ቃል ማስገባት ግዴታ ነው።');
      return;
    }

    if (newPassword.length < 4) {
      setCredError('የይለፍ ቃል ቢያንስ 4 ቁምፊዎች መሆን አለበት።');
      return;
    }

    if (!credTargetUser) return;

    // Check if username is taken in other system users
    const allUsers = LocalDB.getUsers();
    const isTakenInAdmins = allUsers.some(u => u.username.toLowerCase() === newUsername.trim().toLowerCase() && u.id !== credTargetUser.id);
    const isTakenInStudents = students.some(s => s.username?.toLowerCase() === newUsername.trim().toLowerCase() && s.id !== credTargetUser.id);
    const isTakenInTeachers = teachers.some(t => t.username?.toLowerCase() === newUsername.trim().toLowerCase() && t.id !== credTargetUser.id);

    if (isTakenInAdmins || isTakenInStudents || isTakenInTeachers) {
      setCredError('ይህ የተጠቃሚ ስም በሌላ ተጠቃሚ ተይዟል። እባክዎ ሌላ ይሞክሩ።');
      return;
    }

    if (credTargetUser.role === 'student') {
      const updated = students.map(s => {
        if (s.id === credTargetUser.id) {
          return { ...s, username: newUsername.trim(), password: newPassword.trim() };
        }
        return s;
      });
      LocalDB.saveStudents(updated);
      setStudents(updated);
      LocalDB.addLog(user.id, user.username, user.role, `ለተማሪ መግቢያ መለያ ሰጠ/ቀየረ`, credTargetUser.fullName);
    } else {
      const updated = teachers.map(t => {
        if (t.id === credTargetUser.id) {
          return { ...t, username: newUsername.trim(), password: newPassword.trim() };
        }
        return t;
      });
      LocalDB.saveTeachers(updated);
      setTeachers(updated);
      LocalDB.addLog(user.id, user.username, user.role, `ለአስተማሪ መግቢያ መለያ ሰጠ/ቀየረ`, credTargetUser.fullName);
    }

    setShowCredModal(false);
    alert(`${credTargetUser.fullName} መለያ በተሳካ ሁኔታ ተዘጋጅቷል!`);
  };

  // Compile visual report metrics dynamically
  // 1. Gender breakdown
  const boysCount = students.filter(s => s.gender === 'ወንድ').length;
  const girlsCount = students.filter(s => s.gender === 'ሴት').length;
  const totalStudentsCount = students.length || 1;
  const boysPercent = Math.round((boysCount / totalStudentsCount) * 100);
  const girlsPercent = 100 - boysPercent;

  // 2. Class enrolment metrics
  const classStats = classes.map(cls => {
    const count = students.filter(s => s.currentClassId === cls.id).length;
    return { name: cls.name, count };
  });
  const maxEnrolment = Math.max(...classStats.map(c => c.count), 1);

  // 3. Age groups
  const age7_10 = students.filter(s => s.age >= 7 && s.age <= 10).length;
  const age11_14 = students.filter(s => s.age >= 11 && s.age <= 14).length;
  const age15_18 = students.filter(s => s.age >= 15 && s.age <= 18).length;
  const ageMax = Math.max(age7_10, age11_14, age15_18, 1);

  // 4. Attendance overview ratios
  const attendanceRecords = LocalDB.getAttendance();
  let presentTotal = 0;
  let absentTotal = 0;
  let excusedTotal = 0;
  let lateTotal = 0;

  attendanceRecords.forEach(record => {
    record.records.forEach(r => {
      if (r.status === 'ተገኝቷል' || r.status === 'በቅዳሴ ላይ') presentTotal++;
      else if (r.status === 'አልተገኘም') absentTotal++;
      else if (r.status === 'ፈቃድ አለው') excusedTotal++;
      else if (r.status === 'ዘግይቷል') lateTotal++;
    });
  });
  const attendanceSum = (presentTotal + absentTotal + excusedTotal + lateTotal) || 1;

  if (!settings) {
    return <div className="p-6 text-center text-xs text-slate-500 font-sans">በመጫን ላይ...</div>;
  }

  // Define credential listings (Teachers + Students merged list)
  const combinedCredentialsList: { id: string; role: 'student' | 'teacher'; fullName: string; idCode: string; username?: string; password?: string; info: string }[] = [];
  
  if (credRoleFilter === 'all' || credRoleFilter === 'teacher') {
    teachers.forEach(t => {
      combinedCredentialsList.push({
        id: t.id,
        role: 'teacher',
        fullName: t.fullNameAmharic,
        idCode: t.teacherId,
        username: t.username,
        password: t.password,
        info: `አስተማሪ`
      });
    });
  }

  if (credRoleFilter === 'all' || credRoleFilter === 'student') {
    students.forEach(s => {
      const clsName = classes.find(c => c.id === s.currentClassId)?.name || 'ክፍል የለም';
      combinedCredentialsList.push({
        id: s.id,
        role: 'student',
        fullName: s.fullNameAmharic,
        idCode: s.studentId,
        username: s.username,
        password: s.password,
        info: `ተማሪ - ${clsName}`
      });
    });
  }

  const filteredCreds = combinedCredentialsList.filter(item => 
    item.fullName.toLowerCase().includes(credSearch.toLowerCase()) ||
    item.idCode.toLowerCase().includes(credSearch.toLowerCase()) ||
    (item.username && item.username.toLowerCase().includes(credSearch.toLowerCase()))
  );

  return (
    <div className="space-y-6 font-sans text-slate-800">
      
      {/* Header section with active tabs inside Settings component */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h1 className="text-xl md:text-2xl font-black text-slate-800 tracking-tight flex items-center gap-2">
            <Sliders className="w-7 h-7 text-blue-950" />
            የስርዓት አስተዳደር ማዕከል
          </h1>
          <p className="text-xs text-slate-500">የሰንበት ትምህርት ቤቱን መረጃዎች፣ የመግቢያ መለያዎች፣ ሪፖርቶች፣ ታሪኮች እና የውሂብ መቆጠቢያዎች የሚቆጣጠሩበት ዋና ሰሌዳ</p>
        </div>
      </div>

      {/* Internal Navigation Tabs aligned with Sidebar */}
      <div className="flex flex-wrap gap-2 border-b border-slate-150 pb-2">
        <button
          onClick={() => setActiveTab('settings')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
            activeTab === 'settings'
              ? 'bg-blue-950 text-white shadow'
              : 'bg-white hover:bg-slate-50 text-slate-600 border border-slate-200'
          }`}
        >
          <Sliders className="w-4 h-4" />
          አጠቃላይ ቅንብሮች
        </button>

        <button
          onClick={() => setActiveTab('reports')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
            activeTab === 'reports'
              ? 'bg-blue-950 text-white shadow'
              : 'bg-white hover:bg-slate-50 text-slate-600 border border-slate-200'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          አጠቃላይ ሪፖርቶች እና ግራፎች
        </button>

        {user.role === UserRole.SUPER_ADMIN && (
          <button
            onClick={() => setActiveTab('logs')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
              activeTab === 'logs'
                ? 'bg-blue-950 text-white shadow'
                : 'bg-white hover:bg-slate-50 text-slate-600 border border-slate-200'
            }`}
          >
            <History className="w-4 h-4" />
            የእንቅስቃሴ መዛግብት (History)
          </button>
        )}

        <button
          onClick={() => setActiveTab('backup')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
            activeTab === 'backup'
              ? 'bg-blue-950 text-white shadow'
              : 'bg-white hover:bg-slate-50 text-slate-600 border border-slate-200'
          }`}
        >
          <Database className="w-4 h-4" />
          ባክአፕ (Backup & Restore)
        </button>
      </div>

      {/* CONTENT AREA BASED ON ACTIVETAB */}
      {activeTab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Main system config form */}
          <div className="lg:col-span-2 space-y-6">
            <form onSubmit={handleSaveSettings} className="bg-white rounded-3xl p-5 border border-slate-150 shadow-sm space-y-4">
              <h2 className="text-sm font-extrabold text-blue-950 flex items-center gap-2 border-b border-slate-50 pb-2">
                <Sliders className="w-4.5 h-4.5" />
                የሰንበት ትምህርት ቤት አጠቃላይ መረጃዎች
              </h2>

              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="block font-semibold text-slate-700">የሰንበት ትምህርት ቤት ስም *</label>
                    <input
                      type="text"
                      required
                      value={settings.schoolNameAmharic || settings.applicationName || 'ፍሬ ሃይማኖት ሰንበት ትምህርት ቤት'}
                      onChange={(e) => setSettings({ 
                        ...settings, 
                        schoolNameAmharic: e.target.value,
                        applicationName: e.target.value
                      })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-800 focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block font-semibold text-slate-700">School Name (English) *</label>
                    <input
                      type="text"
                      required
                      value={settings.schoolNameEnglish || settings.churchName || 'Fruit of Faith Sunday School'}
                      onChange={(e) => setSettings({ 
                        ...settings, 
                        schoolNameEnglish: e.target.value,
                        churchName: e.target.value
                      })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-800 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="block font-semibold text-slate-700">አሁን ያለበት የትምህርት ዘመን *</label>
                    <input
                      type="text"
                      required
                      value={settings.currentAcademicYear || '2018 ዓ.ም'}
                      onChange={(e) => setSettings({ ...settings, currentAcademicYear: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-800 focus:outline-none font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block font-semibold text-slate-700">የስርዓቱ ዋና የስልክ መስመር *</label>
                    <input
                      type="text"
                      required
                      value={settings.schoolPhoneNumber || settings.phoneNumber || '+251 11 551 1234'}
                      onChange={(e) => setSettings({ 
                        ...settings, 
                        schoolPhoneNumber: e.target.value,
                        phoneNumber: e.target.value
                      })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-800 focus:outline-none font-mono"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block font-semibold text-slate-700">የቤተክርስቲያኑ አድራሻ *</label>
                  <input
                    type="text"
                    required
                    value={settings.schoolAddress || settings.churchAddress || 'አዲስ አበባ፣ ኢትዮጵያ'}
                    onChange={(e) => setSettings({ 
                      ...settings, 
                      schoolAddress: e.target.value,
                      churchAddress: e.target.value
                    })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-800 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2 border-t border-slate-50">
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-950 hover:bg-blue-900 text-amber-300 font-extrabold rounded-xl shadow cursor-pointer text-xs flex items-center gap-1.5"
                >
                  <Save className="w-4 h-4" />
                  ቅንጅቶች አስቀምጥ
                </button>
              </div>
            </form>

            {/* SUPERADMIN SPECIFIC: Set Username/Password for Teachers and Students */}
            {(user.role === UserRole.SUPER_ADMIN || user.role === UserRole.ADMIN) && (
              <div className="bg-white rounded-3xl p-5 border border-slate-150 shadow-sm space-y-4">
                <div className="border-b border-slate-100 pb-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h2 className="text-sm font-extrabold text-blue-950 flex items-center gap-2">
                    <LockKeyhole className="w-4.5 h-4.5 text-amber-500" />
                    የተማሪዎች እና የመምህራን መግቢያ መለያ መቆጣጠሪያ (Credentials Manager)
                  </h2>
                  
                  <div className="flex items-center gap-2 text-[10px]">
                    <select
                      value={credRoleFilter}
                      onChange={(e) => setCredRoleFilter(e.target.value as any)}
                      className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 font-bold cursor-pointer"
                    >
                      <option value="all">ሁሉንም ተጠቃሚዎች</option>
                      <option value="teacher">መምህራን ብቻ</option>
                      <option value="student">ተማሪዎች ብቻ</option>
                    </select>
                  </div>
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={credSearch}
                    onChange={(e) => setCredSearch(e.target.value)}
                    placeholder="ተጠቃሚዎችን በስም፣ መለያ ቁጥር ወይም አካውንት ይፈልጉ..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8.5 pr-4 py-2 text-xs focus:outline-none"
                  />
                </div>

                <div className="overflow-x-auto border border-slate-100 rounded-2xl">
                  <table className="w-full text-left border-collapse text-[11px]">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-100 font-bold text-slate-500">
                        <th className="p-3">ተጠቃሚ ስም (FullName)</th>
                        <th className="p-3">ሚና (Role)</th>
                        <th className="p-3">ስርዓት መለያ (ID)</th>
                        <th className="p-3 font-mono">መግቢያ አካውንት (Username)</th>
                        <th className="p-3 font-mono">የይለፍ ቃል (Password)</th>
                        <th className="p-3 text-right">ድርጊት (Actions)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {filteredCreds.slice(0, 8).map((item) => (
                        <tr key={item.id} className="hover:bg-slate-50/50">
                          <td className="p-3 font-extrabold text-slate-800">{item.fullName}</td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-black ${
                              item.role === 'teacher' ? 'bg-purple-50 text-purple-700' : 'bg-blue-50 text-blue-700'
                            }`}>
                              {item.info}
                            </span>
                          </td>
                          <td className="p-3 font-mono text-slate-500">{item.idCode}</td>
                          <td className="p-3 font-mono font-bold text-slate-700">{item.username || <span className="text-red-500 italic">አልተሰጠም</span>}</td>
                          <td className="p-3 font-mono text-slate-600">{item.password ? '•••••' : <span className="text-slate-300">ባዶ</span>}</td>
                          <td className="p-3 text-right">
                            <button
                              onClick={() => handleOpenCredModal(item)}
                              className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-900 font-bold rounded-lg flex items-center gap-1 ml-auto cursor-pointer text-[10px]"
                            >
                              <Key className="w-3 h-3 text-amber-500" />
                              መለያ ስጥ / ቀይር
                            </button>
                          </td>
                        </tr>
                      ))}
                      {filteredCreds.length === 0 && (
                        <tr>
                          <td colSpan={6} className="p-8 text-center text-slate-400 italic">ምንም ተጠቃሚ አልተገኘም።</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
                {filteredCreds.length > 8 && (
                  <p className="text-[10px] text-slate-400 text-center italic">ከተገኙት {filteredCreds.length} ተጠቃሚዎች የመጀመሪያዎቹ 8 ታይተዋል፤ በስም ፈልገው ያጥቡት።</p>
                )}
              </div>
            )}
          </div>

          {/* Quick Help Column */}
          <div className="bg-gradient-to-br from-blue-950 to-blue-900 text-amber-100 rounded-3xl p-5 shadow space-y-4 text-xs h-fit">
            <h2 className="text-sm font-extrabold text-white flex items-center gap-1.5 border-b border-white/10 pb-2">
              <Lock className="w-4.5 h-4.5 text-amber-400" />
              የመለያ መመሪያ ማስታወሻ
            </h2>
            <p className="leading-relaxed opacity-90">
              ለተማሪዎችና መምህራን የተለየ ተጠቃሚ ስምና የይለፍ ቃል በመስጠት የየራሳቸውን የመግቢያ መለያ እንዲያገኙ ማድረግ ይችላሉ።
            </p>
            <div className="space-y-2 font-bold bg-white/5 p-3 rounded-2xl border border-white/10 text-[11px]">
              <p className="text-white">ተግባራት፦</p>
              <ul className="list-disc list-inside space-y-1 text-amber-200">
                <li>ተማሪዎች የራሳቸውን የመገኘት ታሪክ ማየት ብቻ ይችላሉ።</li>
                <li>ተማሪዎች የመገኘት መዝገብ መሙላት ወይም ማስተካከል አይችሉም።</li>
                <li>መምህራን ክፍላቸውን እና የተማሪዎቻቸውን መዝገቦች መቆጣጠር ይችላሉ።</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* SUB-SECTION: REPORTS WITH STUNNING RESPONSIVE DYNAMIC SVG GRAPHS */}
      {activeTab === 'reports' && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-5 border border-slate-150 shadow-sm space-y-2">
            <h2 className="text-sm font-extrabold text-blue-950 flex items-center gap-1.5">
              <BarChart3 className="w-5 h-5 text-blue-950" />
              የሰንበት ትምህርት ቤት ስታቲስቲክስ ሪፖርቶች በግራፎች
            </h2>
            <p className="text-xs text-slate-500">ከተማሪዎች መዝገብ ቤት እና የመገኘት ዝርዝር በየጊዜው የተሰበሰቡ የቀጥታ መረጃዎች ግራፊክስ እይታ</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* GRAPH 1: Gender demographics donut chart */}
            <div className="bg-white p-5 rounded-3xl border border-slate-150 shadow-sm space-y-4">
              <h3 className="text-xs font-extrabold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                የተማሪዎች ክፍፍል በጾታ (Gender Demographics)
              </h3>
              
              <div className="flex flex-col sm:flex-row items-center justify-center gap-6 py-4">
                {/* SVG Donut */}
                <div className="relative w-36 h-36 shrink-0">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      className="stroke-slate-100"
                      strokeWidth="12"
                      fill="transparent"
                    />
                    {/* Girls segment */}
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      className="stroke-pink-500 transition-all duration-1000"
                      strokeWidth="12"
                      fill="transparent"
                      strokeDasharray="251.2"
                      strokeDashoffset={251.2 - (251.2 * girlsPercent) / 100}
                    />
                    {/* Boys segment */}
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      className="stroke-blue-900 transition-all duration-1000"
                      strokeWidth="12"
                      fill="transparent"
                      strokeDasharray="251.2"
                      // Stacking offset
                      strokeDashoffset={251.2 - (251.2 * boysPercent) / 100 + (girlsPercent > 0 ? 1 : 0)}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-lg font-black text-slate-800">{students.length}</span>
                    <span className="text-[9px] font-bold text-slate-400">ጠቅላላ ተማሪዎች</span>
                  </div>
                </div>

                {/* Legend */}
                <div className="space-y-2 text-xs font-bold w-full">
                  <div className="flex items-center justify-between bg-blue-50 border border-blue-100/60 p-2 rounded-xl">
                    <div className="flex items-center gap-2 text-blue-900">
                      <span className="w-3 h-3 bg-blue-900 rounded-full"></span>
                      <span>ወንድ (Boys)</span>
                    </div>
                    <span className="text-slate-700">{boysCount} ({boysPercent}%)</span>
                  </div>

                  <div className="flex items-center justify-between bg-pink-50 border border-pink-100/60 p-2 rounded-xl">
                    <div className="flex items-center gap-2 text-pink-600">
                      <span className="w-3 h-3 bg-pink-500 rounded-full"></span>
                      <span>ሴት (Girls)</span>
                    </div>
                    <span className="text-slate-700">{girlsCount} ({girlsPercent}%)</span>
                  </div>
                </div>
              </div>
            </div>

            {/* GRAPH 2: Attendance status overview column breakdown */}
            <div className="bg-white p-5 rounded-3xl border border-slate-150 shadow-sm space-y-4">
              <h3 className="text-xs font-extrabold text-slate-700 uppercase tracking-wider">
                አጠቃላይ የተማሪዎች የመገኘት ሁኔታ (Attendance Breakdown)
              </h3>
              
              <div className="space-y-3 py-1 text-xs font-bold">
                {/* Present ratio */}
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-emerald-700">ተገኝተዋል (Present)</span>
                    <span className="text-slate-600">{presentTotal} ({Math.round((presentTotal / attendanceSum) * 100)}%)</span>
                  </div>
                  <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      style={{ width: `${Math.round((presentTotal / attendanceSum) * 100)}%` }}
                      className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                    ></div>
                  </div>
                </div>

                {/* Absent ratio */}
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-red-600">አልተገኙም (Absent)</span>
                    <span className="text-slate-600">{absentTotal} ({Math.round((absentTotal / attendanceSum) * 100)}%)</span>
                  </div>
                  <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      style={{ width: `${Math.round((absentTotal / attendanceSum) * 100)}%` }}
                      className="h-full bg-red-500 rounded-full transition-all duration-500"
                    ></div>
                  </div>
                </div>

                {/* Late ratio */}
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-amber-600">ዘግይተዋል (Late)</span>
                    <span className="text-slate-600">{lateTotal} ({Math.round((lateTotal / attendanceSum) * 100)}%)</span>
                  </div>
                  <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      style={{ width: `${Math.round((lateTotal / attendanceSum) * 100)}%` }}
                      className="h-full bg-amber-500 rounded-full transition-all duration-500"
                    ></div>
                  </div>
                </div>

                {/* Excused ratio */}
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-blue-600">በፈቃድ ላይ (Excused)</span>
                    <span className="text-slate-600">{excusedTotal} ({Math.round((excusedTotal / attendanceSum) * 100)}%)</span>
                  </div>
                  <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      style={{ width: `${Math.round((excusedTotal / attendanceSum) * 100)}%` }}
                      className="h-full bg-blue-500 rounded-full transition-all duration-500"
                    ></div>
                  </div>
                </div>
              </div>
            </div>

            {/* GRAPH 3: Class size column chart */}
            <div className="bg-white p-5 rounded-3xl border border-slate-150 shadow-sm space-y-4">
              <h3 className="text-xs font-extrabold text-slate-700 uppercase tracking-wider">
                የክፍሎች ተማሪዎች ብዛት ስርጭት (Students per Class)
              </h3>

              <div className="flex items-end justify-between h-44 px-2 pt-4">
                {classStats.map((item, idx) => {
                  const percent = (item.count / maxEnrolment) * 100;
                  return (
                    <div key={idx} className="flex flex-col items-center gap-2 flex-1 group">
                      <div className="relative w-full flex justify-center items-end h-32">
                        {/* Hover tooltip */}
                        <div className="absolute -top-6 bg-slate-800 text-white text-[9px] px-1.5 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity font-bold pointer-events-none">
                          {item.count} ተማሪ
                        </div>
                        {/* Bar */}
                        <div
                          style={{ height: `${percent || 5}%` }}
                          className="w-10 bg-gradient-to-t from-blue-950 to-blue-800 hover:from-amber-500 hover:to-amber-400 rounded-t-lg transition-all duration-500 shadow-sm"
                        ></div>
                      </div>
                      <span className="text-[10px] font-bold text-slate-600 truncate max-w-[80px] block" title={item.name}>
                        {item.name.replace('ክፍል', '')}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* GRAPH 4: Age Demographics vertical bars */}
            <div className="bg-white p-5 rounded-3xl border border-slate-150 shadow-sm space-y-4">
              <h3 className="text-xs font-extrabold text-slate-700 uppercase tracking-wider">
                ተማሪዎች በዕድሜ ክልል ክፍፍል (Age Demographics)
              </h3>

              <div className="space-y-4 py-2 font-bold text-xs text-slate-700">
                {/* Age 7-10 */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px]">
                    <span>ከ 7 - 10 ዓመት (ታዳጊዎች)</span>
                    <span className="font-extrabold">{age7_10} ተማሪዎች</span>
                  </div>
                  <div className="h-4 w-full bg-slate-50 border border-slate-100 rounded-lg flex items-center p-0.5 overflow-hidden">
                    <div
                      style={{ width: `${(age7_10 / ageMax) * 100 || 5}%` }}
                      className="h-full bg-gradient-to-r from-blue-900 to-indigo-900 rounded-md transition-all duration-500"
                    ></div>
                  </div>
                </div>

                {/* Age 11-14 */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px]">
                    <span>ከ 11 - 14 ዓመት (ታዳጊ ወጣቶች)</span>
                    <span className="font-extrabold">{age11_14} ተማሪዎች</span>
                  </div>
                  <div className="h-4 w-full bg-slate-50 border border-slate-100 rounded-lg flex items-center p-0.5 overflow-hidden">
                    <div
                      style={{ width: `${(age11_14 / ageMax) * 100 || 5}%` }}
                      className="h-full bg-gradient-to-r from-amber-500 to-amber-600 rounded-md transition-all duration-500"
                    ></div>
                  </div>
                </div>

                {/* Age 15-18 */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px]">
                    <span>ከ 15 - 18 ዓመት (ወጣቶች)</span>
                    <span className="font-extrabold">{age15_18} ተማሪዎች</span>
                  </div>
                  <div className="h-4 w-full bg-slate-50 border border-slate-100 rounded-lg flex items-center p-0.5 overflow-hidden">
                    <div
                      style={{ width: `${(age15_18 / ageMax) * 100 || 5}%` }}
                      className="h-full bg-gradient-to-r from-purple-700 to-purple-800 rounded-md transition-all duration-500"
                    ></div>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* SUB-SECTION: ACTIVITY HISTORY LOGS */}
      {activeTab === 'logs' && user.role === UserRole.SUPER_ADMIN && (
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2 bg-white p-5 rounded-3xl border border-slate-150 shadow-sm">
            <div>
              <h2 className="text-sm font-extrabold text-blue-950 flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-amber-600" />
                ደህንነት እና የእንቅስቃሴ ኦዲት መዝገብ (Security Audit Logs)
              </h2>
              <p className="text-xs text-slate-500 mt-1">በስርዓቱ ውስጥ የተከናወኑ ማንኛቸውም የአይቲ ድርጊቶች እና የተጠቃሚዎች መግባት ታሪኮች ዝርዝር መዝገብ</p>
            </div>
            <button
              onClick={handleClearAuditLogs}
              className="px-3 py-1.5 border border-slate-200 bg-slate-50 hover:bg-red-50 hover:text-red-600 font-bold rounded-xl cursor-pointer text-xs flex items-center gap-1.5"
              title="ሁሉንም አጽዳ"
            >
              <Trash2 className="w-4 h-4" />
              ሁሉንም አጽዳ
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2.5 max-h-[600px] overflow-y-auto pr-1">
            {auditLogs.length > 0 ? (
              auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="bg-white rounded-2xl p-4 border border-slate-150 shadow-xs text-xs leading-relaxed space-y-2 hover:shadow-sm"
                >
                  <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono font-bold">
                    <span>ቀን እና ሰዓት፦ {log.timestamp.replace('T', ' ').substring(0, 19)} UTC</span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-slate-400">IP: {log.ipAddress}</span>
                      <span className="text-blue-900 bg-blue-50/60 px-2 py-0.5 rounded-full">{log.role}</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <p className="font-extrabold text-slate-800">
                      ተጠቃሚ፦ <strong className="text-blue-950">{log.username} ({log.actorName || 'ስርዓት'})</strong> — {log.action}
                    </p>
                    {log.affectedRecord && (
                      <span className="text-[10px] text-amber-800 font-bold italic bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-100">
                        ዒላማ፦ {log.affectedRecord}
                      </span>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <p className="text-center py-12 text-slate-400 text-xs italic bg-white rounded-3xl border border-slate-150">ምንም ታሪክ አልተመዘገበም።</p>
            )}
          </div>
        </div>
      )}

      {/* SUB-SECTION: DATA BACKUP AND RESTORE */}
      {activeTab === 'backup' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-150 shadow-sm space-y-6">
          <div className="border-b border-slate-100 pb-3">
            <h2 className="text-sm font-extrabold text-blue-950 flex items-center gap-2">
              <Database className="w-5 h-5 text-blue-950" />
              የውሂብ መቆጠቢያ እና ደህንነት አስተዳደር (Backup & Restore)
            </h2>
            <p className="text-xs text-slate-500 mt-1">የሰንበት ትምህርት ቤቱን የተማሪዎች መረጃዎች፣ የውጤት መዛግብት እና ሁሉንም ቅንጅቶች ወደ አካባቢያዊ ኮምፒውተርዎ ማስቀመጥ ወይም መመለስ ይችላሉ።</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
            <div className="space-y-4">
              <h3 className="text-xs font-black text-slate-700 uppercase tracking-wider">ደህንነቱ የተጠበቀ ኮፒ (JSON Backup)</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                በቀላል ሁኔታ የሰንበት ትምህርት ቤቱን የውሂብ መሠረት (Database) ወደ አንድ የJSON ፋይል ማውረድ ይችላሉ። ይህ ፋይል ወደፊት ስርዓቱ ላይ ችግር ቢፈጠር መረጃውን ሙሉ በሙሉ ወደነበረበት ለመመለስ ያገለግላል።
              </p>

              <button
                onClick={handleExportBackup}
                className="w-full sm:w-auto px-5 py-3.5 bg-blue-950 hover:bg-blue-900 text-amber-300 font-black rounded-2xl flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95 text-xs shadow-md"
              >
                <Download className="w-4 h-4" />
                የውሂብ ሙሉ ኮፒ አውርድ (Backup Database)
              </button>
            </div>

            <div className="space-y-4 bg-slate-50 p-5 rounded-3xl border border-slate-150">
              <h3 className="text-xs font-black text-slate-700 uppercase tracking-wider flex items-center gap-1">
                <Upload className="w-4 h-4 text-amber-600" />
                የቀድሞ ኮፒ ወደ ስርዓቱ መመለሻ (Restore Database)
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                ቀደም ሲል ያወረዱትን የJSON የባክአፕ ፋይል በመምረጥ ውሂቡን ወደነበረበት ይመልሱ። ማሳሰቢያ፦ ይህንን ሲያደርጉ በአሁኑ ሰዓት ያለው ውሂብ በሙሉ ይጠፋል።
              </p>

              <label className="w-full px-4 py-3 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 font-bold rounded-2xl flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95 text-xs border-dashed">
                <Upload className="w-4 h-4 text-amber-700 animate-pulse" />
                <span>የባክአፕ ፋይል ይምረጡ (.json)</span>
                <input
                  type="file"
                  accept=".json"
                  onChange={handleImportBackup}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        </div>
      )}

      {/* USER CREDENTIAL DIALOG MODAL */}
      {showCredModal && credTargetUser && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <form onSubmit={handleSaveCredentials} className="bg-white rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden">
            <div className="bg-gradient-to-r from-blue-950 to-blue-900 p-5 text-white flex items-center justify-between shrink-0">
              <h2 className="text-sm font-extrabold flex items-center gap-1.5">
                <Key className="w-5 h-5 text-amber-400" />
                የመግቢያ አካውንት ማደያ ፎርም
              </h2>
              <button type="button" onClick={() => setShowCredModal(false)} className="text-white hover:opacity-80">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs text-slate-700">
              <div className="bg-blue-50 border border-blue-150 p-3 rounded-2xl">
                <span className="text-[10px] text-blue-900 font-bold block">የተጠቃሚው ስም</span>
                <strong className="text-xs font-extrabold text-blue-950 block mt-0.5">{credTargetUser.fullName}</strong>
                <span className="text-[9px] text-slate-500 font-bold mt-1 block">ሚና፦ {credTargetUser.info}</span>
              </div>

              {credError && (
                <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-xl font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{credError}</span>
                </div>
              )}

              <div className="space-y-1">
                <label className="block font-semibold">የተጠቃሚ መለያ ስም (Username) *</label>
                <input
                  type="text"
                  required
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  placeholder="ለምሳሌ: samuel12"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-800 font-mono focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="block font-semibold">የይለፍ ቃል (Password) *</label>
                <input
                  type="text"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="ቢያንስ 4 ቁምፊዎች"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-800 font-mono focus:outline-none"
                />
              </div>
            </div>

            <div className="bg-slate-50 border-t border-slate-100 p-4 flex justify-end gap-2 text-xs">
              <button
                type="button"
                onClick={() => setShowCredModal(false)}
                className="px-4 py-2 bg-white border border-slate-200 text-slate-600 font-bold rounded-xl cursor-pointer"
              >
                ይቅር
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-blue-950 hover:bg-blue-900 text-amber-300 font-extrabold rounded-xl shadow cursor-pointer"
              >
                አካውንት ፍጠር / አሻሽል
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
}
