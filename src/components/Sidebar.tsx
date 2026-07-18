/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  Home,
  Users,
  UserCheck,
  BookOpen,
  BookMarked,
  CalendarDays,
  FileSpreadsheet,
  Award,
  CalendarRange,
  BarChart3,
  Settings,
  History,
  Database,
  LogOut,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  X
} from 'lucide-react';
import { User, UserRole } from '../types';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  user: User;
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
  onLogout: () => void;
  mobileMenuOpen?: boolean;
  setMobileMenuOpen?: (open: boolean) => void;
}

export default function Sidebar({
  activeTab,
  setActiveTab,
  user,
  collapsed,
  setCollapsed,
  onLogout,
  mobileMenuOpen,
  setMobileMenuOpen
}: SidebarProps) {
  
  // Define full menu structure
  const menuItems = [
    { id: 'dashboard', label: 'ዳሽቦርድ', icon: Home, roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.TEACHER, UserRole.PARENT, UserRole.STUDENT] },
    { id: 'students', label: 'ተማሪዎች', icon: GraduationCap, roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.DIRECTOR, UserRole.TEACHER, UserRole.PARENT, UserRole.STUDENT] },
    { id: 'teachers', label: 'መምህራን', icon: Users, roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.DIRECTOR] },
    { id: 'parents', label: 'ወላጆች', icon: UserCheck, roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.DIRECTOR] },
    { id: 'classes', label: 'ክፍሎች', icon: BookMarked, roles: [UserRole.SUPER_ADMIN] },
    { id: 'courses', label: 'ኮርሶች', icon: BookOpen, roles: [UserRole.SUPER_ADMIN] },
    { id: 'attendance', label: 'የመገኘት መዝገብ', icon: CalendarDays, roles: [UserRole.SUPER_ADMIN] },
    { id: 'exams', label: 'ፈተናዎች', icon: FileSpreadsheet, roles: [UserRole.SUPER_ADMIN] },
    { id: 'certificates', label: 'የምስክር ወረቀቶች', icon: Award, roles: [UserRole.SUPER_ADMIN] },
    { id: 'events', label: 'መርሃግብራት እና ማስታወቂያዎች', icon: CalendarRange, roles: [UserRole.SUPER_ADMIN] },
    { id: 'reports', label: 'ሪፖርቶች', icon: BarChart3, roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.DIRECTOR] },
    { id: 'settings', label: 'ቅንብሮች', icon: Settings, roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] },
    { id: 'logs', label: 'የእንቅስቃሴ ታሪክ', icon: History, roles: [UserRole.SUPER_ADMIN] },
    { id: 'backup', label: 'ባክአፕ', icon: Database, roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN] }
  ];

  // Filter menu items by active user role permissions
  const filteredMenuItems = menuItems.filter((item) => item.roles.includes(user.role));

  return (
    <aside
      className={`bg-blue-950 text-slate-100 h-screen flex flex-col justify-between border-r border-blue-900 shadow-xl transition-all duration-300 z-50
        fixed inset-y-0 left-0 lg:static lg:h-auto lg:min-h-screen lg:translate-x-0
        ${collapsed ? 'w-20 lg:w-20' : 'w-64 lg:w-64'}
        ${mobileMenuOpen ? 'translate-x-0 w-64' : '-translate-x-full lg:translate-x-0'}
      `}
    >
      {/* Sidebar Header with Brand Logo */}
      <div>
        <div className="p-4 flex items-center justify-between border-b border-blue-900">
          {(!collapsed || mobileMenuOpen) ? (
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/10 backdrop-blur-md rounded-full border border-white/20 flex items-center justify-center p-1 shrink-0">
                <svg viewBox="0 0 100 100" className="w-8 h-8 text-amber-400">
                  <path d="M50 15 v55 M30 32 h40 M35 48 h30" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
                  <circle cx="50" cy="50" r="44" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="3,3" />
                  <path d="M42 75 L50 86 L58 75 Z" fill="currentColor" />
                </svg>
              </div>
              <div>
                <h2 className="text-sm font-bold text-white tracking-wide">ፍሬ ሃይማኖት</h2>
                <p className="text-[10px] text-amber-400 font-medium">ሰንበት ትምህርት ቤት</p>
              </div>
            </div>
          ) : (
            <div className="mx-auto w-10 h-10 bg-white/10 rounded-full flex items-center justify-center p-1">
              <svg viewBox="0 0 100 100" className="w-8 h-8 text-amber-400">
                <path d="M50 15 v55 M30 32 h40 M35 48 h30" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
              </svg>
            </div>
          )}
          
          {/* Close button for mobile and toggle button for desktop */}
          {setMobileMenuOpen && (
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1.5 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white transition-all cursor-pointer"
            >
              <X className="w-5 h-5 text-amber-400" />
            </button>
          )}
          
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="hidden lg:flex p-1.5 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white transition-all cursor-pointer"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>
 
        {/* Navigation Menu */}
        <nav className="p-3 space-y-1 overflow-y-auto max-h-[calc(100vh-140px)]">
          {filteredMenuItems.map((item) => {
            const IconComponent = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  if (setMobileMenuOpen) {
                    setMobileMenuOpen(false);
                  }
                }}
                className={`w-full flex items-center gap-3.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-all group relative cursor-pointer ${
                  isActive
                    ? 'bg-amber-400 text-blue-950 shadow-md font-bold'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <IconComponent
                  className={`w-5 h-5 shrink-0 transition-transform duration-300 group-hover:scale-110 ${
                    isActive ? 'text-blue-950' : 'text-amber-400/80 group-hover:text-amber-400'
                  }`}
                />
                {(!collapsed || mobileMenuOpen) && <span className="truncate">{item.label}</span>}
 
                {/* Tooltip for collapsed sidebar */}
                {collapsed && !mobileMenuOpen && (
                  <div className="absolute left-20 bg-blue-950 text-white text-xs font-semibold px-2.5 py-1.5 rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none whitespace-nowrap shadow-xl border border-blue-900 z-50">
                    {item.label}
                  </div>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Sidebar Footer with Logout & User Info */}
      <div className="p-3 border-t border-blue-900 bg-blue-950/40">
        {(!collapsed || mobileMenuOpen) && (
          <div 
            onClick={() => {
              setActiveTab('edit-profile');
              if (setMobileMenuOpen) setMobileMenuOpen(false);
            }}
            className="flex items-center gap-2 px-2.5 py-1.5 mb-2 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all cursor-pointer group"
            title="መገለጫ አሻሽል (Edit Profile)"
          >
            <img
              src={user.profilePicture || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=200'}
              alt={user.fullNameAmharic}
              className="w-8 h-8 rounded-full object-cover border border-amber-400 group-hover:scale-105 transition-transform"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-white truncate group-hover:text-amber-300 transition-colors">{user.fullNameAmharic}</p>
              <p className="text-[9px] text-amber-400 font-medium truncate">{user.role}</p>
            </div>
          </div>
        )}

        {/* Collapsed view clickable avatar */}
        {collapsed && !mobileMenuOpen && (
          <div 
            onClick={() => setActiveTab('edit-profile')}
            className="flex justify-center mb-2 cursor-pointer hover:scale-110 transition-transform"
            title="መገለጫ አሻሽል (Edit Profile)"
          >
            <img
              src={user.profilePicture || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=200'}
              alt={user.fullNameAmharic}
              className="w-8 h-8 rounded-full object-cover border border-amber-400"
            />
          </div>
        )}

        <button
          onClick={onLogout}
          className="w-full flex items-center gap-3.5 px-3 py-2.5 rounded-xl text-sm font-medium text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-all cursor-pointer"
        >
          <LogOut className="w-5 h-5 shrink-0 text-red-400" />
          {(!collapsed || mobileMenuOpen) && <span>ውጣ (Logout)</span>}
        </button>
      </div>
    </aside>
  );
}
