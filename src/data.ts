/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  User,
  Student,
  Teacher,
  Parent,
  Class,
  AttendanceRecord,
  Exam,
  ExamResult,
  Certificate,
  ChurchEvent,
  Announcement,
  AuditLog,
  AppSettings,
  UserRole,
  AccountStatus,
  AttendanceStatus,
  ExamType,
  Course
} from './types';
import { isFirebaseActive, syncDocToCloud, syncSingleCollection } from './firebase';


// Migration to clear old local storage mock data on first load
if (typeof window !== 'undefined' && !localStorage.getItem('sms_db_cleared_v4')) {
  localStorage.clear();
  localStorage.setItem('sms_db_cleared_v4', 'true');
}

/// Default App Settings
export const defaultSettings: AppSettings = {
  applicationName: 'ፍሬ ሃይማኖት ሰንበት ትምህርት ቤት የተማሪዎች አስተዳደር ስርዓት',
  churchName: 'አሸዋ ሜዳ ደብረ መንክራት መድሃኒአለም እና ቅዱስ ሚካኤል ቤተክርስቲያን',
  churchAddress: 'አዲስ አበባ፣ ኢትዮጵያ',
  phoneNumber: '+251 11 551 1234',
  email: 'stefanos.sunday@gmail.com',
  website: 'www.stefanos-sunday.org',
  gradingSystem: [
    { grade: 'A+', minScore: 95, maxScore: 100 },
    { grade: 'A', minScore: 85, maxScore: 94 },
    { grade: 'B+', minScore: 80, maxScore: 84 },
    { grade: 'B', minScore: 70, maxScore: 79 },
    { grade: 'C+', minScore: 65, maxScore: 69 },
    { grade: 'C', minScore: 55, maxScore: 64 },
    { grade: 'D', minScore: 50, maxScore: 54 },
    { grade: 'F', minScore: 0, maxScore: 49 }
  ],
  attendanceRules: {
    minAttendancePercentForCertificate: 80,
    maxLateMinutesBeforeAbsent: 15
  }
};

// Seed Users (Only Super Admin remains)
export const seedUsers: User[] = [
  {
    id: 'u-1',
    username: 'superadmin',
    email: 'superadmin@stefanos.org',
    fullNameAmharic: 'ኃይለ ሚካኤል ደረጀ',
    fullNameEnglish: 'Haile Michael Dereje',
    role: UserRole.SUPER_ADMIN,
    status: AccountStatus.ACTIVE,
    phoneNumber: '+251 911 12 34 56',
    churchName: 'አሸዋ ሜዳ ደብረ መንክራት መድሃኒአለም እና ቅዱስ ሚካኤል ቤተክርስቲያን',
    baptismalName: 'ገብረ ክርስቶስ',
    profilePicture: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=200',
    lastLogin: '2026-07-17T11:00:00-07:00',
    password: 'superadmin',
    createdAt: '2026-01-10T08:30:00-07:00'
  }
];

// Seed Classes (Empty)
export const seedClasses: Class[] = [];

// Seed Teachers (Empty)
export const seedTeachers: Teacher[] = [];

// Seed Parents (Empty)
export const seedParents: Parent[] = [];

// Seed Students (Empty)
export const seedStudents: Student[] = [];

// Seed Attendance (Empty)
export const seedAttendance: AttendanceRecord[] = [];

// Seed Courses (Empty)
export const seedCourses: Course[] = [];

// Seed Exams (Empty)
export const seedExams: Exam[] = [];

// Seed Exam Results (Empty)
export const seedExamResults: ExamResult[] = [];

// Seed Certificates (Empty)
export const seedCertificates: Certificate[] = [];

// Seed Church Events (Empty)
export const seedChurchEvents: ChurchEvent[] = [];

// Seed Announcements (Empty)
export const seedAnnouncements: Announcement[] = [];

// Seed Audit Logs
export const seedAuditLogs: AuditLog[] = [
  {
    id: 'log-1',
    timestamp: '2026-07-17T11:00:00-07:00',
    userId: 'u-1',
    username: 'superadmin',
    role: 'ሱፐር አስተዳዳሪ',
    ipAddress: '197.156.12.84',
    browser: 'Chrome 125.0',
    action: 'የስርዓት መግቢያ (Login) ተሳክቷል',
    affectedRecord: 'ኃይለ ሚካኤል ደረጀ'
  }
];

// React State Emulator & CRUD persistence
const STORE_KEYS = {
  USERS: 'sms_users',
  STUDENTS: 'sms_students',
  TEACHERS: 'sms_teachers',
  PARENTS: 'sms_parents',
  CLASSES: 'sms_classes',
  ATTENDANCE: 'sms_attendance',
  EXAMS: 'sms_exams',
  RESULTS: 'sms_results',
  CERTIFICATES: 'sms_certificates',
  EVENTS: 'sms_events',
  ANNOUNCEMENTS: 'sms_announcements',
  LOGS: 'sms_logs',
  SETTINGS: 'sms_settings',
  LOGGED_IN_USER: 'sms_logged_in_user',
  COURSES: 'sms_courses'
};

