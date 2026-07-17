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

// Default App Settings
export const defaultSettings: AppSettings = {
  applicationName: 'ፍሬ ሃይማኖት ሰንበት ትምህርት ቤት የተማሪዎች አስተዳደር ስርዓት',
  churchName: 'ደብረ ሰላም ቅዱስ እስጢፋኖስ ቤተ ክርስቲያን',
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

// Seed Users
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
    churchName: 'ደብረ ሰላም ቅዱስ እስጢፋኖስ ቤተ ክርስቲያን',
    baptismalName: 'ገብረ ክርስቶስ',
    profilePicture: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=200',
    lastLogin: '2026-07-17T11:00:00-07:00',
    createdAt: '2026-01-10T08:30:00-07:00'
  },
  {
    id: 'u-2',
    username: 'admin',
    email: 'admin@stefanos.org',
    fullNameAmharic: 'ማርታ አሸናፊ',
    fullNameEnglish: 'Martha Ashenafi',
    role: UserRole.ADMIN,
    status: AccountStatus.ACTIVE,
    phoneNumber: '+251 920 45 67 89',
    churchName: 'ደብረ ሰላም ቅዱስ እስጢፋኖስ ቤተ ክርስቲያን',
    baptismalName: 'ወለተ ማርያም',
    profilePicture: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=200',
    lastLogin: '2026-07-17T10:15:00-07:00',
    createdAt: '2026-01-12T09:00:00-07:00'
  },
  {
    id: 'u-3',
    username: 'director',
    email: 'director@stefanos.org',
    fullNameAmharic: 'ቀሲስ ኪሩቤል ደጀኔ',
    fullNameEnglish: 'Kesis Cherubiel Dejene',
    role: UserRole.DIRECTOR,
    status: AccountStatus.ACTIVE,
    phoneNumber: '+251 911 88 99 00',
    churchName: 'ደብረ ሰላም ቅዱስ እስጢፋኖስ ቤተ ክርስቲያን',
    baptismalName: 'ወልደ ጊዮርጊስ',
    profilePicture: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&q=80&w=200',
    lastLogin: '2026-07-16T15:30:00-07:00',
    createdAt: '2026-01-15T10:00:00-07:00'
  },
  {
    id: 'u-4',
    username: 'teacher1',
    email: 'yared.tesfaye@stefanos.org',
    fullNameAmharic: 'ዲያቆን ያሬድ ተስፋዬ',
    fullNameEnglish: 'Deacon Yared Tesfaye',
    role: UserRole.TEACHER,
    status: AccountStatus.ACTIVE,
    phoneNumber: '+251 912 33 44 55',
    churchName: 'ደብረ ሰላም ቅዱስ እስጢፋኖስ ቤተ ክርስቲያን',
    baptismalName: 'ገብረ ያሬድ',
    profilePicture: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&q=80&w=200',
    lastLogin: '2026-07-17T09:00:00-07:00',
    createdAt: '2026-02-01T08:00:00-07:00'
  },
  {
    id: 'u-5',
    username: 'parent1',
    email: 'zenebe.weldeyes@gmail.com',
    fullNameAmharic: 'አቶ ዘነበ ወልደየስ',
    fullNameEnglish: 'Zenebe Weldeyes',
    role: UserRole.PARENT,
    status: AccountStatus.ACTIVE,
    phoneNumber: '+251 911 23 45 67',
    churchName: 'ደብረ ሰላም ቅዱስ እስጢፋኖስ ቤተ ክርስቲያን',
    baptismalName: 'ኃይለ መለኮት',
    profilePicture: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=200',
    lastLogin: '2026-07-15T18:45:00-07:00',
    createdAt: '2026-03-10T14:00:00-07:00'
  },
  {
    id: 'u-6',
    username: 'student1',
    email: 'samuel.zenebe@gmail.com',
    fullNameAmharic: 'ሳሙኤል ዘነበ',
    fullNameEnglish: 'Samuel Zenebe',
    role: UserRole.STUDENT,
    status: AccountStatus.ACTIVE,
    phoneNumber: '+251 915 55 66 77',
    churchName: 'ደብረ ሰላም ቅዱስ እስጢፋኖስ ቤተ ክርስቲያን',
    baptismalName: 'ወልደ ስላሴ',
    profilePicture: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=200',
    lastLogin: '2026-07-17T11:30:00-07:00',
    createdAt: '2026-03-12T10:00:00-07:00'
  }
];

