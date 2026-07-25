/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { User } from './types';
import { LocalDB } from './data';
import { setupRealTimeSyncListeners } from './firebase';
import Login from './components/Login';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import Students from './components/Students';
import Teachers from './components/Teachers';
import Parents from './components/Parents';
import Classes from './components/Classes';
import Attendance from './components/Attendance';
import ExamsGrades from './components/ExamsGrades';
import Certificates from './components/Certificates';
import ChurchEvents from './components/ChurchEvents';
import Settings from './components/Settings';
import Courses from './components/Courses';
import ToastContainer from './components/Toast';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    // Ensure all local tables are populated with seed structures first
    LocalDB.initializeDatabase();

    // Check if user is already logged in
    const loggedUser = LocalDB.getLoggedInUser();
    if (loggedUser) {
      setUser(loggedUser);
    }

    // Listener to update logged-in user state if their user document changes in the background
    const handleDbSync = (e: Event) => {
      const customEvent = e as CustomEvent;
      const colName = customEvent.detail?.collectionName;
      const currentUser = LocalDB.getLoggedInUser();
      if (!currentUser) return;

      if (colName === 'sms_users' || colName === 'all') {
        const freshUsers = LocalDB.getUsers();
        const updatedUser = freshUsers.find(u => u.id === currentUser.id);
        if (updatedUser && JSON.stringify(updatedUser) !== JSON.stringify(currentUser)) {
          LocalDB.saveLoggedInUser(updatedUser);
          setUser(updatedUser);
        }
      }
      
      if (colName === 'sms_students' || colName === 'all') {
        const freshStudents = LocalDB.getStudents();
        const studentMatch = freshStudents.find(s => s.id === currentUser.id);
        if (studentMatch) {
          const updatedUser: User = {
            ...currentUser,
            username: studentMatch.username || currentUser.username,
            email: studentMatch.guardianEmail || '',
            fullNameAmharic: studentMatch.fullNameAmharic,
            fullNameEnglish: studentMatch.fullNameEnglish,
            phoneNumber: studentMatch.guardianPhone,
            churchName: studentMatch.churchName,
            baptismalName: studentMatch.baptismalName,
            profilePicture: studentMatch.photo,
            status: studentMatch.status
          };
          if (JSON.stringify(updatedUser) !== JSON.stringify(currentUser)) {
            LocalDB.saveLoggedInUser(updatedUser);
            setUser(updatedUser);
          }
        }
      }

      if (colName === 'sms_teachers' || colName === 'all') {
        const freshTeachers = LocalDB.getTeachers();
        const teacherMatch = freshTeachers.find(t => t.id === currentUser.id);
        if (teacherMatch) {
          const updatedUser: User = {
            ...currentUser,
            username: teacherMatch.username || currentUser.username,
            email: teacherMatch.email,
            fullNameAmharic: teacherMatch.fullNameAmharic,
            fullNameEnglish: teacherMatch.fullNameEnglish,
            phoneNumber: teacherMatch.phoneNumber,
            churchName: teacherMatch.churchName,
            baptismalName: teacherMatch.baptismalName,
            profilePicture: teacherMatch.photo,
            status: teacherMatch.status
          };
          if (JSON.stringify(updatedUser) !== JSON.stringify(currentUser)) {
            LocalDB.saveLoggedInUser(updatedUser);
            setUser(updatedUser);
          }
        }
      }

      if (colName === 'sms_parents' || colName === 'all') {
        const freshParents = LocalDB.getParents();
        const parentMatch = freshParents.find(p => p.id === currentUser.id);
        if (parentMatch) {
          const updatedUser: User = {
            ...currentUser,
            username: parentMatch.username || currentUser.username,
            email: parentMatch.email || '',
            fullNameAmharic: parentMatch.fullNameAmharic,
            fullNameEnglish: parentMatch.fullNameEnglish,
            phoneNumber: parentMatch.phoneNumber,
            status: parentMatch.status
          };
          if (JSON.stringify(updatedUser) !== JSON.stringify(currentUser)) {
            LocalDB.saveLoggedInUser(updatedUser);
            setUser(updatedUser);
          }
        }
      }
    };
    window.addEventListener('sms-db-sync', handleDbSync);

    // Set up real-time Firebase sync
    const unsubscribe = setupRealTimeSyncListeners();
    return () => {
      unsubscribe();
      window.removeEventListener('sms-db-sync', handleDbSync);
    };
  }, []);

  const handleLoginSuccess = (loggedInUser: User) => {
    setUser(loggedInUser);
  };

  const handleLogout = () => {
    if (user) {
      LocalDB.addLog(user.id, user.username, user.role, 'ከስርዓቱ ወጥቷል');
    }
    LocalDB.saveLoggedInUser(null);
    setUser(null);
  };

  if (!user) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  // Render correct panel based on activeTab
  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard user={user} onNavigate={setActiveTab} />;
      case 'students':
        return <Students user={user} />;
      case 'teachers':
        return <Teachers userRole={user.role} />;
      case 'parents':
        return <Parents userRole={user.role} />;
      case 'classes':
        return <Classes userRole={user.role} />;
      case 'courses':
        return <Courses userRole={user.role} />;
      case 'attendance':
        return <Attendance user={user} />;
      case 'exams':
        return <ExamsGrades userRole={user.role} />;
      case 'certificates':
        return <Certificates userRole={user.role} />;
      case 'events':
      case 'announcements':
        return <ChurchEvents userRole={user.role} />;
      case 'reports':
      case 'settings':
      case 'logs':
      case 'backup':
      case 'edit-profile':
        return <Settings user={user} activeTab={activeTab} setActiveTab={setActiveTab} onUserUpdate={setUser} />;
      default:
        return <Dashboard user={user} onNavigate={setActiveTab} />;
    }
  };

  return (
    <div className="flex flex-col lg:flex-row bg-slate-50 min-h-screen text-slate-800 antialiased overflow-x-hidden">
      {/* Mobile Top Header */}
      <header className="lg:hidden h-16 bg-blue-950 text-white flex items-center justify-between px-4 border-b border-blue-900 sticky top-0 z-30 shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="p-2 hover:bg-white/10 rounded-xl text-slate-300 hover:text-white transition-colors cursor-pointer"
            id="mobile-hamburger-btn"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-white/10 rounded-full flex items-center justify-center p-0.5">
              <svg viewBox="0 0 100 100" className="w-6 h-6 text-amber-400">
                <path d="M50 15 v55 M30 32 h40 M35 48 h30" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
              </svg>
            </div>
            <div>
              <h2 className="text-xs font-bold text-white tracking-wide">ፍሬ ሃይማኖት</h2>
              <p className="text-[8px] text-amber-400 font-medium">ሰንበት ትምህርት ቤት</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[10px] bg-amber-400 text-blue-950 font-bold px-2 py-0.5 rounded-full">
            {user.role}
          </span>
          <img
            src={user.profilePicture || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=200'}
            alt={user.fullNameAmharic}
            onClick={() => {
              setActiveTab('edit-profile');
            }}
            className="w-8 h-8 rounded-full object-cover border border-amber-400 cursor-pointer hover:scale-105 active:scale-95 transition-all"
            title="መገለጫ አሻሽል (Edit Profile)"
          />
        </div>
      </header>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-40 lg:hidden transition-opacity"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar Navigation */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        user={user}
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        onLogout={handleLogout}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
      />

      {/* Main Panel Content Area */}
      <main className="flex-1 p-4 md:p-8 overflow-y-auto max-h-screen">
        <div className="max-w-7xl mx-auto space-y-6">
          {renderContent()}
        </div>
      </main>
      <ToastContainer />
    </div>
  );
}