// Local storage helpers
function getStored<T>(key: string, defaultValue: T): T {
  if (typeof window === 'undefined') return defaultValue;
  try {
    const val = localStorage.getItem(key);
    if (val === null) {
      localStorage.setItem(key, JSON.stringify(defaultValue));
      return defaultValue;
    }
    return JSON.parse(val);
  } catch (e) {
    return defaultValue;
  }
}

function setStored<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error('Error saving to localStorage', e);
  }
}

// Memory database object to access everything reactively
export class LocalDB {
  static initializeDatabase() {
    if (typeof window === 'undefined') return;
    const collections = [
      { key: STORE_KEYS.USERS, val: seedUsers },
      { key: STORE_KEYS.STUDENTS, val: seedStudents },
      { key: STORE_KEYS.TEACHERS, val: seedTeachers },
      { key: STORE_KEYS.PARENTS, val: seedParents },
      { key: STORE_KEYS.CLASSES, val: seedClasses },
      { key: STORE_KEYS.ATTENDANCE, val: seedAttendance },
      { key: STORE_KEYS.EXAMS, val: seedExams },
      { key: STORE_KEYS.RESULTS, val: seedExamResults },
      { key: STORE_KEYS.CERTIFICATES, val: seedCertificates },
      { key: STORE_KEYS.EVENTS, val: seedChurchEvents },
      { key: STORE_KEYS.ANNOUNCEMENTS, val: seedAnnouncements },
      { key: STORE_KEYS.LOGS, val: seedAuditLogs },
      { key: STORE_KEYS.SETTINGS, val: defaultSettings },
      { key: STORE_KEYS.COURSES, val: seedCourses }
    ];

    collections.forEach(({ key, val }) => {
      if (localStorage.getItem(key) === null) {
        localStorage.setItem(key, JSON.stringify(val));
      }
    });
  }

  static syncArrayToCloud(colName: string, items: any[]) {
    syncSingleCollection(colName, items);
  }

  static syncSettingsToCloud(settings: AppSettings) {
    syncSingleCollection('sms_settings', settings);
  }

  static getUsers(): User[] {
    return getStored<User[]>(STORE_KEYS.USERS, seedUsers);
  }
  static saveUsers(data: User[]) {
    setStored(STORE_KEYS.USERS, data);
    this.syncArrayToCloud('sms_users', data);
  }

  static getStudents(): Student[] {
    return getStored<Student[]>(STORE_KEYS.STUDENTS, seedStudents);
  }
  static saveStudents(data: Student[]) {
    setStored(STORE_KEYS.STUDENTS, data);
    this.syncArrayToCloud('sms_students', data);
  }

  static getTeachers(): Teacher[] {
    return getStored<Teacher[]>(STORE_KEYS.TEACHERS, seedTeachers);
  }
  static saveTeachers(data: Teacher[]) {
    setStored(STORE_KEYS.TEACHERS, data);
    this.syncArrayToCloud('sms_teachers', data);
  }

  static getParents(): Parent[] {
    return getStored<Parent[]>(STORE_KEYS.PARENTS, seedParents);
  }
  static saveParents(data: Parent[]) {
    setStored(STORE_KEYS.PARENTS, data);
    this.syncArrayToCloud('sms_parents', data);
  }

  static getClasses(): Class[] {
    return getStored<Class[]>(STORE_KEYS.CLASSES, seedClasses);
  }
  static saveClasses(data: Class[]) {
    setStored(STORE_KEYS.CLASSES, data);
    this.syncArrayToCloud('sms_classes', data);
  }

  static getAttendance(): AttendanceRecord[] {
    return getStored<AttendanceRecord[]>(STORE_KEYS.ATTENDANCE, seedAttendance);
  }
  static saveAttendance(data: AttendanceRecord[]) {
    setStored(STORE_KEYS.ATTENDANCE, data);
    this.syncArrayToCloud('sms_attendance', data);
  }

  static getExams(): Exam[] {
    return getStored<Exam[]>(STORE_KEYS.EXAMS, seedExams);
  }
  static saveExams(data: Exam[]) {
    setStored(STORE_KEYS.EXAMS, data);
    this.syncArrayToCloud('sms_exams', data);
  }

  static getResults(): ExamResult[] {
    return getStored<ExamResult[]>(STORE_KEYS.RESULTS, seedExamResults);
  }
  static saveResults(data: ExamResult[]) {
    setStored(STORE_KEYS.RESULTS, data);
    this.syncArrayToCloud('sms_results', data);
  }

  static getCertificates(): Certificate[] {
    return getStored<Certificate[]>(STORE_KEYS.CERTIFICATES, seedCertificates);
  }
  static saveCertificates(data: Certificate[]) {
    setStored(STORE_KEYS.CERTIFICATES, data);
    this.syncArrayToCloud('sms_certificates', data);
  }