// Seed Classes
export const seedClasses: Class[] = [
  {
    id: 'c-1',
    name: 'ቅዱስ ያሬድ ክፍል',
    ageGroup: 'ከ7-10 ዓመት',
    minAge: 7,
    maxAge: 10,
    description: 'የመጀመሪያ ደረጃ የዜማ እና የቤተክርስቲያን መሠረታዊ ዕውቀት ማስተማሪያ ክፍል።',
    maxCapacity: 30,
    assignedTeacherId: 't-1',
    assistantTeacherId: 't-3',
    roomNumber: 'A-102',
    floor: '1ኛ ፎቅ',
    classColor: '#1E3A8A',
    classIcon: 'Music'
  },
  {
    id: 'c-2',
    name: 'አቡነ ተክለሃይማኖት ክፍል',
    ageGroup: 'ከ11-14 ዓመት',
    minAge: 11,
    maxAge: 14,
    description: 'የመካከለኛ ደረጃ የሐዲስ ኪዳን ጥናት፣ የታሪክ እና የስርዓተ ማኅሌት ማስተማሪያ ክፍል።',
    maxCapacity: 25,
    assignedTeacherId: 't-2',
    roomNumber: 'B-204',
    floor: '2ኛ ፎቅ',
    classColor: '#B45309',
    classIcon: 'BookOpen'
  },
  {
    id: 'c-3',
    name: 'ቅድስት ክርስቶስ ሠምራ ክፍል',
    ageGroup: 'ከ15-18 ዓመት (የወጣቶች)',
    minAge: 15,
    maxAge: 18,
    description: 'የከፍተኛ ደረጃ ነገረ መለኮት፣ የአዋልድ መጻሕፍት እና የትርጓሜ ትምህርቶች መማሪያ ክፍል።',
    maxCapacity: 20,
    assignedTeacherId: 't-3',
    roomNumber: 'C-105',
    floor: 'ምድር ቤት',
    classColor: '#047857',
    classIcon: 'Award'
  }
];

// Seed Teachers
export const seedTeachers: Teacher[] = [
  {
    id: 't-1',
    teacherId: 'SMS-TC-1001',
    fullNameAmharic: 'ዲያቆን ያሬድ ተስፋዬ',
    fullNameEnglish: 'Deacon Yared Tesfaye',
    gender: 'ወንድ',
    dateOfBirth: '1995-04-12',
    age: 31,
    photo: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&q=80&w=200',
    phoneNumber: '+251 912 33 44 55',
    email: 'yared.tesfaye@stefanos.org',
    address: 'አዲስ አበባ፣ ፈረንሳይ ለጋሲዮን',
    baptismalName: 'ገብረ ያሬድ',
    churchName: 'ደብረ ሰላም ቅዱስ እስጢፋኖስ ቤተ ክርስቲያን',
    educationLevel: 'ዲግሪ በስነ መለኮት (Theology)',
    sundaySchoolExperienceYears: 8,
    spiritualServiceRole: 'ዲያቆን እና መሪ መምህር',
    assignedClassIds: ['c-1'],
    status: AccountStatus.ACTIVE,
    joiningDate: '2018-09-10'
  },
  {
    id: 't-2',
    teacherId: 'SMS-TC-1002',
    fullNameAmharic: 'መምህርት መሰረት ካሳ',
    fullNameEnglish: 'Teacher Meseret Kassa',
    gender: 'ሴት',
    dateOfBirth: '1992-08-22',
    age: 33,
    photo: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=200',
    phoneNumber: '+251 922 11 22 33',
    email: 'meseret.kassa@stefanos.org',
    address: 'አዲስ አበባ፣ ካዛንቺስ',
    baptismalName: 'ወለተ ማርያም',
    churchName: 'ደብረ ሰላም ቅዱስ እስጢፋኖስ ቤተ ክርስቲያን',
    educationLevel: 'ማስተርስ በስነ-ልሳን (Linguistics)',
    sundaySchoolExperienceYears: 10,
    spiritualServiceRole: 'መምህርት እና የመጽሐፍ ቅዱስ ጥናት አስተባባሪ',
    assignedClassIds: ['c-2'],
    status: AccountStatus.ACTIVE,
    joiningDate: '2016-10-05'
  },
  {
    id: 't-3',
    teacherId: 'SMS-TC-1003',
    fullNameAmharic: 'ዲያቆን ዮሐንስ ወልዴ',
    fullNameEnglish: 'Deacon Yohannes Wolde',
    gender: 'ወንድ',
    dateOfBirth: '1998-11-30',
    age: 27,
    photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200',
    phoneNumber: '+251 944 77 88 99',
    email: 'yohannes.wolde@stefanos.org',
    address: 'አዲስ አበባ፣ ቦሌ ክፍለ ከተማ',
    baptismalName: 'ወልደ ዮሐንስ',
    churchName: 'ደብረ ሰላም ቅዱስ እስጢፋኖስ ቤተ ክርስቲያን',
    educationLevel: 'ባችለር በሲቪል መሐንዲስ እና ዲፕሎማ በቅኔ',
    sundaySchoolExperienceYears: 4,
    spiritualServiceRole: 'ዲያቆን፣ የዜማ መምህር እና የበጎ ፈቃደኞች መሪ',
    assignedClassIds: ['c-1', 'c-3'],
    status: AccountStatus.ACTIVE,
    joiningDate: '2022-01-15'
  }
];

