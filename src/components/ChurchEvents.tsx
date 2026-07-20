/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Plus,
  Megaphone,
  Clock,
  MapPin,
  X,
  AlertTriangle,
  CheckCircle2
} from 'lucide-react';
import { Announcement, ChurchEvent } from '../types';
import { LocalDB } from '../data';
import { triggerToast } from './Toast';
import { TelegramService } from '../utils/telegram';

interface ChurchEventsProps {
  userRole: string;
}

export default function ChurchEvents({ userRole }: ChurchEventsProps) {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [events, setEvents] = useState<ChurchEvent[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [telegramLogs, setTelegramLogs] = useState<any[]>([]);

  // Manual broadcast form state
  const [manualTitle, setManualTitle] = useState('');
  const [manualBody, setManualBody] = useState('');
  const [manualAudience, setManualAudience] = useState<'ለሁሉም' | 'ለመምህራን' | 'ለተማሪዎች'>('ለሁሉም');

  // Modals state
  const [showAddAnnouncementModal, setShowAddAnnouncementModal] = useState(false);
  const [showAddEventModal, setShowAddEventModal] = useState(false);

  // Form State - Announcement
  const [newAnnouncement, setNewAnnouncement] = useState<Partial<Announcement>>({
    title: '',
    description: '',
    priority: 'መደበኛ',
    targetAudience: 'ለሁሉም',
    isPinned: false
  });

  // Form State - Event
  const [newEvent, setNewEvent] = useState<Partial<ChurchEvent>>({
    title: '',
    description: '',
    date: '',
    startTime: '',
    endTime: '',
    location: '',
    organizer: 'ሰንበት ትምህርት ቤት'
  });

  useEffect(() => {
    const loadData = () => {
      setAnnouncements(LocalDB.getAnnouncements());
      setEvents(LocalDB.getEvents());
      setStudents(LocalDB.getStudents());
      setTeachers(LocalDB.getTeachers());
      setTelegramLogs(LocalDB.getTelegramLogs());
    };

    loadData();
    window.addEventListener('sms-db-sync', loadData);
    return () => window.removeEventListener('sms-db-sync', loadData);
  }, []);

  const handleCreateAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAnnouncement.title || !newAnnouncement.description) {
      triggerToast('እባክዎ ርዕስ እና ዝርዝር መግለጫ ያስገቡ።', 'error');
      return;
    }

    const nextAnn: Announcement = {
      ...(newAnnouncement as Announcement),
      id: `ann-${Date.now()}`,
      authorId: 'u-1',
      publishDate: new Date().toISOString().split('T')[0],
      isPinned: newAnnouncement.isPinned || false
    };

    const updated = [nextAnn, ...announcements];
    LocalDB.saveAnnouncements(updated);
    setAnnouncements(updated);
    LocalDB.addLog('u-1', 'admin', 'አስተዳዳሪ', 'አዲስ ማስታወቂያ አወጣ', nextAnn.title);

    // Automatically trigger Telegram simulation broadcast using target audience
    let targetAud: 'ለሁሉም' | 'ለመምህራን' | 'ለተማሪዎች' = 'ለሁሉም';
    if (nextAnn.targetAudience === 'ለመምህራን') targetAud = 'ለመምህራን';
    if (nextAnn.targetAudience === 'ለተማሪዎች') targetAud = 'ለተማሪዎች';

    TelegramService.broadcast('ማስታወቂያ', nextAnn.title, nextAnn.description, targetAud);
    setTelegramLogs(LocalDB.getTelegramLogs());

    setShowAddAnnouncementModal(false);
    triggerToast('ማስታወቂያው በተሳካ ሁኔታ ተለጥፏል እና በቴሌግራም ተሰራጭቷል!', 'success');
  };

  const handleManualTelegramSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualTitle.trim() || !manualBody.trim()) {
      triggerToast('እባክዎ የቴሌግራም መልዕክት ርዕስ እና ዝርዝር መግለጫ ያስገቡ።', 'error');
      return;
    }

    const result = TelegramService.broadcast('ማስታወቂያ', manualTitle, manualBody, manualAudience);
    
    if (result.totalSent === 0) {
      triggerToast('በዚህ ምድብ የተመዘገበ የቴሌግራም መለያ ያለው ተማሪ ወይም መምህር አልተገኘም!', 'error');
    } else {
      triggerToast(`በተሳካ ሁኔታ ለ ${result.totalSent} ተጠቃሚዎች በቴሌግራም ተልኳል!`, 'success');
      setManualTitle('');
      setManualBody('');
      setTelegramLogs(LocalDB.getTelegramLogs());
    }
  };

  const handleCreateEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEvent.title || !newEvent.date || !newEvent.location) {
      triggerToast('እባክዎ ርዕስ፣ ቀን እና ቦታ ያስገቡ።', 'error');
      return;
    }

    const nextEv: ChurchEvent = {
      ...(newEvent as ChurchEvent),
      id: `ev-${Date.now()}`
    };

    const updated = [...events, nextEv];
    LocalDB.saveEvents(updated);
    setEvents(updated);
    LocalDB.addLog('u-1', 'admin', 'አስተዳዳሪ', 'አዲስ የቤተክርስቲያን መርሃግብር መዘገበ', nextEv.title);

    setShowAddEventModal(false);
    triggerToast('መርሃግብሩ በተሳካ ሁኔታ ተመዝግቧል!', 'success');
  };

  // Map userRoles to allowable visibility filters for announcements
  const visibleAnnouncements = announcements.filter((ann) => {
    if (userRole === 'አስተዳዳሪ' || userRole === 'ሱፐር አስተዳዳሪ' || userRole === 'ዋና መምህር') {
      return true;
    }
    if (userRole === 'መምህር') {
      return ann.targetAudience === 'ለሁሉም' || ann.targetAudience === 'ለመምህራን';
    }
    if (userRole === 'ወላጅ') {
      return ann.targetAudience === 'ለሁሉም' || ann.targetAudience === 'ለወላጆች';
    }
    if (userRole === 'ተማሪ') {
      return ann.targetAudience === 'ለሁሉም' || ann.targetAudience === 'ለተማሪዎች';
    }
    return ann.targetAudience === 'ለሁሉም';
  });

  return (
    <div className="space-y-6 font-sans text-slate-800">
      
      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h1 className="text-xl md:text-2xl font-black text-slate-800 tracking-tight flex items-center gap-2">
            <Megaphone className="w-7 h-7 text-blue-950" />
            የሰንበት ት/ቤት መርሃግብራት እና ማስታወቂያዎች
          </h1>
          <p className="text-xs text-slate-500">ዓಮታዊ እና ወርሃዊ በዓላት፣ ልዩ መርሃግብራት፣ ስልጠናዎች እና አስቸኳይ የሰንበት ትምህርት ቤት ማስታወቂያዎች</p>
        </div>

        {userRole !== 'ወላጅ' && userRole !== 'ተማሪ' && (
          <div className="flex gap-2 shrink-0">
            <button
              onClick={() => {
                setNewAnnouncement({
                  title: '',
                  description: '',
                  priority: 'መደበኛ',
                  targetAudience: 'ለሁሉም',
                  isPinned: false
                });
                setShowAddAnnouncementModal(true);
              }}
              className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black rounded-xl text-xs flex items-center gap-1.5 shadow cursor-pointer"
            >
              <Megaphone className="w-4 h-4" />
              ማስታወቂያ ልጠፍ
            </button>

            <button
              onClick={() => {
                setNewEvent({
                  title: '',
                  description: '',
                  date: '',
                  startTime: '',
                  endTime: '',
                  location: '',
                  organizer: 'ሰንበት ትምህርት ቤት'
                });
                setShowAddEventModal(true);
              }}
              className="px-4 py-2 bg-blue-950 hover:bg-blue-900 text-amber-300 font-black rounded-xl text-xs flex items-center gap-1.5 shadow cursor-pointer"
            >
              <Plus className="w-4.5 h-4.5" />
              አዲስ መርሃግብር መዝግብ
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Col: Announcements feed */}
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-sm font-extrabold text-blue-950 flex items-center gap-2 border-b border-slate-100 pb-2">
            <Megaphone className="w-4.5 h-4.5 text-amber-500" />
            የቅርብ ጊዜ ማስታወቂያዎች (Sunday School Feed)
          </h2>

          <div className="space-y-4">
            {visibleAnnouncements.length > 0 ? (
              visibleAnnouncements.map((ann) => (
                <div
                  key={ann.id}
                  className="bg-white rounded-3xl p-5 border border-slate-150 shadow-sm space-y-3 relative overflow-hidden hover:translate-x-1 transition-transform"
                >
                  {/* Category color indicator */}
                  <span
                    className={`absolute top-0 left-0 bottom-0 w-2.5 ${
                      ann.priority === 'አስቸኳይ' || ann.priority === 'ቀይ መስመር' ? 'bg-red-500' : 'bg-blue-900'
                    }`}
                  ></span>

                  <div className="pl-3 space-y-2">
                    <div className="flex items-start justify-between">
                      <div className="space-y-0.5">
                        <h3 className="font-extrabold text-slate-800 text-sm leading-snug">{ann.title}</h3>
                        <p className="text-[10px] text-slate-400 font-bold">የተለጠፈበት ዕለት፦ {ann.publishDate}</p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${
                          ann.priority === 'አስቸኳይ' || ann.priority === 'ቀይ መስመር'
                            ? 'bg-red-50 text-red-600 border border-red-100'
                            : 'bg-blue-50 text-blue-900 border border-blue-100'
                        }`}
                      >
                        {ann.priority}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">{ann.description}</p>

                    <div className="flex items-center justify-between text-[10px] text-slate-400 font-semibold pt-2 border-t border-slate-50">
                      <span>ዒላማ ቡድን፦ <strong className="text-amber-800">{ann.targetAudience}</strong></span>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-center py-10 text-slate-400 text-xs">ምንም የቅርብ ጊዜ ማስታወቂያ የለም።</p>
            )}
          </div>
        </div>

        {/* Right Col: Event Calendar list */}
        <div className="space-y-4">
          <h2 className="text-sm font-extrabold text-blue-950 flex items-center gap-2 border-b border-slate-100 pb-2">
            <Calendar className="w-4.5 h-4.5 text-blue-950" />
            የጉባኤ መርሃግብር እና የቀን መቁጠሪያ
          </h2>

          <div className="space-y-3">
            {events.map((ev) => (
              <div
                key={ev.id}
                className="bg-white rounded-3xl p-4 border border-slate-150 shadow-sm space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[9px] font-extrabold text-blue-900 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-full inline-block mb-1">
                      {ev.organizer}
                    </span>
                    <h3 className="font-extrabold text-slate-800 text-xs leading-snug">{ev.title}</h3>
                  </div>
                  <div className="text-center bg-slate-50 border border-slate-150 p-2 rounded-xl shrink-0">
                    <span className="block text-[8px] font-bold text-slate-400">ቀን</span>
                    <strong className="text-xs font-mono font-black text-slate-700">{ev.date.split('-')[2] || '01'}</strong>
                  </div>
                </div>

                <p className="text-[11px] text-slate-500 leading-relaxed">{ev.description}</p>

                <div className="text-[10px] text-slate-500 space-y-1.5 border-t border-slate-50 pt-2 font-medium">
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span>ሰዓት፦ <strong className="text-slate-700 font-mono">{ev.startTime} - {ev.endTime || 'የተወሰነ ሰዓት'}</strong></span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    <span className="truncate">ቦታ፦ <strong className="text-slate-700">{ev.location}</strong></span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Telegram Broadcast & Logs Console */}
          <div className="bg-slate-900 text-slate-100 rounded-3xl p-5 border border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <svg className="w-5 h-5 text-blue-400 fill-current" viewBox="0 0 24 24">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69.01-.03.01-.14-.07-.2-.08-.06-.19-.04-.27-.02-.12.02-1.96 1.24-5.54 3.65-.52.36-.97.53-1.34.52-.42-.01-1.21-.24-1.8-.43-.72-.24-1.3-.37-1.25-.78.03-.22.33-.44.9-.68 3.52-1.53 5.87-2.54 7.05-3.03 3.36-1.39 4.06-1.63 4.51-1.64.1 0 .32.02.46.14.12.1.15.24.17.34-.01.07.01.18-.01.25z"/>
                </svg>
                <h2 className="text-xs font-black uppercase tracking-wider text-blue-400">ቴሌግራም መልዕክት ማሰራጫ (Bot)</h2>
              </div>
              <span className="text-[10px] bg-blue-950 text-blue-300 font-extrabold px-2.5 py-1 rounded-full border border-blue-900">
                ቁጥጥር ማዕከል
              </span>
            </div>

            {/* Stats counts */}
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="bg-slate-950/60 p-2.5 rounded-2xl border border-slate-800/80">
                <span className="block text-slate-400 font-medium">የተማሪዎች መለያ</span>
                <strong className="text-sm font-black text-white font-mono">
                  {students.filter(s => s.telegramUsername).length}
                </strong>
              </div>
              <div className="bg-slate-950/60 p-2.5 rounded-2xl border border-slate-800/80">
                <span className="block text-slate-400 font-medium">የመምህራን መለያ</span>
                <strong className="text-sm font-black text-white font-mono">
                  {teachers.filter(t => t.telegramUsername).length}
                </strong>
              </div>
            </div>

            {/* Quick Broadcast Form */}
            {userRole !== 'ወላጅ' && userRole !== 'ተማሪ' && (
              <form onSubmit={handleManualTelegramSubmit} className="space-y-3 bg-slate-950/40 p-4 rounded-2xl border border-slate-850">
                <h3 className="text-[11px] font-bold text-amber-300">አስቸኳይ የቴሌግራም መልዕክት መላኪያ</h3>
                
                <div className="space-y-1">
                  <input
                    type="text"
                    required
                    value={manualTitle}
                    onChange={(e) => setManualTitle(e.target.value)}
                    placeholder="የመልዕክቱ አጭር ርዕስ..."
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-[11px] text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div className="space-y-1">
                  <textarea
                    required
                    rows={2}
                    value={manualBody}
                    onChange={(e) => setManualBody(e.target.value)}
                    placeholder="የመልዕክቱ ሙሉ ዝርዝር መግለጫ..."
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-[11px] text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 resize-none"
                  />
                </div>

                <div className="flex gap-2 items-center justify-between">
                  <select
                    value={manualAudience}
                    onChange={(e) => setManualAudience(e.target.value as any)}
                    className="bg-slate-900 border border-slate-800 text-slate-300 text-[10px] rounded-lg px-2 py-1.5 focus:outline-none"
                  >
                    <option value="ለሁሉም">ለሁሉም</option>
                    <option value="ለተማሪዎች">ለተማሪዎች ብቻ</option>
                    <option value="ለመምህራን">ለመምህራን ብቻ</option>
                  </select>

                  <button
                    type="submit"
                    className="px-3.5 py-1.5 bg-blue-500 hover:bg-blue-600 text-slate-950 font-black text-[10px] rounded-lg shadow transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    መልዕክት በትነህ
                  </button>
                </div>
              </form>
            )}

            {/* Recent Telegram logs console */}
            <div className="space-y-2">
              <h3 className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">የቅርብ ጊዜ መላኪያ መዝገቦች (Logs)</h3>
              <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                {telegramLogs.length > 0 ? (
                  telegramLogs.map((log) => (
                    <div key={log.id} className="p-2 bg-slate-950 rounded-xl border border-slate-900 text-[10px] space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-blue-400 font-extrabold">{log.recipient}</span>
                        <span className="text-slate-500 font-mono text-[8px]">
                          {new Date(log.timestamp).toLocaleTimeString('am-ET', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className="text-slate-300 line-clamp-2 leading-relaxed">{log.message}</p>
                      <div className="flex justify-between items-center text-[8px] pt-1 text-slate-500 border-t border-slate-900/50">
                        <span>ዒላማ፦ <strong className="text-slate-400">{log.role}</strong> ({log.type})</span>
                        <span className="text-green-400 font-extrabold flex items-center gap-1 font-mono">
                          ● {log.status}
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-center py-4 text-slate-500 text-[10px]">ምንም የቴሌግራም መልዕክት አልተላከም።</p>
                )}
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* MODAL 1: Create Announcement Form */}
      {showAddAnnouncementModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <form onSubmit={handleCreateAnnouncement} className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden">
            <div className="bg-gradient-to-r from-blue-950 to-blue-900 p-5 text-white flex items-center justify-between shrink-0">
              <h2 className="text-sm font-extrabold flex items-center gap-1.5">
                <Megaphone className="w-5 h-5 text-amber-400" />
                አዲስ ማስታወቂያ መለጠፊያ ፎርም
              </h2>
              <button type="button" onClick={() => setShowAddAnnouncementModal(false)} className="text-white">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs text-slate-700">
              <div className="space-y-1">
                <label className="block font-semibold">የማስታወቂያው ርዕስ *</label>
                <input
                  type="text"
                  required
                  value={newAnnouncement.title || ''}
                  onChange={(e) => setNewAnnouncement({ ...newAnnouncement, title: e.target.value })}
                  placeholder="ርዕስ"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-800 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block font-semibold">ቅድሚያ ደረጃ (Priority) *</label>
                  <select
                    value={newAnnouncement.priority || 'መደበኛ'}
                    onChange={(e) => setNewAnnouncement({ ...newAnnouncement, priority: e.target.value as any })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5"
                  >
                    <option value="መደበኛ">መደበኛ</option>
                    <option value="አስፈላጊ">አስፈላጊ</option>
                    <option value="አስቸኳይ">አስቸኳይ</option>
                    <option value="ቀይ መስመር">ቀይ መስመር</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block font-semibold">ዒላማ ተደራሽ (Audience) *</label>
                  <select
                    value={newAnnouncement.targetAudience || 'ለሁሉም'}
                    onChange={(e) => setNewAnnouncement({ ...newAnnouncement, targetAudience: e.target.value as any })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5"
                  >
                    <option value="ለሁሉም">ለሁሉም</option>
                    <option value="ለአስተዳዳሪዎች">ለአስተዳዳሪዎች</option>
                    <option value="ለመምህራን">ለመምህራን</option>
                    <option value="ለወላጆች">ለወላጆች</option>
                    <option value="ለተማሪዎች">ለተማሪዎች</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block font-semibold">ዝርዝር መግለጫ ይዘት *</label>
                <textarea
                  required
                  rows={4}
                  value={newAnnouncement.description || ''}
                  onChange={(e) => setNewAnnouncement({ ...newAnnouncement, description: e.target.value })}
                  placeholder="የማስታወቂያውን ይዘት እዚህ ይጻፉ..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-none"
                ></textarea>
              </div>
            </div>

            <div className="bg-slate-50 border-t border-slate-100 p-4 flex justify-end gap-2 text-xs">
              <button
                type="button"
                onClick={() => setShowAddAnnouncementModal(false)}
                className="px-4 py-2 bg-white border border-slate-200 text-slate-600 font-bold rounded-xl cursor-pointer"
              >
                ይቅር
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-blue-950 hover:bg-blue-900 text-amber-300 font-extrabold rounded-xl shadow cursor-pointer"
              >
                ማስታወቂያ ልጥፍ
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 2: Create ChurchEvent Form */}
      {showAddEventModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <form onSubmit={handleCreateEvent} className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden">
            <div className="bg-gradient-to-r from-blue-950 to-blue-900 p-5 text-white flex items-center justify-between shrink-0">
              <h2 className="text-sm font-extrabold flex items-center gap-1.5">
                <Calendar className="w-5 h-5 text-amber-400" />
                አዲስ የሰንበት ት/ቤት መርሃግብር መመዝገቢያ
              </h2>
              <button type="button" onClick={() => setShowAddEventModal(false)} className="text-white">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs text-slate-700">
              <div className="space-y-1">
                <label className="block font-semibold">የመርሃግብሩ ስም (Title) *</label>
                <input
                  type="text"
                  required
                  value={newEvent.title || ''}
                  onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })}
                  placeholder="ለምሳሌ: ልዩ የወላጆች እና የሰንበት ት/ቤት ተማሪዎች ጉባኤ"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-800 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block font-semibold">የመርሃግብሩ ቀን (Date) *</label>
                  <input
                    type="date"
                    required
                    value={newEvent.date || ''}
                    onChange={(e) => setNewEvent({ ...newEvent, date: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block font-semibold">የሚያዘጋጀው ክፍል (Organizer) *</label>
                  <input
                    type="text"
                    required
                    value={newEvent.organizer || ''}
                    onChange={(e) => setNewEvent({ ...newEvent, organizer: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block font-semibold">መጀመሪያ ሰዓት *</label>
                  <input
                    type="time"
                    required
                    value={newEvent.startTime || ''}
                    onChange={(e) => setNewEvent({ ...newEvent, startTime: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block font-semibold">የሚካሄድበት ቦታ *</label>
                  <input
                    type="text"
                    required
                    value={newEvent.location || ''}
                    onChange={(e) => setNewEvent({ ...newEvent, location: e.target.value })}
                    placeholder="ለምሳሌ: በዋናው አዳራሽ"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block font-semibold">የመርሃግብሩ ማጠቃለያ / አስተያየት</label>
                <textarea
                  rows={3}
                  value={newEvent.description || ''}
                  onChange={(e) => setNewEvent({ ...newEvent, description: e.target.value })}
                  placeholder="መርሃግብሩን አስመልክቶ ማስታወሻ..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-none"
                ></textarea>
              </div>
            </div>

            <div className="bg-slate-50 border-t border-slate-100 p-4 flex justify-end gap-2 text-xs">
              <button
                type="button"
                onClick={() => setShowAddEventModal(false)}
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