  static getEvents(): ChurchEvent[] {
    return getStored<ChurchEvent[]>(STORE_KEYS.EVENTS, seedChurchEvents);
  }
  static saveEvents(data: ChurchEvent[]) {
    setStored(STORE_KEYS.EVENTS, data);
    this.syncArrayToCloud('sms_events', data);
  }

  static getAnnouncements(): Announcement[] {
    return getStored<Announcement[]>(STORE_KEYS.ANNOUNCEMENTS, seedAnnouncements);
  }
  static saveAnnouncements(data: Announcement[]) {
    setStored(STORE_KEYS.ANNOUNCEMENTS, data);
    this.syncArrayToCloud('sms_announcements', data);
  }

  static getLogs(): AuditLog[] {
    return getStored<AuditLog[]>(STORE_KEYS.LOGS, seedAuditLogs);
  }
  static saveLogs(data: AuditLog[]) {
    setStored(STORE_KEYS.LOGS, data);
    this.syncArrayToCloud('sms_logs', data);
  }

  static getCourses(): Course[] {
    return getStored<Course[]>(STORE_KEYS.COURSES, seedCourses);
  }
  static saveCourses(data: Course[]) {
    setStored(STORE_KEYS.COURSES, data);
    this.syncArrayToCloud('sms_courses', data);
  }

  static getSettings(): AppSettings {
    return getStored<AppSettings>(STORE_KEYS.SETTINGS, defaultSettings);
  }
  static saveSettings(data: AppSettings) {
    setStored(STORE_KEYS.SETTINGS, data);
    this.syncSettingsToCloud(data);
  }


  static getLoggedInUser(): User | null {
    return getStored<User | null>(STORE_KEYS.LOGGED_IN_USER, null);
  }
  static saveLoggedInUser(user: User | null) {
    setStored(STORE_KEYS.LOGGED_IN_USER, user);
  }

  static addLog(userId: string, username: string, role: string, action: string, affectedRecord?: string) {
    const logs = this.getLogs();
    const newLog: AuditLog = {
      id: 'log-' + Date.now(),
      timestamp: new Date().toISOString(),
      userId,
      username,
      role,
      ipAddress: '197.156.12.' + Math.floor(Math.random() * 254),
      browser: 'Chrome/WebKit Preview',
      action,
      affectedRecord
    };
    logs.unshift(newLog);
    this.saveLogs(logs);
  }

  static getTelegramLogs(): { id: string; timestamp: string; recipient: string; role: string; type: string; message: string; status: 'Sent' | 'Failed' }[] {
    return getStored<any[]>('sms_telegram_logs', [
      {
        id: 'tlog-1',
        timestamp: '2026-07-16T14:30:00.000Z',
        recipient: '@marta_kidane',
        role: 'ተማሪ',
        type: 'ማስታወቂያ',
        message: 'ማሳሰቢያ፡ ነገ ቅዳሜ ከቀኑ 7:00 ጀምሮ የሰንበት ትምህርት ቤት አጠቃላይ ጽዳት ስላለ ሁላችሁም እንድትገኙ።',
        status: 'Sent'
      },
      {
        id: 'tlog-2',
        timestamp: '2026-07-15T09:15:00.000Z',
        recipient: '@abreham_g',
        role: 'መምህር',
        type: 'ክፍል (Class)',
        message: 'አዲስ የክፍል መርሐ ግብር ተመድቦልዎታል፡ ቅዱስ ያሬድ ክፍል እሁድ ጧት 2:30።',
        status: 'Sent'
      }
    ]);
  }

  static saveTelegramLogs(data: any[]) {
    setStored('sms_telegram_logs', data);
  }

  static resetDatabase() {
    setStored(STORE_KEYS.USERS, seedUsers);
    setStored(STORE_KEYS.STUDENTS, seedStudents);
    setStored(STORE_KEYS.TEACHERS, seedTeachers);
    setStored(STORE_KEYS.PARENTS, seedParents);
    setStored(STORE_KEYS.CLASSES, seedClasses);
    setStored(STORE_KEYS.ATTENDANCE, seedAttendance);
    setStored(STORE_KEYS.EXAMS, seedExams);
    setStored(STORE_KEYS.RESULTS, seedExamResults);
    setStored(STORE_KEYS.CERTIFICATES, seedCertificates);
    setStored(STORE_KEYS.EVENTS, seedChurchEvents);
    setStored(STORE_KEYS.ANNOUNCEMENTS, seedAnnouncements);
    setStored(STORE_KEYS.LOGS, seedAuditLogs);
    setStored(STORE_KEYS.SETTINGS, defaultSettings);
    setStored(STORE_KEYS.COURSES, seedCourses);
    setStored(STORE_KEYS.LOGGED_IN_USER, null);
  }
}