// Seed Parents
export const seedParents: Parent[] = [
  {
    id: 'p-1',
    parentId: 'SMS-PR-5001',
    fullNameAmharic: 'አቶ ዘነበ ወልደየስ',
    fullNameEnglish: 'Mr. Zenebe Weldeyes',
    gender: 'ወንድ',
    phoneNumber: '+251 911 23 45 67',
    alternativePhone: '+251 911 99 88 77',
    email: 'zenebe.weldeyes@gmail.com',
    occupation: 'ነጋዴ (Business Owner)',
    workplace: 'መርካቶ',
    homeAddress: 'አዲስ አበባ፣ ቂርቆስ ክፍለ ከተማ፣ የቤት ቁጥር 412',
    emergencyContactName: 'ወይዘሮ አስቴር በቀለ (እናት)',
    emergencyContactPhone: '+251 912 44 55 66',
    linkedStudentIds: ['st-1', 'st-4'],
    status: AccountStatus.ACTIVE
  },
  {
    id: 'p-2',
    parentId: 'SMS-PR-5002',
    fullNameAmharic: 'ወይዘሮ ዘውዲቱ በቀለ',
    fullNameEnglish: 'Mrs. Zewditu Bekele',
    gender: 'ሴት',
    phoneNumber: '+251 930 88 77 66',
    alternativePhone: '+251 922 44 55 11',
    email: 'zewditu.bekele@yahoo.com',
    occupation: 'የመንግስት ሰራተኛ (Public Servant)',
    workplace: 'የጤና ጥበቃ ሚኒስቴር',
    homeAddress: 'አዲስ አበባ፣ የካ ክፍለ ከተማ፣ የቤት ቁጥር 98',
    emergencyContactName: 'አቶ ካሳሁን ደበላ (ባል)',
    emergencyContactPhone: '+251 911 32 43 54',
    linkedStudentIds: ['st-2'],
    status: AccountStatus.ACTIVE
  },
  {
    id: 'p-3',
    parentId: 'SMS-PR-5003',
    fullNameAmharic: 'ዶ/ር በረከት አክሊሉ',
    fullNameEnglish: 'Dr. Bereket Aklilu',
    gender: 'ወንድ',
    phoneNumber: '+251 911 88 77 99',
    email: 'bereket.aklilu@blacklion.org',
    occupation: 'ሀኪም (Medical Doctor)',
    workplace: 'ጥቁር አንበሳ ሆስፒታል',
    homeAddress: 'አዲስ አበባ፣ ኮልፌ ቀራኒዮ፣ የቤት ቁጥር 1205',
    emergencyContactName: 'ወይዘሮ ሰላማዊት ታደሰ (ሚስት)',
    emergencyContactPhone: '+251 911 00 11 22',
    linkedStudentIds: ['st-3'],
    status: AccountStatus.ACTIVE
  }
];

