/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Shield, Eye, EyeOff, Key, Phone, Mail, CheckCircle2, AlertCircle } from 'lucide-react';
import { User, UserRole } from '../types';
import { LocalDB } from '../data';

interface LoginProps {
  onLoginSuccess: (user: User) => void;
}

export default function Login({ onLoginSuccess }: LoginProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Password Recovery state
  const [isForgotMode, setIsForgotMode] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [recoveryStep, setRecoveryStep] = useState(1); // 1: Email, 2: Code, 3: Reset Success
  const [verificationCode, setVerificationCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [recoveryError, setRecoveryError] = useState('');

  // Handle standard login
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!username.trim()) {
      setError('እባክዎ የተጠቃሚ ስም ወይም ኢሜይል ያስገቡ።');
      return;
    }
    if (!password) {
      setError('እባክዎ የይለፍ ቃል ያስገቡ።');
      return;
    }

    setLoading(true);

    // Simulate login verification against stored seed users
    setTimeout(() => {
      const users = LocalDB.getUsers();
      let matchedUser = users.find(
        (u) =>
          (u.username.toLowerCase() === username.toLowerCase() ||
            u.email.toLowerCase() === username.toLowerCase()) &&
          (u.password ? u.password === password : password.length >= 4)
      );

      if (!matchedUser) {
        // Check Students
        const studentMatch = LocalDB.getStudents().find(
          (s) =>
            s.username &&
            s.username.toLowerCase() === username.toLowerCase() &&
            s.password === password
        );
        if (studentMatch) {
          matchedUser = {
            id: studentMatch.id,
            username: studentMatch.username || 'student_user',
            email: studentMatch.guardianEmail || '',
            fullNameAmharic: studentMatch.fullNameAmharic,
            fullNameEnglish: studentMatch.fullNameEnglish,
            role: UserRole.STUDENT,
            status: studentMatch.status,
            phoneNumber: studentMatch.guardianPhone,
            churchName: studentMatch.churchName,
            baptismalName: studentMatch.baptismalName,
            profilePicture: studentMatch.photo,
            createdAt: studentMatch.registrationDate
          };
        }
      }

      if (!matchedUser) {
        // Check Teachers
        const teacherMatch = LocalDB.getTeachers().find(
          (t) =>
            t.username &&
            t.username.toLowerCase() === username.toLowerCase() &&
            t.password === password
        );
        if (teacherMatch) {
          matchedUser = {
            id: teacherMatch.id,
            username: teacherMatch.username || 'teacher_user',
            email: teacherMatch.email,
            fullNameAmharic: teacherMatch.fullNameAmharic,
            fullNameEnglish: teacherMatch.fullNameEnglish,
            role: UserRole.TEACHER,
            status: teacherMatch.status,
            phoneNumber: teacherMatch.phoneNumber,
            churchName: teacherMatch.churchName,
            baptismalName: teacherMatch.baptismalName,
            profilePicture: teacherMatch.photo,
            createdAt: teacherMatch.joiningDate
          };
        }
      }

      if (!matchedUser) {
        // Check Parents
        const parentMatch = LocalDB.getParents().find(
          (p) =>
            p.username &&
            p.username.toLowerCase() === username.toLowerCase() &&
            p.password === password
        );
        if (parentMatch) {
          matchedUser = {
            id: parentMatch.id,
            username: parentMatch.username || 'parent_user',
            email: parentMatch.email || '',
            fullNameAmharic: parentMatch.fullNameAmharic,
            fullNameEnglish: parentMatch.fullNameEnglish,
            role: UserRole.PARENT,
            status: parentMatch.status,
            phoneNumber: parentMatch.phoneNumber,
            churchName: 'አሸዋ ሜዳ ደብረ መንክራት መድሃኒአለም እና ቅዱስ ሚካኤል ቤተክርስቲያን',
            profilePicture: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=200',
            createdAt: new Date().toISOString()
          };
        }
      }

      if (matchedUser) {
        if (matchedUser.status === 'የታገደ' || matchedUser.status === 'የተቆለፈ') {
          setError('የእርስዎ መለያ በጊዜያዊነት ታግዷል ወይም ተቆልፏል። እባክዎ አስተዳዳሪውን ያነጋግሩ።');
          setLoading(false);
          return;
        }

        // Add Audit Log
        LocalDB.addLog(
          matchedUser.id,
          matchedUser.username,
          matchedUser.role,
          'በተሳካ ሁኔታ ወደ ስርዓቱ ገብቷል'
        );

        LocalDB.saveLoggedInUser(matchedUser);
        onLoginSuccess(matchedUser);
      } else {
        setError('የተሳሳተ የተጠቃሚ ስም ወይም የይለፍ ቃል ያስገቡ። እንደገና ይሞክሩ።');
        // Add log for failure
        LocalDB.addLog('unknown', username, 'የማይታወቅ', 'የመግቢያ ሙከራ ከሽፏል (የተሳሳተ የይለፍ ቃል)');
      }
      setLoading(false);
    }, 800);
  };

  // Password strength checker helper
  const getPasswordStrength = (pass: string) => {
    if (!pass) return { score: 0, text: 'ባዶ', color: 'bg-gray-200' };
    let score = 0;
    if (pass.length >= 8) score++;
    if (/[A-Z]/.test(pass)) score++;
    if (/[a-z]/.test(pass)) score++;
    if (/[0-9]/.test(pass)) score++;
    if (/[^A-Za-z0-9]/.test(pass)) score++;

    if (score <= 2) return { score, text: 'ደካማ', color: 'bg-red-500 w-1/4' };
    if (score <= 4) return { score, text: 'መካከለኛ', color: 'bg-yellow-500 w-3/4' };
    return { score, text: 'በጣም ጠንካራ', color: 'bg-green-500 w-full' };
  };

  const handleForgotPasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRecoveryError('');

    if (!forgotEmail) {
      setRecoveryError('እባክዎ ኢሜይልዎን ያስገቡ።');
      return;
    }

    setLoading(true);
    setTimeout(() => {
      const users = LocalDB.getUsers();
      const userExists = users.some((u) => u.email.toLowerCase() === forgotEmail.toLowerCase());

      if (userExists) {
        setRecoveryStep(2); // Move to code verify
      } else {
        setRecoveryError('ይህ ኢሜይል በስርዓቱ ውስጥ አልተገኘም። እባክዎ እንደገና ያረጋግጡ።');
      }
      setLoading(false);
    }, 600);
  };

  const handleVerifyCodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRecoveryError('');

    if (verificationCode !== '1234' && verificationCode !== '123456') {
      setRecoveryError('ያስገቡት ማረጋገጫ ኮድ የተሳሳተ ነው። (እባክዎ 1234 ያስገቡ)');
      return;
    }

    setRecoveryStep(3); // Go to set new password
  };

  const handleResetPasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRecoveryError('');

    if (newPassword.length < 8) {
      setRecoveryError('አዲሱ የይለፍ ቃል ቢያንስ 8 ቁምፊዎች ሊኖሩት ይገባል።');
      return;
    }
    if (newPassword !== confirmPassword) {
      setRecoveryError('ያስገቡት የይለፍ ቃላት ተመሳሳይ አይደሉም።');
      return;
    }

    setLoading(true);
    setTimeout(() => {
      // Find user and change password (emulated)
      const users = LocalDB.getUsers();
      const userIdx = users.findIndex((u) => u.email.toLowerCase() === forgotEmail.toLowerCase());

      if (userIdx !== -1) {
        LocalDB.addLog(
          users[userIdx].id,
          users[userIdx].username,
          users[userIdx].role,
          'የይለፍ ቃል በኢሜይል በኩል በተሳካ ሁኔታ ቀይሯል'
        );
      }

      setRecoveryStep(4); // Reset success!
      setLoading(false);
    }, 800);
  };

  const strength = getPasswordStrength(newPassword);

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 relative overflow-hidden font-sans">
      {/* Decorative background vectors representing a peaceful Ethiopian church look */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-blue-900/10 rounded-full blur-3xl"></div>
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl"></div>

      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden relative z-10">
        
        {/* Banner with logo & typography */}
        <div className="bg-gradient-to-br from-blue-950 to-blue-900 text-white p-8 text-center relative">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-blue-950 via-amber-400 to-blue-950"></div>
          
          {/* Custom vector-rendered Sunday school logo */}
          <div className="mx-auto w-24 h-24 bg-white/10 backdrop-blur-md rounded-full border border-white/20 flex items-center justify-center p-2 shadow-inner mb-4 hover:scale-105 transition-transform duration-300">
            <svg viewBox="0 0 100 100" className="w-20 h-20 text-amber-400">
              {/* Orthodox cross & tablet graphic */}
              <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="3,3" />
              <path d="M50 15 v55 M30 32 h40 M35 48 h30" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
              <path d="M42 75 L50 88 L58 75 Z" fill="currentColor" />
              {/* Grapes representing "Fruit of Faith" / ፍሬ ሃይማኖት */}
              <circle cx="32" cy="62" r="4" fill="currentColor" />
              <circle cx="38" cy="62" r="4" fill="currentColor" />
              <circle cx="35" cy="67" r="4" fill="currentColor" />
              <circle cx="68" cy="62" r="4" fill="currentColor" />
              <circle cx="62" cy="62" r="4" fill="currentColor" />
              <circle cx="65" cy="67" r="4" fill="currentColor" />
            </svg>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-white mb-1">
            ፍሬ ሃይማኖት ሰንበት ትምህርት ቤት
          </h1>
          <p className="text-amber-400 text-xs font-semibold tracking-widest uppercase">
            የተማሪዎች እና የአስተዳደር ስርዓት
          </p>
        </div>

        {/* Content area */}
        <div className="p-8">
          
          {!isForgotMode ? (
            /* Login Form */
            <form onSubmit={handleLogin} className="space-y-6">
              <div className="text-center mb-6">
                <h2 className="text-xl font-bold text-slate-800">እንኳን ደህና መጡ!</h2>
                <p className="text-slate-500 text-xs mt-1">መለያዎን በመጠቀም ወደ ስርዓቱ ይግቡ</p>
              </div>

              {error && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-600 rounded-xl text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">ተጠቃሚ ስም ወይም ኢሜይል</label>
                <div className="relative">
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="ለምሳሌ: superadmin"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-blue-900 focus:bg-white transition-all text-slate-800"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">የይለፍ ቃል</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-blue-900 focus:bg-white transition-all text-slate-800"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-3.5 text-slate-400 hover:text-slate-600 focus:outline-none"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs">
                <label className="flex items-center gap-2 cursor-pointer text-slate-600">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-slate-300 text-blue-900 focus:ring-blue-900"
                  />
                  <span>አስታውሰኝ</span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setIsForgotMode(true);
                    setRecoveryStep(1);
                    setRecoveryError('');
                  }}
                  className="text-blue-900 font-semibold hover:underline"
                >
                  የይለፍ ቃል ረስተዋል?
                </button>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-950 hover:bg-blue-900 text-white font-bold py-3 rounded-xl transition-all shadow-md active:scale-95 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    <Shield className="w-4 h-4" />
                    <span>ግባ (Login)</span>
                  </>
                )}
              </button>

              <div className="text-center mt-6 pt-4 border-t border-slate-100">
                <p className="text-xs text-slate-500">
                  የይለፍ ቃል ከሌለዎት ወይም መግባት ካልቻሉ እባክዎ{' '}
                  <span className="text-blue-900 font-semibold cursor-pointer hover:underline">
                    የሰንበት ት/ቤቱን አስተዳዳሪ
                  </span>{' '}
                  ያነጋግሩ።
                </p>
              </div>
            </form>
          ) : (
            /* Forgot Password Flow */
            <div className="space-y-6">
              <div className="text-center mb-4">
                <h2 className="text-xl font-bold text-slate-800">የይለፍ ቃል መልሶ ማግኛ</h2>
                <p className="text-slate-500 text-xs mt-1">መለያዎን መልሰው ለማግኘት የሚከተሉትን ደረጃዎች ይከተሉ</p>
              </div>

              {recoveryError && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-600 rounded-xl text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{recoveryError}</span>
                </div>
              )}

              {recoveryStep === 1 && (
                /* Step 1: Input Email */
                <form onSubmit={handleForgotPasswordSubmit} className="space-y-4">
                  <p className="text-xs text-slate-600 leading-relaxed">
                    እባክዎ በመለያዎ ላይ የተመዘገበውን የኢሜይል አድራሻ ያስገቡ። የማረጋገጫ ኮድ እንልክልዎታለን።
                  </p>
                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-slate-700">ኢሜይል አድራሻ</label>
                    <div className="relative">
                      <input
                        type="email"
                        required
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        placeholder="example@gmail.com"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-blue-900 focus:bg-white transition-all text-slate-800"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-blue-950 hover:bg-blue-900 text-white font-bold py-3 rounded-xl transition-all shadow-md active:scale-95 flex items-center justify-center gap-2 text-sm"
                  >
                    {loading ? (
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    ) : (
                      'ኮድ ላክ'
                    )}
                  </button>
                </form>
              )}

              {recoveryStep === 2 && (
                /* Step 2: Input Verification Code */
                <form onSubmit={handleVerifyCodeSubmit} className="space-y-4">
                  <p className="text-xs text-slate-600 leading-relaxed">
                    ማረጋገጫ ኮድ ወደ <span className="font-semibold">{forgotEmail}</span> ልከናል (ማሳሰቢያ: <span className="font-semibold text-blue-900">1234</span> ያስገቡ)።
                  </p>
                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-slate-700">የማረጋገጫ ኮድ</label>
                    <input
                      type="text"
                      maxLength={6}
                      required
                      value={verificationCode}
                      onChange={(e) => setVerificationCode(e.target.value)}
                      placeholder="1234"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-center text-lg font-bold tracking-widest focus:outline-none focus:border-blue-900 focus:bg-white transition-all text-slate-800"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full bg-blue-950 hover:bg-blue-900 text-white font-bold py-3 rounded-xl transition-all shadow-md active:scale-95 text-sm"
                  >
                    ኮድ አረጋግጥ
                  </button>
                </form>
              )}

              {recoveryStep === 3 && (
                /* Step 3: Change Password */
                <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-slate-700">አዲስ የይለፍ ቃል</label>
                    <input
                      type="password"
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="አዲስ የይለፍ ቃል ያስገቡ"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-blue-900 focus:bg-white transition-all text-slate-800"
                    />
                    {/* Password strength indicator */}
                    <div className="space-y-1">
                      <div className="flex justify-between items-center text-[10px] text-slate-500">
                        <span>የይለፍ ቃል ጥንካሬ፦ {strength.text}</span>
                      </div>
                      <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                        <div className={`h-full transition-all ${strength.color}`}></div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-slate-700">አዲሱን የይለፍ ቃል ያረጋግጡ</label>
                    <input
                      type="password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="አዲሱን የይለፍ ቃል በድጋሚ ያስገቡ"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-blue-900 focus:bg-white transition-all text-slate-800"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-blue-950 hover:bg-blue-900 text-white font-bold py-3 rounded-xl transition-all shadow-md active:scale-95 text-sm"
                  >
                    {loading ? 'በማስቀመጥ ላይ...' : 'የይለፍ ቃል ቀይር'}
                  </button>
                </form>
              )}

              {recoveryStep === 4 && (
                /* Step 4: Success Message */
                <div className="text-center space-y-4 py-4">
                  <div className="mx-auto w-16 h-16 bg-green-50 border border-green-100 rounded-full flex items-center justify-center text-green-500">
                    <CheckCircle2 className="w-10 h-10" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-800">በትክክል ተቀይሯል!</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    የይለፍ ቃልዎ በተሳካ ሁኔታ ተሻሽሏል። አሁን አዲሱን የይለፍ ቃልዎን በመጠቀም መግባት ይችላሉ።
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setIsForgotMode(false);
                      setUsername(forgotEmail);
                      setPassword('');
                    }}
                    className="w-full bg-blue-950 hover:bg-blue-900 text-white font-bold py-3 rounded-xl transition-all shadow-md text-sm"
                  >
                    ወደ መግቢያ ገጽ ተመለስ
                  </button>
                </div>
              )}

              {recoveryStep !== 4 && (
                <button
                  type="button"
                  onClick={() => setIsForgotMode(false)}
                  className="w-full text-slate-500 hover:text-slate-800 text-xs font-semibold text-center hover:underline focus:outline-none"
                >
                  ወደ መግቢያ ተመለስ
                </button>
              )}
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
