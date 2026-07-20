/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  GraduationCap,
  Plus,
  Search,
  Filter,
  Eye,
  Edit,
  Trash2,
  Archive,
  QrCode,
  Download,
  Printer,
  ChevronLeft,
  ChevronRight,
  Upload,
  ArrowRight,
  FolderOpen,
  CheckCircle2,
  AlertCircle,
  FileText,
  Bookmark,
  Calendar,
  X,
  RefreshCw
} from 'lucide-react';
import { Student, Class, Teacher, AccountStatus, User, UserRole } from '../types';
import { LocalDB } from '../data';
import { triggerToast } from './Toast';

interface StudentsProps {
  user: User;
}

export default function Students({ user }: StudentsProps) {
  const userRole = user.role;
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  
  // Table View & Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClass, setSelectedClass] = useState('all');
  const [selectedGender, setSelectedGender] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [sortField, setSortField] = useState('fullNameAmharic');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  // Modals state
  const [showAddModal, setShowAddModal] = useState(false);
  const [showViewProfile, setShowViewProfile] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [activeProfileTab, setActiveProfileTab] = useState('overview');
  const [showIDCard, setShowIDCard] = useState(false);
  const [showPromotionModal, setShowPromotionModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);

  // Form State - Add/Edit Student
  const [formStep, setFormStep] = useState(1);
  const [formError, setFormError] = useState('');
  const [isEditMode, setIsEditMode] = useState(false);
  const [formData, setFormData] = useState<Partial<Student>>({
    fullNameAmharic: '',
    fullNameEnglish: '',
    gender: 'ወንድ',
    dateOfBirth: '',
    age: 10,
    placeOfBirth: 'አዲስ አበባ',
    nationality: 'ኢትዮጵያዊ',
    baptismalName: '',
    baptismDate: '',
    churchName: 'አሸዋ ሜዳ ደብረ መንክራት መድሃኒአለም እና ቅዱስ ሚካኤል ቤተክርስቲያን',
    photo: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=200',
    fatherName: '',
    motherName: '',
    guardianName: '',
    guardianRelationship: 'አባት',
    guardianPhone: '',
    guardianEmail: '',
    homeAddress: '',
    region: 'አዲስ አበባ',
    city: 'አዲስ አበባ',
    subCity: '',
    woreda: '',
    houseNumber: '',
    currentClassId: '',
    previousClassId: '',
    assignedTeacherId: '',
    sundayServiceTime: 'ጠዋት 11:30 - 2:00 (ቅዳሴ)',
    isChoirMember: false,
    isDeacon: false,
    isReader: false,
    isVolunteer: false,
    isBaptized: true,
    isCommunicant: true,
    bloodGroup: 'O+',
    emergencyContactName: '',
    emergencyContactPhone: '',
    medicalCondition: 'የለም',
    allergies: 'የለውም',
    status: AccountStatus.ACTIVE
  });


  // Local states for the simplified birthday selector
  const [birthCalendarType, setBirthCalendarType] = useState<'EC' | 'GC'>('EC');
  const [birthYear, setBirthYear] = useState<number>(2010);
  const [birthMonth, setBirthMonth] = useState<number>(1);
  const [birthDay, setBirthDay] = useState<number>(1);

  // Helper function to parse diverse birthdate string formats
  const parseBirthDateString = (dobString: string) => {
    let type: 'EC' | 'GC' = 'EC';
    let year = 2010;
    let month = 1;
    let day = 1;

    if (!dobString) {
      return { type, year, month, day };
    }

    // Case 1: Standard Gregorian format like "2016-05-12"
    if (dobString.includes('-') && dobString.split('-').length === 3) {
      const parts = dobString.split('-');
      const gYear = parseInt(parts[0], 10);
      const gMonth = parseInt(parts[1], 10);
      const gDay = parseInt(parts[2], 10);
      
      if (!isNaN(gYear) && !isNaN(gMonth) && !isNaN(gDay)) {
        return {
          type: 'GC' as const,
          year: gYear,
          month: gMonth,
          day: gDay
        };
      }
    }

    // Case 2: Custom E.C. format like "መስከረም 12 ቀን 2010 ዓ.ም"
    const etMonthNames = [
      'መስከረም', 'ጥቅምት', 'ህዳር', 'ታህሳስ', 'ጥር', 'የካቲት', 'መጋቢት', 'ሚያዚያ', 'ግንቦት', 'ሰኔ', 'ሐምሌ', 'ነሐሴ', 'ጳጉሜ'
    ];

    let foundMonthIdx = -1;
    for (let i = 0; i < etMonthNames.length; i++) {
      if (dobString.includes(etMonthNames[i])) {
        foundMonthIdx = i + 1; // 1-indexed
        break;
      }
    }

    if (foundMonthIdx !== -1) {
      const yearMatch = dobString.match(/\b(19\d\d|20\d\d)\b/);
      const dayMatch = dobString.match(/(\d{1,2})\s*ቀን/);

      const parsedYear = yearMatch ? parseInt(yearMatch[0], 10) : 2010;
      const parsedDay = dayMatch ? parseInt(dayMatch[1], 10) : 1;

      return {
        type: 'EC' as const,
        year: parsedYear,
        month: foundMonthIdx,
        day: parsedDay
      };
    }

    // Case 3: Any other date-like string
    const d = new Date(dobString);
    if (!isNaN(d.getTime())) {
      return {
        type: 'GC' as const,
        year: d.getFullYear(),
        month: d.getMonth() + 1,
        day: d.getDate()
      };
    }

    return { type, year, month, day };
  };

  // Helper to update birthdate details and calculate age on changes
  const updateBirthDateData = (type: 'EC' | 'GC', year: number, month: number, day: number) => {
    setBirthCalendarType(type);
    setBirthYear(year);
    setBirthMonth(month);
    setBirthDay(day);

    let calculatedAge = 10;
    let dobStr = '';

    if (type === 'EC') {
      const etMonthNames = [
        'መስከረም', 'ጥቅምት', 'ህዳር', 'ታህሳስ', 'ጥር', 'የካቲት', 'መጋቢት', 'ሚያዚያ', 'ግንቦት', 'ሰኔ', 'ሐምሌ', 'ነሐሴ', 'ጳጉሜ'
      ];
      const monthName = etMonthNames[month - 1] || 'መስከረም';
      dobStr = `${monthName} ${day} ቀን ${year} ዓ.ም`;
      
      // Ethiopian current year is roughly 2018 (in Gregorian 2026)
      const currentEthYear = 2018; 
      calculatedAge = currentEthYear - year;
    } else {
      const standardMonthNames = [
        'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'
      ];
      const monthName = standardMonthNames[month - 1] || 'January';
      dobStr = `${monthName} ${day}, ${year} (G.C.)`;
      
      const currentGregYear = new Date().getFullYear(); // 2026
      calculatedAge = currentGregYear - year;
    }

    if (calculatedAge < 0) calculatedAge = 0;

    setFormData((prev) => ({
      ...prev,
      dateOfBirth: dobStr,
      age: calculatedAge
    }));
  };

  // Helper to pre-select birth year based on exact age
  const handleQuickAgeSelect = (selectedAge: number) => {
    const currentYear = birthCalendarType === 'EC' ? 2018 : new Date().getFullYear();
    const computedYear = currentYear - selectedAge;
    updateBirthDateData(birthCalendarType, computedYear, birthMonth, birthDay);
  };

  // Wrapper functions to launch Add / Edit forms and prepare dates
  const handleOpenAddModal = () => {
    setFormData({
      fullNameAmharic: '',
      fullNameEnglish: '',
      gender: 'ወንድ',
      dateOfBirth: 'መስከረም 1 ቀን 2010 ዓ.ም',
      age: 8,
      placeOfBirth: 'አዲስ አበባ',
      nationality: 'ኢትዮጵያዊ',
      baptismalName: '',
      baptismDate: '',
      churchName: 'ደብረ ሰላም ቅዱስ እስጢፋኖስ ቤተ ክርስቲያን',
      photo: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=200',
      fatherName: '',
      motherName: '',
      guardianName: '',
      guardianRelationship: 'አባት',
      guardianPhone: '',
      guardianEmail: '',
      homeAddress: '',
      region: 'አዲስ አበባ',
      city: 'አዲስ አበባ',
      subCity: '',
      woreda: '',
      houseNumber: '',
      currentClassId: classes[0]?.id || '',
      sundayServiceTime: 'ጠዋት 11:30 - 2:00 (ቅዳሴ)',
      isChoirMember: false,
      isDeacon: false,
      isReader: false,
      isVolunteer: false,
      isBaptized: true,
      isCommunicant: true,
      bloodGroup: 'O+',
      emergencyContactName: '',
      emergencyContactPhone: '',
      medicalCondition: 'የለም',
      allergies: 'የለውም',
      status: AccountStatus.ACTIVE
    });
    setIsEditMode(false);
    setFormStep(1);
    setBirthCalendarType('EC');
    setBirthYear(2010);
    setBirthMonth(1);
    setBirthDay(1);
    setShowAddModal(true);
  };

  const handleOpenEditModal = (st: Student) => {
    setSelectedStudent(st);
    setFormData({ ...st });
    setIsEditMode(true);
    setFormStep(1);
    
    const parsed = parseBirthDateString(st.dateOfBirth || '');
    setBirthCalendarType(parsed.type);
    setBirthYear(parsed.year);
    setBirthMonth(parsed.month);
    setBirthDay(parsed.day);
    
    setShowAddModal(true);
  };

  // Class Promotion / Transfer state
  const [promotionClass, setPromotionClass] = useState('');
  const [promotionTeacher, setPromotionTeacher] = useState('');
  const [transferClass, setTransferClass] = useState('');
  const [transferReason, setTransferReason] = useState('');

  // Loaded at startup & real-time sync updates
  useEffect(() => {
    const loadData = () => {
      setStudents(LocalDB.getStudents());
      setClasses(LocalDB.getClasses());
      setTeachers(LocalDB.getTeachers());
    };
    loadData();
    window.addEventListener('sms-db-sync', loadData);
    return () => window.removeEventListener('sms-db-sync', loadData);
  }, []);

  // Soft-delete (Archive) or delete permanently
  const handleArchiveStudent = (studentId: string) => {
    const confirmText = 'እርግጠኛ ነዎት ይህንን ተማሪ ወደ መዝገብ ቤት (Archive) ማዛወር ይፈልጋሉ?';
    if (window.confirm(confirmText)) {
      const updated = students.map((s) => {
        if (s.id === studentId) {
          return { ...s, status: AccountStatus.INACTIVE };
        }
        return s;
      });
      LocalDB.saveStudents(updated);
      setStudents(updated);
      LocalDB.addLog('u-1', 'admin', 'አስተዳዳሪ', 'ተማሪን ወደ መዝገብ ቤት አዛወረ', studentId);
      alert('ተማሪው ወደ መዝገብ ቤት በትክክል ተዛውሯል!');
    }
  };

  const handlePermanentDelete = (studentId: string) => {
    const confirmText = 'ማስጠንቀቂያ፦ ይህ ተማሪ ሙሉ በሙሉ ከስርዓቱ ይሰረዛል። ይህንን ድርጊት መመለስ አይቻልም! እርግጠኛ ነዎት?';
    if (window.confirm(confirmText)) {
      const updated = students.filter((s) => s.id !== studentId);
      LocalDB.saveStudents(updated);
      setStudents(updated);
      LocalDB.addLog('u-1', 'admin', 'አስተዳዳሪ', 'ተማሪን በቋሚነት ሰረዘ', studentId);
      alert('ተማሪው ከስርዓቱ በቋሚነት ተሰርዟል!');
    }
  };

  // Image upload emulation
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData({ ...formData, photo: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  // Submit Handler Add or Edit
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formStep < 5) {
      setFormStep(formStep + 1);
      return;
    }

    // Live validation
    if (!formData.fullNameAmharic || !formData.fullNameEnglish) {
      setFormError('እባክዎ የተማሪውን ሙሉ ስም በአማርኛ እና በእንግሊዝኛ ያስገቡ።');
      return;
    }
    if (!formData.guardianPhone) {
      setFormError('እባክዎ የወላጅ ስልክ ቁጥር ያስገቡ።');
      return;
    }

    const studentsList = LocalDB.getStudents();

    if (isEditMode && selectedStudent) {
      // Edit mode
      const updatedList = studentsList.map((s) => {
        if (s.id === selectedStudent.id) {
          return { ...s, ...formData } as Student;
        }
        return s;
      });
      LocalDB.saveStudents(updatedList);
      setStudents(updatedList);
      LocalDB.addLog('u-1', 'admin', 'አስተዳዳሪ', 'የተማሪ መረጃን አስተካከለ', formData.fullNameAmharic);
      triggerToast('የተማሪው መረጃ በተሳካ ሁኔታ ተስተካክሏል!', 'success');
    } else {
      // Add mode - generate unique student ID and registration number
      const nextIdNum = studentsList.length + 2001;
      const studentId = `SMS-ST-${nextIdNum}`;
      
      const newStudent: Student = {
        ...(formData as Student),
        id: `st-${Date.now()}`,
        studentId,
        registrationDate: new Date().toISOString().split('T')[0],
        status: AccountStatus.ACTIVE
      };

      const updatedList = [newStudent, ...studentsList];
      LocalDB.saveStudents(updatedList);
      setStudents(updatedList);
      LocalDB.addLog('u-1', 'admin', 'አስተዳዳሪ', 'አዲስ ተማሪ መዘገበ', newStudent.fullNameAmharic);
      triggerToast(`ተማሪው በተሳካ ሁኔታ ተመዝግቧል። መለያ ቁጥሩ፦ ${studentId}`, 'success');
    }

    // Reset and close
    setShowAddModal(false);
    setFormStep(1);
    setIsEditMode(false);
    setFormError('');
  };

  // Student Promotion Logic
  const handlePromoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent || !promotionClass) return;

    const updated = students.map((s) => {
      if (s.id === selectedStudent.id) {
        return {
          ...s,
          previousClassId: s.currentClassId,
          currentClassId: promotionClass,
          assignedTeacherId: promotionTeacher || s.assignedTeacherId
        };
      }
      return s;
    });

    LocalDB.saveStudents(updated);
    setStudents(updated);
    LocalDB.addLog('u-1', 'admin', 'አስተዳዳሪ', `ተማሪን ወደ ክፍል አሳደገ (ክፍል: ${promotionClass})`, selectedStudent.fullNameAmharic);
    setShowPromotionModal(false);
    alert('ተማሪው በተሳካ ሁኔታ ወደሚቀጥለው ክፍል አድጓል!');
  };

  // Student Transfer Logic
  const handleTransferSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent || !transferClass) return;

    const updated = students.map((s) => {
      if (s.id === selectedStudent.id) {
        return {
          ...s,
          currentClassId: transferClass
        };
      }
      return s;
    });

    LocalDB.saveStudents(updated);
    setStudents(updated);
    LocalDB.addLog('u-1', 'admin', 'አስተዳዳሪ', `ተማሪን ወደ ሌላ ክፍል አዛወረ (ምክንያት: ${transferReason})`, selectedStudent.fullNameAmharic);
    setShowTransferModal(false);
    alert('ተማሪው ወደ ሌላ ክፍል በተሳካ ሁኔታ ተዛውሯል!');
  };

  // Export Student list to CSV
  const handleExportCSV = () => {
    let csvContent = 'data:text/csv;charset=utf-8,';
    csvContent += 'Student ID,FullName Amharic,Gender,Age,Class,Guardian Name,Phone\n';
    
    students.forEach((s) => {
      const clsName = classes.find((c) => c.id === s.currentClassId)?.name || 'ያልተመደበ';
      csvContent += `"${s.studentId}","${s.fullNameAmharic}","${s.gender}",${s.age},"${clsName}","${s.guardianName}","${s.guardianPhone}"\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', 'sms_students_list.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Searching, Filtering & Sorting logic
  const filteredStudents = students.filter((s) => {
    // If the logged-in user is a student, restrict visibility to classmates only
    if (user.role === 'ተማሪ') {
      const currentStudentObj = students.find(stud => stud.id === user.id);
      if (currentStudentObj) {
        if (s.currentClassId !== currentStudentObj.currentClassId) return false;
      } else {
        if (s.id !== user.id) return false;
      }
    }

    // If the logged-in user is a teacher, restrict visibility to students in their assigned classes only
    if (user.role === 'መምህር') {
      const currentTeacherObj = teachers.find(t => t.fullNameAmharic === user.fullNameAmharic || t.id === user.id || t.username === user.username);
      if (currentTeacherObj) {
        const assignedClassIds = currentTeacherObj.assignedClassIds || [];
        const classesAssigned = classes.filter(c => c.assignedTeacherId === currentTeacherObj.id).map(c => c.id);
        const allAssignedIds = [...new Set([...assignedClassIds, ...classesAssigned])];
        if (!allAssignedIds.includes(s.currentClassId) && s.assignedTeacherId !== currentTeacherObj.id) {
          return false;
        }
      }
    }

    const matchSearch =
      s.fullNameAmharic.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.fullNameEnglish.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.studentId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (s.guardianName && s.guardianName.toLowerCase().includes(searchQuery.toLowerCase())) ||
      s.guardianPhone.includes(searchQuery);

    const matchClass = selectedClass === 'all' || s.currentClassId === selectedClass;
    const matchGender = selectedGender === 'all' || s.gender === selectedGender;
    const matchStatus = selectedStatus === 'all' || s.status === selectedStatus;

    return matchSearch && matchClass && matchGender && matchStatus;
  });

  // Sort
  const sortedStudents = [...filteredStudents].sort((a: any, b: any) => {
    let valA = a[sortField] || '';
    let valB = b[sortField] || '';
    
    if (typeof valA === 'string') {
      return sortOrder === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
    }
    return sortOrder === 'asc' ? valA - valB : valB - valA;
  });

  // Paginate
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = sortedStudents.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(sortedStudents.length / itemsPerPage);

  const requestSort = (field: string) => {
    let order: 'asc' | 'desc' = 'asc';
    if (sortField === field && sortOrder === 'asc') {
      order = 'desc';
    }
    setSortField(field);
    setSortOrder(order);
  };

  return (
    <div className="space-y-6 font-sans text-slate-800">
      
      {/* Header section with count */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h1 className="text-xl md:text-2xl font-black text-slate-800 tracking-tight flex items-center gap-2">
            <GraduationCap className="w-7 h-7 text-blue-950" />
            ተማሪዎች (Students Directory)
          </h1>
          <p className="text-xs text-slate-500">የሰንበት ትምህርት ቤት ተማሪዎችን ሙሉ መረጃ መመዝገቢያ፣ ማስተካከያ እና መከታተያ ገጽ</p>
        </div>
        
        {/* Actions bar */}
        <div className="flex flex-wrap gap-2">
          {userRole !== 'ተማሪ' && (
            <button
              onClick={handleExportCSV}
              className="px-4 py-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Download className="w-4 h-4 text-slate-500" />
              CSV አውርድ
            </button>
          )}
          
          {userRole !== 'ወላጅ' && userRole !== 'ተማሪ' && (
            <button
              onClick={handleOpenAddModal}
              className="px-4 py-2 bg-blue-950 hover:bg-blue-900 text-amber-300 font-black rounded-xl text-xs flex items-center gap-1.5 shadow-md transition-all active:scale-95 cursor-pointer"
            >
              <Plus className="w-4.5 h-4.5" />
              አዲስ ተማሪ መዝግብ
            </button>
          )}
        </div>
      </div>

      {/* Filter and Search Section */}
      <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm grid grid-cols-1 md:grid-cols-4 gap-3 items-center">
        
        {/* Search Input */}
        <div className="relative md:col-span-2">
          <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="በስም፣ በመለያ ቁጥር፣ ወይም በወላጅ ስልክ ይፈልጉ..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-950 focus:bg-white transition-all"
          />
        </div>

        {/* Class Filter */}
        <div className="relative">
          <Filter className="absolute left-3.5 top-3.5 w-3.5 h-3.5 text-slate-400" />
          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-xs text-slate-700 focus:outline-none focus:border-blue-950 transition-all appearance-none"
          >
            <option value="all">ሁሉም የመማሪያ ክፍሎች</option>
            {classes.map((cls) => (
              <option key={cls.id} value={cls.id}>{cls.name}</option>
            ))}
          </select>
        </div>

        {/* Gender Filter */}
        <select
          value={selectedGender}
          onChange={(e) => setSelectedGender(e.target.value)}
          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-700 focus:outline-none focus:border-blue-950 transition-all"
        >
          <option value="all">ጾታ (ሁሉም)</option>
          <option value="ወንድ">ወንድ</option>
          <option value="ሴት">ሴት</option>
        </select>
      </div>

      {/* Student Directory Table Grid for PC & Desktop */}
      <div className="hidden md:block bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-100 text-slate-400 text-[10px] font-black uppercase tracking-wider">
                <th className="py-3.5 px-4 text-slate-700">ተማሪ</th>
                <th className="py-3.5 px-4 text-slate-700 cursor-pointer hover:bg-slate-100/50" onClick={() => requestSort('studentId')}>መለያ ቁጥር</th>
                <th className="py-3.5 px-4 text-slate-700 cursor-pointer hover:bg-slate-100/50" onClick={() => requestSort('gender')}>ጾታ</th>
                <th className="py-3.5 px-4 text-slate-700 cursor-pointer hover:bg-slate-100/50" onClick={() => requestSort('age')}>ዕድሜ</th>
                <th className="py-3.5 px-4 text-slate-700">ክፍል (Class)</th>
                <th className="py-3.5 px-4 text-slate-700">ወላጅ / ስልክ</th>
                <th className="py-3.5 px-4 text-slate-700">ክርስትና ስም</th>
                <th className="py-3.5 px-4 text-slate-700">ሁኔታ</th>
                <th className="py-3.5 px-4 text-slate-700 text-right">ድርጊቶች</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {currentItems.length > 0 ? (
                currentItems.map((st) => {
                  const cls = classes.find((c) => c.id === st.currentClassId);
                  return (
                    <tr key={st.id} className="hover:bg-slate-50/40 transition-colors">
                      <td className="py-3.5 px-4 flex items-center gap-3">
                        <img
                          src={st.photo || 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=200'}
                          alt={st.fullNameAmharic}
                          className="w-10 h-10 rounded-full object-cover border border-slate-200"
                        />
                        <div>
                          <p className="font-bold text-slate-800">{st.fullNameAmharic}</p>
                          <p className="text-[10px] text-slate-400 font-semibold">{st.fullNameEnglish}</p>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-blue-900">{st.studentId}</td>
                      <td className="py-3.5 px-4">{st.gender}</td>
                      <td className="py-3.5 px-4 font-medium">{st.age} ዓመት</td>
                      <td className="py-3.5 px-4">
                        <span
                          className="px-2.5 py-1 rounded-full text-[10px] font-extrabold"
                          style={{
                            backgroundColor: (cls?.classColor || '#1E3A8A') + '15',
                            color: cls?.classColor || '#1E3A8A'
                          }}
                        >
                          {cls?.name || 'ያልተመደበ'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-slate-700">{st.guardianName}</p>
                        <p className="text-[10px] text-slate-400 font-mono font-semibold">{st.guardianPhone}</p>
                      </td>
                      <td className="py-3.5 px-4 text-amber-800 font-semibold">{st.baptismalName}</td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                            st.status === AccountStatus.ACTIVE
                              ? 'bg-green-50 text-green-700'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {st.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right space-x-1 whitespace-nowrap">
                        <button
                          onClick={() => {
                            setSelectedStudent(st);
                            setActiveProfileTab('overview');
                            setShowViewProfile(true);
                          }}
                          className="p-1.5 hover:bg-slate-100 text-slate-500 hover:text-blue-950 rounded-lg cursor-pointer"
                          title="መረጃዎችን እይ"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        
                        {userRole !== 'ወላጅ' && userRole !== 'ተማሪ' && (
                          <>
                            <button
                              onClick={() => handleOpenEditModal(st)}
                              className="p-1.5 hover:bg-slate-100 text-slate-500 hover:text-amber-600 rounded-lg cursor-pointer"
                              title="አስተካክል"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => {
                                setSelectedStudent(st);
                                setShowPromotionModal(true);
                                setPromotionClass(classes[0]?.id || '');
                              }}
                              className="p-1.5 hover:bg-slate-100 text-slate-500 hover:text-green-700 rounded-lg cursor-pointer"
                              title="ክፍል አሳድግ"
                            >
                              <Bookmark className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleArchiveStudent(st.id)}
                              className="p-1.5 hover:bg-slate-100 text-slate-500 hover:text-orange-500 rounded-lg cursor-pointer"
                              title="ወደ መዝገብ ቤት አዛውር"
                            >
                              <Archive className="w-4 h-4" />
                            </button>
                            {userRole === 'ሱፐር አስተዳዳሪ' && (
                              <button
                                onClick={() => handlePermanentDelete(st.id)}
                                className="p-1.5 hover:bg-slate-100 text-slate-500 hover:text-red-600 rounded-lg cursor-pointer"
                                title="በቋሚነት ሰርዝ"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-400 font-medium">
                    ምንም ተማሪ አልተገኘም።
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination bar */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium">
              ከ {sortedStudents.length} ተማሪዎች ውስጥ {indexOfFirstItem + 1} - {Math.min(indexOfLastItem, sortedStudents.length)} እያዩ ነው
            </span>
            <div className="flex gap-1">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(currentPage - 1)}
                className="p-2 border border-slate-200 rounded-xl hover:bg-white disabled:opacity-50 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(currentPage + 1)}
                className="p-2 border border-slate-200 rounded-xl hover:bg-white disabled:opacity-50 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Student Directory Card List for Mobile */}
      <div className="block md:hidden space-y-4">
        {currentItems.length > 0 ? (
          currentItems.map((st) => {
            const cls = classes.find((c) => c.id === st.currentClassId);
            return (
              <div key={st.id} className="bg-white rounded-2xl border border-slate-100 p-4 shadow-sm hover:shadow-md transition-all space-y-3">
                <div className="flex items-center gap-3">
                  <img
                    src={st.photo || 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=200'}
                    alt={st.fullNameAmharic}
                    className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-slate-800 text-sm truncate">{st.fullNameAmharic}</p>
                    <p className="text-[10px] text-slate-400 font-semibold truncate">{st.fullNameEnglish}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="font-mono text-[10px] font-bold text-blue-900 bg-blue-50 px-1.5 py-0.5 rounded">
                        {st.studentId}
                      </span>
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold ${
                        st.status === AccountStatus.ACTIVE ? 'bg-green-50 text-green-700' : 'bg-slate-100 text-slate-500'
                      }`}>
                        {st.status}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-50 text-[11px] text-slate-600">
                  <div>
                    <span className="text-slate-400 block text-[9px] uppercase font-bold">ጾታ & ዕድሜ</span>
                    <span className="font-medium">{st.gender} • {st.age} ዓመት</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[9px] uppercase font-bold">ክፍል (Class)</span>
                    <span
                      className="inline-block px-2 py-0.5 rounded-full text-[10px] font-extrabold mt-0.5"
                      style={{
                        backgroundColor: (cls?.classColor || '#1E3A8A') + '15',
                        color: cls?.classColor || '#1E3A8A'
                      }}
                    >
                      {cls?.name || 'ያልተመደበ'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[9px] uppercase font-bold">ክርስትና ስም</span>
                    <span className="font-semibold text-amber-800">{st.baptismalName || 'የሌለው'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[9px] uppercase font-bold">ወላጅ & ስልክ</span>
                    <span className="font-medium text-slate-700 block truncate">{st.guardianName}</span>
                    <span className="text-[10px] text-slate-400 font-mono">{st.guardianPhone}</span>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-1.5 pt-2 border-t border-slate-50">
                  <button
                    onClick={() => {
                      setSelectedStudent(st);
                      setActiveProfileTab('overview');
                      setShowViewProfile(true);
                    }}
                    className="flex-1 max-w-[50px] py-2 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-xl flex items-center justify-center cursor-pointer transition-all"
                    title="መረጃዎችን እይ"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  
                  {userRole !== 'ወላጅ' && userRole !== 'ተማሪ' && (
                    <>
                      <button
                        onClick={() => handleOpenEditModal(st)}
                        className="flex-1 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold rounded-xl text-[10px] flex items-center justify-center gap-1 transition-all"
                      >
                        <Edit className="w-3.5 h-3.5" /> አስተካክል
                      </button>
                      <button
                        onClick={() => {
                          setSelectedStudent(st);
                          setShowPromotionModal(true);
                          setPromotionClass(classes[0]?.id || '');
                        }}
                        className="flex-1 py-2 bg-green-50 hover:bg-green-100 text-green-800 font-bold rounded-xl text-[10px] flex items-center justify-center gap-1 transition-all"
                      >
                        <Bookmark className="w-3.5 h-3.5" /> ማሳደጊያ
                      </button>
                      {userRole === 'ሱፐር አስተዳዳሪ' && (
                        <button
                          onClick={() => handlePermanentDelete(st.id)}
                          className="flex-1 max-w-[40px] py-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl flex items-center justify-center cursor-pointer transition-all"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })
        ) : (
          <div className="bg-white rounded-2xl border border-slate-100 p-8 text-center text-slate-400 font-medium">
            ምንም ተማሪ አልተገኘም።
          </div>
        )}

        {/* Mobile Pagination */}
        {totalPages > 1 && (
          <div className="p-4 bg-white rounded-2xl border border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium">
              ጠቅላላ: {sortedStudents.length} ተማሪዎች
            </span>
            <div className="flex gap-2">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(currentPage - 1)}
                className="px-3 py-2 border border-slate-200 rounded-xl hover:bg-white disabled:opacity-50 cursor-pointer text-slate-600 font-bold"
              >
                ወደኋላ
              </button>
              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(currentPage + 1)}
                className="px-3 py-2 border border-slate-200 rounded-xl hover:bg-white disabled:opacity-50 cursor-pointer text-slate-600 font-bold"
              >
                ቀጣይ
              </button>
            </div>
          </div>
        )}
      </div>

      {/* MODAL 1: View Student Profile */}
      {showViewProfile && selectedStudent && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-3xl w-full max-w-4xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            
            {/* Profile Header */}
            <div className="bg-gradient-to-r from-blue-950 to-blue-900 p-6 text-white flex items-start justify-between relative shrink-0">
              <div className="flex items-center gap-4">
                <img
                  src={selectedStudent.photo || 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=200'}
                  alt={selectedStudent.fullNameAmharic}
                  className="w-16 h-16 rounded-2xl object-cover border-2 border-amber-400 shadow-md"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-bold">{selectedStudent.fullNameAmharic}</h2>
                    <span className="text-[10px] bg-amber-400 text-blue-950 px-2 py-0.5 rounded font-black">{selectedStudent.status}</span>
                  </div>
                  <p className="text-xs text-slate-300">{selectedStudent.fullNameEnglish} • {selectedStudent.studentId}</p>
                  <p className="text-xs text-amber-400 font-semibold mt-1">የክርስትና ስም፦ {selectedStudent.baptismalName} (ወልደ ስላሴ)</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowIDCard(true)}
                  className="p-2.5 bg-white/10 hover:bg-white/15 rounded-xl text-amber-300 border border-white/20 flex items-center gap-1.5 text-xs font-bold cursor-pointer"
                >
                  <QrCode className="w-4 h-4" />
                  የመታወቂያ ካርድ
                </button>
                <button
                  onClick={() => setShowViewProfile(false)}
                  className="p-1.5 hover:bg-white/10 rounded-lg text-white"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
            </div>

            {/* Profile Tabs selector */}
            <div className="bg-slate-50 border-b border-slate-100 flex overflow-x-auto shrink-0">
              {[
                { id: 'overview', label: 'አጠቃላይ እይታ' },
                ...((userRole !== 'ተማሪ' || selectedStudent.id === user.id) ? [
                  { id: 'attendance', label: 'የመገኘት መዝገብ' },
                  { id: 'grades', label: 'ውጤት እና ፈተናዎች' }
                ] : []),
                ...(userRole !== 'ተማሪ' ? [
                  { id: 'medical', label: 'ህክምና እና ጤና' },
                  { id: 'documents', label: 'የተያያዙ ሰነዶች' }
                ] : [])
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveProfileTab(tab.id)}
                  className={`px-5 py-3 text-xs font-bold border-b-2 transition-all whitespace-nowrap cursor-pointer ${
                    activeProfileTab === tab.id
                      ? 'border-blue-950 text-blue-950'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Profile Tab Contents */}
            <div className="p-6 overflow-y-auto flex-1 space-y-6 text-slate-700">
              
              {activeProfileTab === 'overview' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                  
                  {/* Basic information */}
                  <div className="bg-slate-50/50 p-5 rounded-2xl border border-slate-100 space-y-3">
                    <h3 className="font-extrabold text-blue-950 border-b border-slate-150 pb-1.5 text-sm">የተማሪው መሰረታዊ መረጃ</h3>
                    <div className="grid grid-cols-2 gap-2">
                      <p className="text-slate-500">ጾታ፦ <strong className="text-slate-800 font-semibold">{selectedStudent.gender}</strong></p>
                      <p className="text-slate-500">ዕድሜ፦ <strong className="text-slate-800 font-semibold">{selectedStudent.age} ዓመት</strong></p>
                      <p className="text-slate-500">የትውልድ ቀን፦ <strong className="text-slate-800 font-semibold">{selectedStudent.dateOfBirth}</strong></p>
                      <p className="text-slate-500">የክርስትና ጥምቀት ቀን፦ <strong className="text-slate-800 font-semibold">{selectedStudent.baptismDate || 'ያልተጠቀሰ'}</strong></p>
                      <p className="text-slate-500">ምዝገባ ቀን፦ <strong className="text-slate-800 font-semibold">{selectedStudent.registrationDate}</strong></p>
                      <p className="text-slate-500">የተመደበው ክፍል፦ <strong className="text-slate-800 font-semibold">{classes.find((c) => c.id === selectedStudent.currentClassId)?.name || 'ያልተመደበ'}</strong></p>
                    </div>
                  </div>

                  {/* Guardian details */}
                  <div className="bg-slate-50/50 p-5 rounded-2xl border border-slate-100 space-y-3">
                    <h3 className="font-extrabold text-blue-950 border-b border-slate-150 pb-1.5 text-sm">የወላጅ / የአሳዳጊ መረጃ</h3>
                    <div className="space-y-2">
                      <p className="text-slate-500">የአባት ስም፦ <strong className="text-slate-800 font-semibold">{selectedStudent.fatherName}</strong></p>
                      <p className="text-slate-500">የእናት ስም፦ <strong className="text-slate-800 font-semibold">{selectedStudent.motherName}</strong></p>
                      <p className="text-slate-500">አሳዳጊ/ተጠሪ፦ <strong className="text-slate-800 font-semibold">{selectedStudent.guardianName || selectedStudent.fatherName} ({selectedStudent.guardianRelationship})</strong></p>
                      <p className="text-slate-500">ዋና ስልክ ቁጥር፦ <strong className="text-slate-800 font-semibold font-mono">{selectedStudent.guardianPhone}</strong></p>
                      <p className="text-slate-500">የመኖሪያ አድራሻ፦ <strong className="text-slate-800 font-semibold">{selectedStudent.homeAddress}</strong></p>
                    </div>
                  </div>

                  {/* Church Sunday School Attributes */}
                  <div className="bg-slate-50/50 p-5 rounded-2xl border border-slate-100 space-y-3 md:col-span-2">
                    <h3 className="font-extrabold text-blue-950 border-b border-slate-150 pb-1.5 text-sm">የሰንበት ትምህርት ቤት ተሳትፎ እና መንፈሳዊ አገልግሎት</h3>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="p-3 bg-white border border-slate-100 rounded-xl flex items-center justify-between">
                        <span className="text-slate-500">የመዘምራን አባል?</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${selectedStudent.isChoirMember ? 'bg-green-100 text-green-800' : 'bg-slate-100 text-slate-500'}`}>
                          {selectedStudent.isChoirMember ? 'አዎ' : 'አይደለም'}
                        </span>
                      </div>
                      <div className="p-3 bg-white border border-slate-100 rounded-xl flex items-center justify-between">
                        <span className="text-slate-500">ዲያቆን?</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${selectedStudent.isDeacon ? 'bg-green-100 text-green-800' : 'bg-slate-100 text-slate-500'}`}>
                          {selectedStudent.isDeacon ? 'አዎ' : 'አይደለም'}
                        </span>
                      </div>
                      <div className="p-3 bg-white border border-slate-100 rounded-xl flex items-center justify-between">
                        <span className="text-slate-500">ንባብ አገልግሎት?</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${selectedStudent.isReader ? 'bg-green-100 text-green-800' : 'bg-slate-100 text-slate-500'}`}>
                          {selectedStudent.isReader ? 'አዎ' : 'አይደለም'}
                        </span>
                      </div>
                      <div className="p-3 bg-white border border-slate-100 rounded-xl flex items-center justify-between">
                        <span className="text-slate-500">በጎ ፈቃደኛ?</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${selectedStudent.isVolunteer ? 'bg-green-100 text-green-800' : 'bg-slate-100 text-slate-500'}`}>
                          {selectedStudent.isVolunteer ? 'አዎ' : 'አይደለም'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeProfileTab === 'attendance' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-extrabold text-slate-800 text-sm">የተማሪው የቅርብ ጊዜ መገኘት</h3>
                    <span className="text-xs bg-green-50 text-green-700 px-3 py-1 rounded-full font-bold">አማካይ የመገኘት መቶኛ፦ 95%</span>
                  </div>
                  <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 space-y-2">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-2 text-xs font-bold text-slate-500">
                      <span>ቀን</span>
                      <span>ትምህርት / መርሐ ግብር</span>
                      <span>ሁኔታ</span>
                    </div>
                    {[
                      { date: '2026-07-12', lesson: 'የመላእክት አገልግሎት እና ስሞች', status: 'ተገኝቷል' },
                      { date: '2026-07-05', lesson: 'የቤተክርስቲያን ታሪክ መግቢያ', status: 'ተገኝቷል' },
                      { date: '2026-06-28', lesson: 'ጸሎት እና አምልኮ', status: 'ዘግይቷል' },
                      { date: '2026-06-21', lesson: 'ነገረ ሃይማኖት', status: 'ፈቃድ አለው' }
                    ].map((att, idx) => (
                      <div key={idx} className="flex items-center justify-between text-xs py-2">
                        <span className="font-mono">{att.date}</span>
                        <span className="font-medium text-slate-700">{att.lesson}</span>
                        <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold ${att.status === 'ተገኝቷል' ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'}`}>{att.status}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeProfileTab === 'grades' && (
                <div className="space-y-4">
                  <h3 className="font-extrabold text-slate-800 text-sm">የፈተናዎች እና የጥቅስ ቃል ፈተና ውጤቶች</h3>
                  <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 space-y-2">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-2 text-xs font-bold text-slate-500">
                      <span>የፈተናው ስም</span>
                      <span>ክፍል</span>
                      <span>ማለፊያ</span>
                      <span>ያገኘው ውጤት</span>
                      <span>ደረጃ / ማዕረግ</span>
                    </div>
                    {[
                      { exam: 'የአዲስ ኪዳን አጠቃላይ ጥናት', subject: 'መጽሐፍ ቅዱስ ጥናት', pass: '60/100', score: '92/100', grade: 'A (በጣም ጥሩ)' },
                      { exam: 'የውዳሴ ማርያም የቃል ዝማሬ', subject: 'ዜማ ክፍል', pass: '50/100', score: '88/100', grade: 'B+ (እጅግ በጣም ጥሩ)' }
                    ].map((res, idx) => (
                      <div key={idx} className="flex items-center justify-between text-xs py-2">
                        <span className="font-medium text-slate-800">{res.exam}</span>
                        <span>{res.subject}</span>
                        <span className="font-mono text-slate-500">{res.pass}</span>
                        <span className="font-mono font-bold text-blue-900">{res.score}</span>
                        <span className="px-2 py-0.5 bg-blue-50 text-blue-800 rounded font-bold">{res.grade}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeProfileTab === 'medical' && (
                <div className="bg-slate-50/50 p-5 rounded-2xl border border-slate-100 space-y-4 text-xs">
                  <h3 className="font-extrabold text-blue-950 border-b border-slate-150 pb-1.5 text-sm">ህክምና እና የጤና መረጃ</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <p className="text-slate-500">የደም አይነት፦ <strong className="text-slate-800 font-semibold">{selectedStudent.bloodGroup || 'O+'}</strong></p>
                    <p className="text-slate-500">የህክምና ሁኔታ/በሽታ፦ <strong className="text-slate-800 font-semibold">{selectedStudent.medicalCondition || 'የለም'}</strong></p>
                    <p className="text-slate-500">የአለርጂ ችግር፦ <strong className="text-slate-800 font-semibold">{selectedStudent.allergies || 'የለውም'}</strong></p>
                    <p className="text-slate-500">የሚወስደው መድሃኒት፦ <strong className="text-slate-800 font-semibold">{selectedStudent.medications || 'የለም'}</strong></p>
                    <div className="col-span-2 border-t border-slate-100 pt-3 space-y-2">
                      <p className="text-slate-500 font-semibold">የአደጋ ጊዜ ተጠሪ ተወካይ፦</p>
                      <p className="text-slate-500">ተጠሪ ስም፦ <strong className="text-slate-800 font-semibold">{selectedStudent.emergencyContactName} ({selectedStudent.guardianRelationship})</strong></p>
                      <p className="text-slate-500">የአደጋ ጊዜ ስልክ ቁጥር፦ <strong className="text-slate-800 font-semibold font-mono">{selectedStudent.emergencyContactPhone}</strong></p>
                    </div>
                  </div>
                </div>
              )}

              {activeProfileTab === 'documents' && (
                <div className="space-y-4 text-xs">
                  <h3 className="font-extrabold text-slate-800 text-sm">የተማሪው የልደት እና የጥምቀት ሰነዶች</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[
                      { name: 'የጥምቀት ምስክር ወረቀት (Baptism Certificate)', type: 'PDF Document', size: '1.2 MB' },
                      { name: 'የልደት ምስክር ወረቀት (Birth Certificate)', type: 'Image File (PNG)', size: '840 KB' }
                    ].map((doc, idx) => (
                      <div key={idx} className="p-4 bg-slate-50 border border-slate-150 rounded-2xl flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="p-2.5 bg-blue-100 text-blue-900 rounded-xl">
                            <FileText className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="font-bold text-slate-800">{doc.name}</p>
                            <p className="text-[10px] text-slate-400 font-semibold">{doc.type} • {doc.size}</p>
                          </div>
                        </div>
                        <button className="px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-600 rounded-lg font-bold cursor-pointer">
                          እይ
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: ID Card QR Code generator printable layout */}
      {showIDCard && selectedStudent && (
        <div className="fixed inset-0 bg-slate-900/75 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl p-6 space-y-6 relative border-t-8 border-amber-400">
            <button
              onClick={() => setShowIDCard(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 focus:outline-none"
            >
              <X className="w-6 h-6" />
            </button>

            <div className="text-center">
              <h2 className="text-lg font-black text-slate-800">የተማሪ መታወቂያ ካርድ</h2>
              <p className="text-xs text-slate-500">የፍሬ ሃይማኖት ሰንበት ትምህርት ቤት ኦፊሴላዊ መታወቂያ</p>
            </div>

            {/* Printable ID Card Container */}
            <div id="id-card-print" className="mx-auto w-80 bg-gradient-to-br from-blue-950 via-blue-900 to-indigo-950 text-white rounded-3xl p-5 border-2 border-amber-400 shadow-xl space-y-4 relative overflow-hidden">
              {/* Background texture watermark */}
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.05)_1px,transparent_1px)] [background-size:12px_12px] opacity-30"></div>
              
              {/* Top Bar with brand logo */}
              <div className="flex items-center gap-2 border-b border-white/10 pb-2 relative z-10">
                <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center p-1 shrink-0">
                  <svg viewBox="0 0 100 100" className="w-8 h-8 text-amber-500">
                    <path d="M50 15 v55 M30 32 h40" stroke="currentColor" strokeWidth="8" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-[10px] font-black tracking-wide leading-none text-white">ፍሬ ሃይማኖት ሰንበት ት/ቤት</h3>
                  <p className="text-[7px] text-amber-400 font-bold leading-none mt-0.5 uppercase">Student ID Card</p>
                </div>
              </div>

              {/* Photos and Details Layout */}
              <div className="flex gap-4 relative z-10 text-xs">
                {/* Photo frame */}
                <div className="space-y-1.5 shrink-0 flex flex-col items-center">
                  <img
                    src={selectedStudent.photo || 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=200'}
                    alt={selectedStudent.fullNameAmharic}
                    className="w-20 h-24 rounded-lg object-cover border-2 border-amber-400"
                  />
                  <span className="text-[8px] bg-red-600 font-extrabold px-1.5 py-0.5 rounded text-white tracking-widest uppercase">
                    STUDENT
                  </span>
                </div>

                {/* Details list */}
                <div className="space-y-2 min-w-0">
                  <div className="space-y-0.5">
                    <p className="text-[8px] text-amber-400 font-bold uppercase">ስም (Full Name)</p>
                    <p className="font-extrabold text-sm truncate">{selectedStudent.fullNameAmharic}</p>
                    <p className="text-[10px] text-slate-200 truncate">{selectedStudent.fullNameEnglish}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[9px]">
                    <div>
                      <p className="text-amber-400/80 font-semibold leading-none">መለያ ቁጥር (ID)</p>
                      <p className="font-bold font-mono text-white mt-0.5">{selectedStudent.studentId}</p>
                    </div>
                    <div>
                      <p className="text-amber-400/80 font-semibold leading-none">ክፍል (Class)</p>
                      <p className="font-bold text-white mt-0.5 truncate">
                        {classes.find((c) => c.id === selectedStudent.currentClassId)?.name || 'ያልተመደበ'}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-0.5 text-[8px]">
                    <p className="text-amber-400/80 font-semibold leading-none">የአደጋ ጊዜ ስልክ (Emergency Contact)</p>
                    <p className="font-bold text-white font-mono">{selectedStudent.emergencyContactPhone}</p>
                  </div>
                </div>
              </div>

              {/* Footer barcode / QR and church verify seal */}
              <div className="border-t border-white/10 pt-2 flex items-center justify-between text-[7px] relative z-10">
                <div className="space-y-0.5">
                  <p className="text-slate-400 leading-none">የተሰጠበት ቀን፦ 12/09/2018</p>
                  <p className="text-slate-400 leading-none">የሚያበቃበት ቀን፦ 12/09/2020</p>
                </div>

                {/* Vector QR Code drawing inside ID card */}
                <div className="w-10 h-10 bg-white rounded p-0.5 border border-amber-400">
                  <svg viewBox="0 0 20 20" className="w-full h-full text-blue-950">
                    <rect x="0" y="0" width="6" height="6" fill="currentColor" />
                    <rect x="1" y="1" width="4" height="4" fill="white" />
                    <rect x="2" y="2" width="2" height="2" fill="currentColor" />
                    
                    <rect x="14" y="0" width="6" height="6" fill="currentColor" />
                    <rect x="15" y="1" width="4" height="4" fill="white" />
                    <rect x="16" y="2" width="2" height="2" fill="currentColor" />

                    <rect x="0" y="14" width="6" height="6" fill="currentColor" />
                    <rect x="1" y="15" width="4" height="4" fill="white" />
                    <rect x="16" y="16" width="3" height="3" fill="currentColor" />

                    {/* Random geometric bits inside the vector qr */}
                    <rect x="8" y="2" width="2" height="4" fill="currentColor" />
                    <rect x="8" y="8" width="4" height="2" fill="currentColor" />
                    <rect x="2" y="8" width="2" height="4" fill="currentColor" />
                    <rect x="14" y="8" width="4" height="2" fill="currentColor" />
                    <rect x="10" y="12" width="2" height="6" fill="currentColor" />
                    <rect x="6" y="14" width="2" height="2" fill="currentColor" />
                    <rect x="14" y="14" width="2" height="2" fill="currentColor" />
                  </svg>
                </div>
              </div>
            </div>

            {/* Print trigger button */}
            <div className="flex gap-2">
              <button
                onClick={() => {
                  window.print();
                }}
                className="flex-1 bg-blue-950 hover:bg-blue-900 text-white font-bold py-2.5 rounded-xl transition-all shadow text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                መታወቂያውን አትም (Print ID)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: Student Class Promotion */}
      {showPromotionModal && selectedStudent && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <form onSubmit={handlePromoteSubmit} className="bg-white rounded-3xl w-full max-w-md shadow-2xl p-6 space-y-4">
            <h2 className="text-base font-extrabold text-slate-800 border-b border-slate-100 pb-2 flex items-center gap-1.5">
              <Bookmark className="w-5 h-5 text-green-700" />
              የተማሪ ክፍል ማሳደጊያ (Student Promotion)
            </h2>

            <div className="p-3 bg-slate-50 rounded-xl space-y-1.5">
              <p className="text-xs text-slate-600">ተማሪ፦ <strong className="text-slate-800 font-bold">{selectedStudent.fullNameAmharic}</strong></p>
              <p className="text-xs text-slate-600">የአሁኑ ክፍል፦ <strong className="text-blue-900 font-bold">
                {classes.find((c) => c.id === selectedStudent.currentClassId)?.name || 'ያልተመደበ'}
              </strong></p>
            </div>

            <div className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="block font-semibold text-slate-700">የሚቀጥለው ማሳደጊያ ክፍል</label>
                <select
                  value={promotionClass}
                  onChange={(e) => setPromotionClass(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:border-blue-950 text-slate-800"
                >
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>{cls.name} ({cls.ageGroup})</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="block font-semibold text-slate-700">የሚመድቡት መምህር (መምረጫ)</label>
                <select
                  value={promotionTeacher}
                  onChange={(e) => setPromotionTeacher(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:border-blue-950 text-slate-800"
                >
                  <option value="">ቀድሞ የነበረውን መምህር ቀጥል</option>
                  {teachers.map((tc) => (
                    <option key={tc.id} value={tc.id}>{tc.fullNameAmharic}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex gap-2 justify-end pt-2 text-xs">
              <button
                type="button"
                onClick={() => setShowPromotionModal(false)}
                className="px-4 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 font-bold rounded-xl cursor-pointer"
              >
                ይቅር
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-blue-950 hover:bg-blue-900 text-amber-300 font-bold rounded-xl shadow cursor-pointer"
              >
                ክፍል አሳድግ
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 4: Multi-step registration Wizard (Add/Edit student) */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
          <form onSubmit={handleFormSubmit} className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            
            {/* Form Header */}
            <div className="bg-gradient-to-r from-blue-950 to-blue-900 p-5 text-white flex items-center justify-between shrink-0">
              <div>
                <h2 className="text-base font-bold flex items-center gap-1.5">
                  <GraduationCap className="w-5 h-5 text-amber-400" />
                  {isEditMode ? 'የተማሪ መረጃ ማስተካከያ ፎርም' : 'አዲስ ተማሪ ምዝገባ ፎርም'}
                </h2>
                <p className="text-[10px] text-slate-300 mt-0.5">ሁሉም መረጃዎች በአማርኛ እና ትክክለኛ እንዲሆኑ ያረጋግጡ።</p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1 text-white hover:bg-white/10 rounded-lg"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Steps indicator bar */}
            <div className="bg-slate-50 border-b border-slate-100 px-6 py-3 flex justify-between items-center shrink-0">
              {[
                { step: 1, label: 'መሰረታዊ መረጃ' },
                { step: 2, label: 'የወላጅ/አሳዳጊ' },
                { step: 3, label: 'ሰንበት ት/ቤት መረጃ' },
                { step: 4, label: 'ህክምና እና ጤና' },
                { step: 5, label: 'ማጠቃለያ' }
              ].map((s) => (
                <div key={s.step} className="flex items-center gap-2 text-[10px] font-bold">
                  <span className={`w-6 h-6 rounded-full flex items-center justify-center border font-mono ${
                    formStep === s.step
                      ? 'bg-blue-950 text-white border-blue-950 font-extrabold'
                      : formStep > s.step
                      ? 'bg-green-100 text-green-800 border-green-200'
                      : 'bg-white text-slate-400 border-slate-200'
                  }`}>
                    {s.step}
                  </span>
                  <span className={`hidden md:block ${formStep === s.step ? 'text-blue-950 font-extrabold' : 'text-slate-400'}`}>{s.label}</span>
                </div>
              ))}
            </div>

            {/* Live Error Alert */}
            {formError && (
              <div className="mx-6 mt-4 p-3 bg-red-50 border border-red-150 text-red-600 rounded-xl text-xs flex items-center gap-2 shrink-0">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            {/* Scrollable Form Fields Content */}
            <div className="p-6 overflow-y-auto flex-1 space-y-4 text-xs text-slate-700">
              
              {formStep === 1 && (
                /* Step 1: Basic Information */
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="block font-semibold text-slate-700">ሙሉ ስም (በአማርኛ) *</label>
                      <input
                        type="text"
                        required
                        value={formData.fullNameAmharic || ''}
                        onChange={(e) => setFormData({ ...formData, fullNameAmharic: e.target.value })}
                        placeholder="ለምሳሌ: ሳሙኤል ዘነበ ወልደየስ"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 focus:outline-none focus:border-blue-950 focus:bg-white text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block font-semibold text-slate-700">ሙሉ ስም (በእንግሊዝኛ) *</label>
                      <input
                        type="text"
                        required
                        value={formData.fullNameEnglish || ''}
                        onChange={(e) => setFormData({ ...formData, fullNameEnglish: e.target.value })}
                        placeholder="e.g. Samuel Zenebe Weldeyes"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 focus:outline-none focus:border-blue-950 focus:bg-white text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-start">
                    <div className="space-y-1">
                      <label className="block font-semibold text-slate-700">ጾታ *</label>
                      <select
                        value={formData.gender || 'ወንድ'}
                        onChange={(e) => setFormData({ ...formData, gender: e.target.value as 'ወንድ' | 'ሴት' })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-800 focus:outline-none"
                      >
                        <option value="ወንድ">ወንድ</option>
                        <option value="ሴት">ሴት</option>
                      </select>
                    </div>

                    <div className="sm:col-span-2 bg-slate-50 border border-slate-150 rounded-2xl p-4 space-y-3">
                      <div className="flex items-center justify-between border-b border-slate-150 pb-2">
                        <span className="font-extrabold text-blue-950 text-[11px] flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-amber-500" />
                          የትውልድ ቀን እና ዕድሜ መሙያ
                        </span>
                        
                        {/* Calendar Type Toggle */}
                        <div className="flex bg-slate-200 p-0.5 rounded-lg text-[9px] font-bold">
                          <button
                            type="button"
                            onClick={() => updateBirthDateData('EC', birthYear === 2010 && birthCalendarType === 'GC' ? 2010 : (birthCalendarType === 'GC' ? birthYear - 8 : birthYear), birthMonth, birthDay)}
                            className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                              birthCalendarType === 'EC'
                                ? 'bg-white text-blue-950 shadow-xs'
                                : 'text-slate-500 hover:text-slate-800'
                            }`}
                          >
                            የኢትዮጵያ (ዓ.ም)
                          </button>
                          <button
                            type="button"
                            onClick={() => updateBirthDateData('GC', birthCalendarType === 'EC' ? birthYear + 8 : birthYear, birthMonth, birthDay)}
                            className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                              birthCalendarType === 'GC'
                                ? 'bg-white text-blue-950 shadow-xs'
                                : 'text-slate-500 hover:text-slate-800'
                            }`}
                          >
                            Gregorian (G.C.)
                          </button>
                        </div>
                      </div>

                      {/* Dropdown selectors for Year, Month, Day */}
                      <div className="grid grid-cols-3 gap-2">
                        {/* Month */}
                        <div className="space-y-1">
                          <label className="block text-[10px] font-bold text-slate-500">ወር</label>
                          <select
                            value={birthMonth}
                            onChange={(e) => updateBirthDateData(birthCalendarType, birthYear, parseInt(e.target.value, 10), birthDay)}
                            className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-[11px] text-slate-800 focus:outline-none"
                          >
                            {birthCalendarType === 'EC'
                              ? [
                                  'መስከረም', 'ጥቅምት', 'ህዳር', 'ታህሳስ', 'ጥር', 'የካቲት', 'መጋቢት', 'ሚያዚያ', 'ግንቦት', 'ሰኔ', 'ሐምሌ', 'ነሐሴ', 'ጳጉሜ'
                                ].map((m, idx) => (
                                  <option key={idx} value={idx + 1}>
                                    {idx + 1} - {m}
                                  </option>
                                ))
                              : [
                                  'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'
                                ].map((m, idx) => (
                                  <option key={idx} value={idx + 1}>
                                    {idx + 1} - {m}
                                  </option>
                                ))
                            }
                          </select>
                        </div>

                        {/* Day */}
                        <div className="space-y-1">
                          <label className="block text-[10px] font-bold text-slate-500">ቀን</label>
                          <select
                            value={birthDay}
                            onChange={(e) => updateBirthDateData(birthCalendarType, birthYear, birthMonth, parseInt(e.target.value, 10))}
                            className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-[11px] text-slate-800 focus:outline-none font-mono"
                          >
                            {Array.from({ length: birthCalendarType === 'EC' && birthMonth === 13 ? 6 : 31 }, (_, i) => i + 1).map((d) => (
                              <option key={d} value={d}>
                                {d}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Year */}
                        <div className="space-y-1">
                          <label className="block text-[10px] font-bold text-slate-500">ዓመት</label>
                          <select
                            value={birthYear}
                            onChange={(e) => updateBirthDateData(birthCalendarType, parseInt(e.target.value, 10), birthMonth, birthDay)}
                            className="w-full bg-white border border-slate-200 rounded-xl px-2 py-1.5 text-[11px] text-slate-800 focus:outline-none font-mono"
                          >
                            {birthCalendarType === 'EC'
                              ? Array.from({ length: 45 }, (_, i) => 2025 - i).filter(y => y >= 1970 && y <= 2018).map((y) => (
                                  <option key={y} value={y}>
                                    {y} ዓ.ም
                                  </option>
                                ))
                              : Array.from({ length: 45 }, (_, i) => 2026 - i).filter(y => y >= 1980 && y <= 2026).map((y) => (
                                  <option key={y} value={y}>
                                    {y} (G.C.)
                                  </option>
                                ))
                            }
                          </select>
                        </div>
                      </div>

                      {/* Quick Age Select badges */}
                      <div className="space-y-1">
                        <label className="block text-[10px] font-bold text-slate-500">በዕድሜ ፈጣን ምርጫ (ቀላል መንገድ) *</label>
                        <div className="flex flex-wrap gap-1.5">
                          {[4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18].map((ageVal) => {
                            const isSelected = formData.age === ageVal;
                            return (
                              <button
                                key={ageVal}
                                type="button"
                                onClick={() => handleQuickAgeSelect(ageVal)}
                                className={`px-2.5 py-1 rounded-full text-[10px] font-black transition-all cursor-pointer ${
                                  isSelected
                                    ? 'bg-amber-400 text-blue-950 border border-amber-500 scale-105'
                                    : 'bg-white hover:bg-slate-100 border border-slate-200 text-slate-600'
                                }`}
                              >
                                {ageVal} ዓመት
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Summary indicator */}
                      <div className="bg-blue-900/5 rounded-xl p-2.5 border border-blue-900/10 flex items-center justify-between text-[10px] font-bold text-blue-950">
                        <span>የተመረጠው የልደት ቀን፦ <strong className="text-amber-700 font-extrabold">{formData.dateOfBirth}</strong></span>
                        <span className="bg-blue-100 px-2.5 py-1 rounded-lg text-[10px] text-blue-900 font-extrabold">ዕድሜ፦ {formData.age} ዓመት</span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="block font-semibold text-slate-700">የክርስትና ስም (Baptismal Name) *</label>
                      <input
                        type="text"
                        required
                        value={formData.baptismalName || ''}
                        onChange={(e) => setFormData({ ...formData, baptismalName: e.target.value })}
                        placeholder="ለምሳሌ: ወልደ ስላሴ"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-none text-slate-800 focus:bg-white"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block font-semibold text-slate-700">ቴሌግራም መለያ ስም (Telegram Username)</label>
                      <input
                        type="text"
                        value={formData.telegramUsername || ''}
                        onChange={(e) => setFormData({ ...formData, telegramUsername: e.target.value.replace('@', '') })}
                        placeholder="e.g. johndoe (ያለ @ ምልክት)"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-none text-slate-800 focus:bg-white font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="block font-semibold text-slate-700">ተማሪ ፎቶግራፍ (Student Photo)</label>
                      <div className="flex items-center gap-3">
                        <img
                          src={formData.photo || 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=200'}
                          alt="preview"
                          className="w-12 h-12 rounded-xl object-cover border border-slate-200"
                        />
                        <label className="flex items-center gap-1.5 px-3 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-250 rounded-xl cursor-pointer font-bold text-slate-600 transition-all text-[11px]">
                          <Upload className="w-4 h-4 text-slate-500" />
                          ፎቶ ምረጥ
                          <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                        </label>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {formStep === 2 && (
                /* Step 2: Guardian Information */
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="block font-semibold text-slate-700">የአባት ስም *</label>
                      <input
                        type="text"
                        required
                        value={formData.fatherName || ''}
                        onChange={(e) => setFormData({ ...formData, fatherName: e.target.value, guardianName: e.target.value })}
                        placeholder="የአባት ስም"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-none text-slate-800"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block font-semibold text-slate-700">የእናት ስም *</label>
                      <input
                        type="text"
                        required
                        value={formData.motherName || ''}
                        onChange={(e) => setFormData({ ...formData, motherName: e.target.value })}
                        placeholder="የእናት ሙሉ ስም"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-none text-slate-800"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="block font-semibold text-slate-700">የአሳዳጊ ስልክ ቁጥር *</label>
                      <input
                        type="text"
                        required
                        value={formData.guardianPhone || ''}
                        onChange={(e) => setFormData({ ...formData, guardianPhone: e.target.value, emergencyContactPhone: e.target.value })}
                        placeholder="+251 9--"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 font-mono focus:outline-none text-slate-800"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block font-semibold text-slate-700">የመኖሪያ አድራሻ (ከተማ/ክፍለ ከተማ) *</label>
                      <input
                        type="text"
                        required
                        value={formData.homeAddress || ''}
                        onChange={(e) => setFormData({ ...formData, homeAddress: e.target.value })}
                        placeholder="ለምሳሌ: አዲስ አበባ፣ የካ ክፍለ ከተማ"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-none text-slate-800"
                      />
                    </div>
                  </div>
                </div>
              )}

              {formStep === 3 && (
                /* Step 3: Church Sunday School Info */
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="block font-semibold text-slate-700">ይመደብበት የመማሪያ ክፍል *</label>
                      <select
                        value={formData.currentClassId || ''}
                        onChange={(e) => setFormData({ ...formData, currentClassId: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-800 focus:outline-none"
                      >
                        {classes.map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="block font-semibold text-slate-700">የቅዳሴ ወይም ትምህርት ሰዓት *</label>
                      <select
                        value={formData.sundayServiceTime || 'ጠዋት 11:30 - 2:00 (ቅዳሴ)'}
                        onChange={(e) => setFormData({ ...formData, sundayServiceTime: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-800"
                      >
                        <option value="ጠዋት 11:30 - 2:00 (ቅዳሴ)">ጠዋት 11:30 - 2:00 (ቅዳሴ)</option>
                        <option value="ጠዋት 2:00 - 4:00 (ማኅሌት/ትምህርት)">ጠዋት 2:00 - 4:00 (ማኅሌት/ትምህርት)</option>
                        <option value="ከሰዓት 8:00 - 10:00 (ጉባኤ)">ከሰዓት 8:00 - 10:00 (ጉባኤ)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-slate-100 pt-3">
                    <div className="space-y-1">
                      <label className="block font-semibold text-slate-700">የተጠቃሚ ስም (Student Username)</label>
                      <input
                        type="text"
                        value={formData.username || ''}
                        onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                        placeholder="ለምሳሌ: student.samuel"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 focus:outline-none focus:border-blue-950 focus:bg-white text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block font-semibold text-slate-700">የይለፍ ቃል (Student Password)</label>
                      <input
                        type="password"
                        value={formData.password || ''}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        placeholder="የይለፍ ቃል"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 focus:outline-none focus:border-blue-950 focus:bg-white text-xs"
                      />
                    </div>
                  </div>

                  <div className="border-t border-slate-100 pt-3 space-y-2">
                    <p className="font-semibold text-slate-700">በሰንበት ትምህርት ቤቱ ውስጥ የአገልግሎት ዘርፎች (ተሳታፊ የሆኑባቸውን ይምረጡ)</p>
                    <div className="grid grid-cols-2 gap-3">
                      <label className="flex items-center gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-150 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.isChoirMember || false}
                          onChange={(e) => setFormData({ ...formData, isChoirMember: e.target.checked })}
                          className="rounded text-blue-950 focus:ring-blue-950"
                        />
                        <span>የዝማሬ / የቅኔ መዘምራን አባል</span>
                      </label>
                      <label className="flex items-center gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-150 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.isDeacon || false}
                          onChange={(e) => setFormData({ ...formData, isDeacon: e.target.checked })}
                          className="rounded text-blue-950"
                        />
                        <span>የተቀባ ዲያቆን (የቤተ መቅደስ አገልግሎት)</span>
                      </label>
                      <label className="flex items-center gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-150 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.isReader || false}
                          onChange={(e) => setFormData({ ...formData, isReader: e.target.checked })}
                          className="rounded text-blue-950"
                        />
                        <span>የመጽሐፍ ቅዱስ ንባብ እና ስርዓት መሪ</span>
                      </label>
                      <label className="flex items-center gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-150 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.isVolunteer || false}
                          onChange={(e) => setFormData({ ...formData, isVolunteer: e.target.checked })}
                          className="rounded text-blue-950"
                        />
                        <span>የሰንበት ት/ቤት በጎ ፈቃደኛ አገልግሎት</span>
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {formStep === 4 && (
                /* Step 4: Medical Information */
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="block font-semibold text-slate-700">የደም ዓይነት</label>
                      <select
                        value={formData.bloodGroup || 'O+'}
                        onChange={(e) => setFormData({ ...formData, bloodGroup: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-800 focus:outline-none"
                      >
                        <option value="A+">A+</option>
                        <option value="A-">A-</option>
                        <option value="B+">B+</option>
                        <option value="B-">B-</option>
                        <option value="AB+">AB+</option>
                        <option value="AB-">AB-</option>
                        <option value="O+">O+</option>
                        <option value="O-">O-</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="block font-semibold text-slate-700">የአደጋ ጊዜ ተጠሪ ስም *</label>
                      <input
                        type="text"
                        required
                        value={formData.emergencyContactName || ''}
                        onChange={(e) => setFormData({ ...formData, emergencyContactName: e.target.value })}
                        placeholder="የአደጋ ጊዜ ተጠሪ ስም"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="block font-semibold text-slate-700">የአለርጂ ችግሮች (ካሉ)</label>
                      <input
                        type="text"
                        value={formData.allergies || ''}
                        onChange={(e) => setFormData({ ...formData, allergies: e.target.value })}
                        placeholder="ለምሳሌ: የአቧራ አለርጂ"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block font-semibold text-slate-700">ቋሚ የሚወስደው መድሃኒት / የጤና ጉድለት</label>
                      <input
                        type="text"
                        value={formData.medications || ''}
                        onChange={(e) => setFormData({ ...formData, medications: e.target.value })}
                        placeholder="የጤና ሁኔታዎች"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800"
                      />
                    </div>
                  </div>
                </div>
              )}

              {formStep === 5 && (
                /* Step 5: Summary Confirmation */
                <div className="space-y-4">
                  <div className="p-4 bg-green-50 border border-green-100 rounded-2xl flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-extrabold text-green-900">የምዝገባ መረጃ ዝግጁ ነው!</h4>
                      <p className="text-[10px] text-green-700 mt-0.5">ሁሉም ደረጃዎች በትክክል ተሞልተዋል። እባክዎ መረጃውን ካረጋገጡ በኋላ 'አስቀምጥ' የሚለውን ይጫኑ።</p>
                    </div>
                  </div>

                  <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 space-y-2 text-slate-600 leading-relaxed">
                    <p>• የተማሪው ሙሉ ስም፦ <strong className="text-slate-900">{formData.fullNameAmharic}</strong></p>
                    <p>• ጾታ እና ዕድሜ፦ <strong className="text-slate-900">{formData.gender}፣ {formData.age} ዓመት</strong></p>
                    <p>• የክርስትና ስም፦ <strong className="text-slate-900">{formData.baptismalName}</strong></p>
                    <p>• ወላጅ እና ስልክ ቁጥር፦ <strong className="text-slate-900">{formData.fatherName} • {formData.guardianPhone}</strong></p>
                    <p>• የተመደበው ክፍል፦ <strong className="text-slate-900">
                      {classes.find((c) => c.id === formData.currentClassId)?.name || 'ያልተመደበ'}
                    </strong></p>
                  </div>
                </div>
              )}

            </div>

            {/* Actions Footer */}
            <div className="bg-slate-50 border-t border-slate-100 p-4 flex justify-between shrink-0 text-xs">
              <button
                type="button"
                disabled={formStep === 1}
                onClick={() => setFormStep(formStep - 1)}
                className="px-4 py-2.5 bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 font-bold rounded-xl disabled:opacity-50 cursor-pointer"
              >
                ወደኋላ ተመለስ
              </button>
              
              <button
                type="submit"
                className="px-5 py-2.5 bg-blue-950 hover:bg-blue-900 text-amber-300 font-extrabold rounded-xl flex items-center gap-1.5 shadow active:scale-95 cursor-pointer"
              >
                {formStep === 5 ? (isEditMode ? 'አስተካክል (አስቀምጥ)' : 'ምዝገባውን ጨርስ') : 'ቀጣይ ደረጃ'}
                {formStep < 5 && <ArrowRight className="w-4.5 h-4.5" />}
              </button>
            </div>

          </form>
        </div>
      )}

    </div>
  );
}