// Seed Students
export const seedStudents: Student[] = [
  {
    id: 'st-1',
    studentId: 'SMS-ST-2001',
    fullNameAmharic: 'ሳሙኤል ዘነበ',
    fullNameEnglish: 'Samuel Zenebe',
    gender: 'ወንድ',
    dateOfBirth: '2015-05-18',
    age: 11,
    placeOfBirth: 'አዲስ አበባ',
    nationality: 'ኢትዮጵያዊ',
    baptismalName: 'ወልደ ስላሴ',
    baptismDate: '2015-06-27',
    churchName: 'ደብረ ሰላም ቅዱስ እስጢፋኖስ ቤተ ክርስቲያን',
    photo: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=200',
    fatherName: 'አቶ ዘነበ ወልደየስ',
    motherName: 'ወይዘሮ እመቤት በላይ',
    guardianName: 'አቶ ዘነበ ወልደየስ',
    guardianRelationship: 'አባት',
    guardianPhone: '+251 911 23 45 67',
    guardianEmail: 'zenebe.weldeyes@gmail.com',
    homeAddress: 'አዲስ አበባ፣ ቂርቆስ ክፍለ ከተማ፣ የቤት ቁጥር 412',
    region: 'አዲስ አበባ',
    city: 'አዲስ አበባ',
    subCity: 'ቂርቆስ',
    woreda: '04',
    houseNumber: '412',
    currentClassId: 'c-2',
    previousClassId: 'c-1',
    assignedTeacherId: 't-2',
    sundayServiceTime: 'ጠዋት 11:30 - 2:00 (ቅዳሴ)',
    isChoirMember: true,
    isDeacon: false,
    isReader: true,
    isVolunteer: false,
    isBaptized: true,
    isCommunicant: true,
    bloodGroup: 'O+',
    emergencyContactName: 'አቶ ዘነበ ወልደየስ (አባት)',
    emergencyContactPhone: '+251 911 23 45 67',
    medicalCondition: 'የለም',
    allergies: 'የለውም',
    status: AccountStatus.ACTIVE,
    registrationDate: '2023-09-05'
  },
  {
    id: 'st-2',
    studentId: 'SMS-ST-2002',
    fullNameAmharic: 'ሄለን ካሳሁን',
    fullNameEnglish: 'Helen Kassahun',
    gender: 'ሴት',
    dateOfBirth: '2017-10-02',
    age: 8,
    placeOfBirth: 'ጎንደር',
    nationality: 'ኢትዮጵያዊ',
    baptismalName: 'ወለተ ማርያም',
    baptismDate: '2017-11-11',
    churchName: 'ደብረ ሰላም ቅዱስ እስጢፋኖስ ቤተ ክርስቲያን',
    photo: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=200',
    fatherName: 'አቶ ካሳሁን ደበላ',
    motherName: 'ወይዘሮ ዘውዲቱ በቀለ',
    guardianName: 'ወይዘሮ ዘውዲቱ በቀለ',
    guardianRelationship: 'እናት',
    guardianPhone: '+251 930 88 77 66',
    guardianEmail: 'zewditu.bekele@yahoo.com',
    homeAddress: 'አዲስ አበባ፣ የካ ክፍለ ከተማ፣ የቤት ቁጥር 98',
    region: 'አዲስ አበባ',
    city: 'አዲስ አበባ',
    subCity: 'የካ',
    woreda: '10',
    houseNumber: '98',
    currentClassId: 'c-1',
    assignedTeacherId: 't-1',
    sundayServiceTime: 'ጠዋት 12:00 - 2:30 (ቅዳሴ)',
    isChoirMember: false,
    isDeacon: false,
    isReader: false,
    isVolunteer: true,
    isBaptized: true,
    isCommunicant: true,
    bloodGroup: 'A+',
    emergencyContactName: 'ወይዘሮ ዘውዲቱ በቀለ (እናት)',
    emergencyContactPhone: '+251 930 88 77 66',
    status: AccountStatus.ACTIVE,
    registrationDate: '2024-09-10'
  },
  {
    id: 'st-3',
    studentId: 'SMS-ST-2003',
    fullNameAmharic: 'ኪሩቤል በረከት',
    fullNameEnglish: 'Cherubiel Bereket',
    gender: 'ወንድ',
    dateOfBirth: '2009-02-14',
    age: 17,
    placeOfBirth: 'አዲስ አበባ',
    nationality: 'ኢትዮጵያዊ',
    baptismalName: 'ወልደ ሚካኤል',
    baptismDate: '2009-03-26',
    churchName: 'ደብረ ሰላም ቅዱስ እስጢፋኖስ ቤተ ክርስቲያን',
    photo: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=200',
    fatherName: 'ዶ/ር በረከት አክሊሉ',
    motherName: 'ወይዘሮ ሰላማዊት ታደሰ',
    guardianName: 'ዶ/ር በረከት አክሊሉ',
    guardianRelationship: 'አባት',
    guardianPhone: '+251 911 88 77 99',
    guardianEmail: 'bereket.aklilu@blacklion.org',
    homeAddress: 'አዲስ አበባ፣ ኮልፌ ቀራኒዮ፣ የቤት ቁጥር 1205',
    region: 'አዲስ አበባ',
    city: 'አዲስ አበባ',
    subCity: 'ኮልፌ ቀራኒዮ',
    woreda: '09',
    houseNumber: '1205',
    currentClassId: 'c-3',
    previousClassId: 'c-2',
    assignedTeacherId: 't-3',
    sundayServiceTime: 'ጠዋት 11:30 - 2:00',
    isChoirMember: true,
    isDeacon: true,
    isReader: true,
    isVolunteer: true,
    isBaptized: true,
    isCommunicant: true,
    bloodGroup: 'B-',
    emergencyContactName: 'ወይዘሮ ሰላማዊት ታደሰ (እናት)',
    emergencyContactPhone: '+251 911 00 11 22',
    status: AccountStatus.ACTIVE,
    registrationDate: '2021-09-01'
  },
  {
    id: 'st-4',
    studentId: 'SMS-ST-2004',
    fullNameAmharic: 'ዮናታን ዘነበ',
    fullNameEnglish: 'Jonathan Zenebe',
    gender: 'ወንድ',
    dateOfBirth: '2018-12-25',
    age: 7,
    placeOfBirth: 'አዲስ አበባ',
    nationality: 'ኢትዮጵያዊ',
    baptismalName: 'ኃይለ ጊዮርጊስ',
    baptismDate: '2019-02-03',
    churchName: 'ደብረ ሰላም ቅዱስ እስጢፋኖስ ቤተ ክርስቲያን',
    photo: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=200',
    fatherName: 'አቶ ዘነበ ወልደየስ',
    motherName: 'ወይዘሮ እመቤት በላይ',
    guardianName: 'አቶ ዘነበ ወልደየስ',
    guardianRelationship: 'አባት',
    guardianPhone: '+251 911 23 45 67',
    guardianEmail: 'zenebe.weldeyes@gmail.com',
    homeAddress: 'አዲስ አበባ፣ ቂርቆስ ክፍለ ከተማ፣ የቤት ቁጥር 412',
    region: 'አዲስ አበባ',
    city: 'አዲስ አበባ',
    subCity: 'ቂርቆስ',
    woreda: '04',
    houseNumber: '412',
    currentClassId: 'c-1',
    assignedTeacherId: 't-1',
    sundayServiceTime: 'ጠዋት 12:00 - 2:30',
    isChoirMember: false,
    isDeacon: false,
    isReader: false,
    isVolunteer: false,
    isBaptized: true,
    isCommunicant: true,
    emergencyContactName: 'አቶ ዘነበ ወልደየስ (አባት)',
    emergencyContactPhone: '+251 911 23 45 67',
    status: AccountStatus.ACTIVE,
    registrationDate: '2025-09-01'
  }
];

