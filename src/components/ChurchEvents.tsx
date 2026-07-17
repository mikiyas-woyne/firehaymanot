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

interface ChurchEventsProps {
  userRole: string;
}

export default function ChurchEvents({ userRole }: ChurchEventsProps) {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [events, setEvents] = useState<ChurchEvent[]>([]);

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
    setAnnouncements(LocalDB.getAnnouncements());
    setEvents(LocalDB.getEvents());
  }, []);

  const handleCreateAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAnnouncement.title || !newAnnouncement.description) {
      alert('እባክዎ ርዕስ እና ዝርዝር መግለጫ ያስገቡ።');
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

    setShowAddAnnouncementModal(false);
    alert('ማስታወቂያው በተሳካ ሁኔታ ተለጥፏል!');
  };

  const handleCreateEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEvent.title || !newEvent.date || !newEvent.location) {
      alert('እባክዎ ርዕስ፣ ቀን እና ቦታ ያስገቡ።');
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
    alert('መርሃግብሩ በተሳካ ሁኔታ ተመዝግቧል!');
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