// Seed Attendance
export const seedAttendance: AttendanceRecord[] = [
  {
    id: 'att-1',
    date: '2026-07-12', // Last Sunday
    classId: 'c-1',
    lessonName: 'የመላእክት አገልግሎት እና ስሞች',
    teacherId: 't-1',
    records: [
      { studentId: 'st-2', status: AttendanceStatus.PRESENT },
      { studentId: 'st-4', status: AttendanceStatus.PRESENT }
    ],
    createdAt: '2026-07-12T09:30:00-07:00'
  },
  {
    id: 'att-2',
    date: '2026-07-12',
    classId: 'c-2',
    lessonName: 'ስርዓተ ጸሎት እና አሰጋገድ',
    teacherId: 't-2',
    records: [
      { studentId: 'st-1', status: AttendanceStatus.PRESENT }
    ],
    createdAt: '2026-07-12T09:45:00-07:00'
  },
  {
    id: 'att-3',
    date: '2026-07-12',
    classId: 'c-3',
    lessonName: 'ነገረ ማርያም (መግቢያ)',
    teacherId: 't-3',
    records: [
      { studentId: 'st-3', status: AttendanceStatus.ABSENT, remarks: 'በህመም ምክንያት አልመጣም' }
    ],
    createdAt: '2026-07-12T10:00:00-07:00'
  }
];

// Seed Courses
export const seedCourses: Course[] = [
  {
    id: 'crs-1',
    code: 'CRS-101',
    name: 'ነገረ ሃይማኖት (Dogmatics)',
    description: 'የአምስቱ አዕማደ ምስጢራት ትምህርት እና የኦርቶዶክስ ተዋሕዶ ሃይማኖት መሠረቶች',
    chaptersCount: 8,
    classId: 'c-1',
    teacherId: 't-1'
  },
  {
    id: 'crs-2',
    code: 'CRS-102',
    name: 'የቤተክርስቲያን ታሪክ (Church History)',
    description: 'ከጥንት ዘመን ጀምሮ እስካሁን ያለው የሐዋርያዊት ቤተክርስቲያን ታሪክና ጉዞ',
    chaptersCount: 12,
    classId: 'c-2',
    teacherId: 't-2'
  },
  {
    id: 'crs-3',
    code: 'CRS-103',
    name: 'ክርስቲያናዊ ስነ-ምግባር (Ethics)',
    description: 'የክርስቲያን ማህበራዊ ህይወት፣ መንፈሳዊ ጉዞ እና ስነ-ምግባር መርሆዎች',
    chaptersCount: 6,
    classId: 'c-3',
    teacherId: 't-3'
  }
];


// Seed Exams
export const seedExams: Exam[] = [
  {
    id: 'ex-1',
    name: 'የመጀመሪያው ወር ፈተና (ዜማ)',
    subject: 'ውዳሴ ማርያም ዜማ',
    classId: 'c-1',
    teacherId: 't-1',
    date: '2026-07-19', // Upcoming
    maxScore: 100,
    passingScore: 50,
    type: ExamType.QUIZ,
    description: 'በቅዱስ ያሬድ ዜማ የተዘጋጀ የቃል ፈተና'
  },
  {
    id: 'ex-2',
    name: 'የመጽሐፍ ቅዱስ አጠቃላይ ፈተና',
    subject: 'የአዲስ ኪዳን ጥናት',
    classId: 'c-2',
    teacherId: 't-2',
    date: '2026-07-05', // Passed
    maxScore: 100,
    passingScore: 60,
    type: ExamType.MID_YEAR,
    description: 'ከማቴዎስ እስከ ዮሐንስ ወንጌል ያለውን የጥናት ክፍል የሚሸፍን'
  },
  {
    id: 'ex-3',
    name: 'የሃይማኖት መሠረቶች ፈተና',
    subject: 'ነገረ ነገሥት እና ነገረ መለኮት',
    classId: 'c-3',
    teacherId: 't-3',
    date: '2026-07-05', // Passed
    maxScore: 100,
    passingScore: 60,
    type: ExamType.MID_YEAR,
    description: 'ስለ አምስቱ አዕማደ ምስጢር ዝርዝር ማብራሪያ'
  }
];

// Seed Exam Results
export const seedExamResults: ExamResult[] = [
  {
    id: 'er-1',
    examId: 'ex-2',
    studentId: 'st-1',
    score: 92,
    grade: 'A',
    rank: 1,
    remarks: 'በጣም ጎበዝ ተማሪ! ትጋትህን ቀጥል።',
    submittedBy: 'u-4',
    date: '2026-07-06'
  },
  {
    id: 'er-2',
    examId: 'ex-3',
    studentId: 'st-3',
    score: 98,
    grade: 'A+',
    rank: 1,
    remarks: 'ምርጥ ተሳትፎ እና ፍጹም መልስ።',
    submittedBy: 'u-4',
    date: '2026-07-06'
  }
];

// Seed Certificates
export const seedCertificates: Certificate[] = [
  {
    id: 'cert-1',
    certificateNumber: 'SMS-CERT-2026-101',
    studentId: 'st-1',
    studentName: 'ሳሙኤል ዘነበ',
    awardTitle: 'የላቀ የቤተክርስቲያን እውቀት',
    certificateType: 'የላቀ ውጤት ማረጋገጫ',
    description: 'በ2018 የትምህርት ዘመን በዕውቀትም በስነምግባርም ከፍተኛ ውጤት ላስመዘገበው ተማሪ የተሰጠ።',
    issueDate: '2026-06-25',
    issuedBy: 'ቀሲስ ኪሩቤል ደጀኔ (ዋና መምህር)',
    qrCodeData: 'https://ais-pre-pijrdauc4m75wcakpou6sk-972305776898.europe-west2.run.app/verify/SMS-CERT-2026-101'
  },
  {
    id: 'cert-2',
    certificateNumber: 'SMS-CERT-2026-102',
    studentId: 'st-3',
    studentName: 'ኪሩቤል በረከት',
    awardTitle: 'የታማኝ አገልግሎት ምስክርነት',
    certificateType: 'የበጎ ፈቃድ አገልግሎት ምስጋና',
    description: 'በቅዱስ እስጢፋኖስ ሰንበት ትምህርት ቤት በተለያዩ ማኅበራዊ አገልግሎቶች ላይ ላሳየው ታላቅ ተሳትፎ የተሰጠ።',
    issueDate: '2026-06-25',
    issuedBy: 'ቀሲስ ኪሩቤል ደጀኔ (ዋና መምህር)',
    qrCodeData: 'https://ais-pre-pijrdauc4m75wcakpou6sk-972305776898.europe-west2.run.app/verify/SMS-CERT-2026-102'
  }
];

// Seed Church Events
export const seedChurchEvents: ChurchEvent[] = [
  {
    id: 'ev-1',
    title: 'ልዩ የበጋ ወራት ጉባኤ እና ዝማሬ',
    description: 'ለመላው ሰንበት ትምህርት ቤት ተማሪዎች የተዘጋጀ ልዩ ስነ-ጽሑፍ እና የማኅበር ዝማሬ ልምምድ።',
    location: 'በሰንበት ትምህርት ቤቱ አዳራሽ',
    date: '2026-07-19',
    startTime: 'ከሰዓት 8:00',
    endTime: '11:00',
    organizer: 'የዝማሬ እና የስነ-ጽሑፍ ክፍል'
  },
  {
    id: 'ev-2',
    title: 'የእስጢፋኖስ ዓመታዊ የዕርገት ንግሥ',
    description: 'የቤተክርስቲያኑ ታላቅ ታሪካዊ በዓልና የሰንበት ተማሪዎች ሰልፍ/መዝሙር ማቅረቢያ።',
    location: 'በቤተክርስቲያኑ አደባባይ',
    date: '2026-07-26',
    startTime: 'ጠዋት 5:00',
    endTime: '9:00',
    organizer: 'የሰንበት ትምህርት ቤቱ ስራ አስፈጻሚ'
  }
];

// Seed Announcements
export const seedAnnouncements: Announcement[] = [
  {
    id: 'an-1',
    title: 'አዲስ የደንብ ልብስ (ዩኒፎርም) ማሳሰቢያ',
    description: 'ሁሉም የሰንበት ትምህርት ቤት ተማሪዎች ለሚቀጥለው ሳምንት የንግሥ በዓል አዲሱን የደንብ ነጭ ልብስ እንዲያዘጋጁ እናሳስባለን።',
    priority: 'አስፈላጊ',
    targetAudience: 'ለተማሪዎች',
    publishDate: '2026-07-15',
    isPinned: true,
    authorId: 'u-2'
  },
  {
    id: 'an-2',
    title: 'የመምህራን ወርሃዊ አስቸኳይ ስብሰባ',
    description: 'በሚቀጥለው ቅዳሜ ጠዋት በ3:00 ሰዓት በዋና መምህሩ ክፍል የክረምት ትምህርት አሰጣጥ ግምገማ ስብሰባ ስላለ ሁሉም መምህራን ያለመቅረት እንዲገኙ ይሁን።',
    priority: 'አስቸኳይ',
    targetAudience: 'ለመምህራን',
    publishDate: '2026-07-16',
    isPinned: false,
    authorId: 'u-3'
  },
  {
    id: 'an-3',
    title: 'የወላጆች ውይይት መድረክ ጥሪ',
    description: 'የልጆቻቸውን ስነ-ምግባር እና መንፈሳዊ እድገት ለመገምገም የተዘጋጀ ወላጆች-መምህራን ውይይት በነገው እለት ይካሄዳል።',
    priority: 'ቀይ መስመር',
    targetAudience: 'ለወላጆች',
    publishDate: '2026-07-17',
    isPinned: true,
    authorId: 'u-1'
  }
];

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
  },
  {
    id: 'log-2',
    timestamp: '2026-07-17T10:15:00-07:00',
    userId: 'u-2',
    username: 'admin',
    role: 'አስተዳዳሪ',
    ipAddress: '197.156.12.22',
    browser: 'Firefox 122.0',
    action: 'አዲስ ተማሪ ተመዘገበ',
    affectedRecord: 'ዮናታን ዘነበ (SMS-ST-2004)'
  },
  {
    id: 'log-3',
    timestamp: '2026-07-16T15:30:00-07:00',
    userId: 'u-3',
    username: 'director',
    role: 'ዋና መምህር',
    ipAddress: '197.156.9.112',
    browser: 'Safari Mobile',
    action: 'የአስተማሪ ዝርዝር ተሻሻለ',
    affectedRecord: 'ዲያቆን ያሬድ ተስፋዬ'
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
    return val ? JSON.parse(val) : defaultValue;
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
  static getUsers(): User[] {
    return getStored<User[]>(STORE_KEYS.USERS, seedUsers);
  }
  static saveUsers(data: User[]) {
    setStored(STORE_KEYS.USERS, data);
  }

  static getStudents(): Student[] {
    return getStored<Student[]>(STORE_KEYS.STUDENTS, seedStudents);
  }
  static saveStudents(data: Student[]) {
    setStored(STORE_KEYS.STUDENTS, data);
  }

  static getTeachers(): Teacher[] {
    return getStored<Teacher[]>(STORE_KEYS.TEACHERS, seedTeachers);
  }
  static saveTeachers(data: Teacher[]) {
    setStored(STORE_KEYS.TEACHERS, data);
  }

  static getParents(): Parent[] {
    return getStored<Parent[]>(STORE_KEYS.PARENTS, seedParents);
  }
  static saveParents(data: Parent[]) {
    setStored(STORE_KEYS.PARENTS, data);
  }

  static getClasses(): Class[] {
    return getStored<Class[]>(STORE_KEYS.CLASSES, seedClasses);
  }
  static saveClasses(data: Class[]) {
    setStored(STORE_KEYS.CLASSES, data);
  }

  static getAttendance(): AttendanceRecord[] {
    return getStored<AttendanceRecord[]>(STORE_KEYS.ATTENDANCE, seedAttendance);
  }
  static saveAttendance(data: AttendanceRecord[]) {
    setStored(STORE_KEYS.ATTENDANCE, data);
  }

  static getExams(): Exam[] {
    return getStored<Exam[]>(STORE_KEYS.EXAMS, seedExams);
  }
  static saveExams(data: Exam[]) {
    setStored(STORE_KEYS.EXAMS, data);
  }

  static getResults(): ExamResult[] {
    return getStored<ExamResult[]>(STORE_KEYS.RESULTS, seedExamResults);
  }
  static saveResults(data: ExamResult[]) {
    setStored(STORE_KEYS.RESULTS, data);
  }

  static getCertificates(): Certificate[] {
    return getStored<Certificate[]>(STORE_KEYS.CERTIFICATES, seedCertificates);
  }
  static saveCertificates(data: Certificate[]) {
    setStored(STORE_KEYS.CERTIFICATES, data);
  }

  static getEvents(): ChurchEvent[] {
    return getStored<ChurchEvent[]>(STORE_KEYS.EVENTS, seedChurchEvents);
  }
  static saveEvents(data: ChurchEvent[]) {
    setStored(STORE_KEYS.EVENTS, data);
  }

  static getAnnouncements(): Announcement[] {
    return getStored<Announcement[]>(STORE_KEYS.ANNOUNCEMENTS, seedAnnouncements);
  }
  static saveAnnouncements(data: Announcement[]) {
    setStored(STORE_KEYS.ANNOUNCEMENTS, data);
  }

  static getLogs(): AuditLog[] {
    return getStored<AuditLog[]>(STORE_KEYS.LOGS, seedAuditLogs);
  }
  static saveLogs(data: AuditLog[]) {
    setStored(STORE_KEYS.LOGS, data);
  }

  static getCourses(): Course[] {
    return getStored<Course[]>(STORE_KEYS.COURSES, seedCourses);
  }
  static saveCourses(data: Course[]) {
    setStored(STORE_KEYS.COURSES, data);
  }

  static getSettings(): AppSettings {
    return getStored<AppSettings>(STORE_KEYS.SETTINGS, defaultSettings);
  }
  static saveSettings(data: AppSettings) {
    setStored(STORE_KEYS.SETTINGS, data);
  }

  static getLoggedInUser(): User | null {
    return getStored<User | null>(STORE_KEYS.LOGGED_IN_USER, null); // default to null to prompt for username/password on open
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
