/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useNavigate } from 'react-router-dom';
import { 
  collection, 
  addDoc, 
  onSnapshot, 
  updateDoc, 
  deleteDoc,
  doc, 
  query, 
  orderBy, 
  where,
  Timestamp,
  getDocFromServer,
  setDoc
} from 'firebase/firestore';
import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  onAuthStateChanged, 
  signOut,
  User as FirebaseUser 
} from 'firebase/auth';
import { db, auth } from './firebase';
import { 
  UserPlus, 
  ShieldCheck, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Phone, 
  IdCard, 
  User, 
  LogOut,
  ArrowRight,
  LayoutDashboard,
  Search,
  Filter,
  Trash2,
  Users,
  LogIn,
  Mail
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// Utility for tailwind classes
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Types ---
interface Registration {
  id: string;
  fullName: string;
  phoneNumber: string;
  nationalId: string;
  userEmail: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

interface Supervisor {
  id: string;
  name: string;
  lastLogin: string;
}

// --- Components ---

const Header = ({ user, onLogout }: { user: FirebaseUser | null, onLogout: () => void }) => (
  <header className="bg-emerald-700 text-white p-6 shadow-lg">
    <div className="max-w-6xl mx-auto flex justify-between items-center">
      <Link to="/" className="text-2xl font-bold flex items-center gap-2">
        <div className="bg-white p-2 rounded-full">
          <UserPlus className="text-emerald-700 w-6 h-6" />
        </div>
        نظام تسجيل المعتكفين
      </Link>
      
      {user && (
        <div className="flex items-center gap-4">
          <div className="hidden md:block text-right">
            <p className="text-xs text-emerald-200">مرحباً بك</p>
            <p className="text-sm font-bold">{user.displayName || user.email}</p>
          </div>
          <button 
            onClick={onLogout}
            className="p-2 hover:bg-emerald-600 rounded-full transition-colors"
            title="تسجيل الخروج"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      )}
    </div>
  </header>
);

const LandingPage = () => (
  <div className="min-h-[80vh] flex flex-col items-center justify-center p-4 text-center">
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-2xl bg-white p-10 rounded-3xl shadow-2xl border border-emerald-100"
    >
      <h1 className="text-4xl font-bold text-emerald-900 mb-6 font-display">مرحباً بكم في نظام الاعتكاف</h1>
      <p className="text-emerald-700 mb-10 text-lg">يرجى اختيار نوع الدخول للمتابعة</p>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Link 
          to="/register" 
          className="group bg-emerald-50 hover:bg-emerald-600 p-8 rounded-2xl border-2 border-emerald-200 hover:border-emerald-600 transition-all duration-300 flex flex-col items-center gap-4"
        >
          <UserPlus className="w-12 h-12 text-emerald-600 group-hover:text-white" />
          <span className="text-xl font-bold text-emerald-800 group-hover:text-white">تسجيل معتكف جديد</span>
        </Link>
        
        <Link 
          to="/admin-login" 
          className="group bg-slate-50 hover:bg-slate-800 p-8 rounded-2xl border-2 border-slate-200 hover:border-slate-800 transition-all duration-300 flex flex-col items-center gap-4"
        >
          <ShieldCheck className="w-12 h-12 text-slate-600 group-hover:text-white" />
          <span className="text-xl font-bold text-slate-800 group-hover:text-white">لوحة الإدارة</span>
        </Link>
      </div>
    </motion.div>
  </div>
);

const RegistrationForm = ({ user }: { user: FirebaseUser | null }) => {
  const [formData, setFormData] = useState({ fullName: '', phoneNumber: '', nationalId: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [existingReg, setExistingReg] = useState<Registration | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    const q = query(collection(db, 'registrations'), where('userEmail', '==', user.email));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      if (!snapshot.empty) {
        const data = snapshot.docs[0].data() as Registration;
        setExistingReg({ id: snapshot.docs[0].id, ...data });
      } else {
        setExistingReg(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (err) {
      console.error(err);
      setError('حدث خطأ أثناء تسجيل الدخول.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setIsSubmitting(true);
    setError('');

    try {
      await addDoc(collection(db, 'registrations'), {
        ...formData,
        userEmail: user.email,
        status: 'pending',
        createdAt: new Date().toISOString()
      });
    } catch (err) {
      console.error(err);
      setError('حدث خطأ أثناء إرسال البيانات. يرجى المحاولة مرة أخرى.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-md mx-auto mt-20 p-10 bg-white rounded-3xl shadow-xl text-center border border-emerald-100"
      >
        <div className="bg-emerald-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
          <Mail className="text-emerald-600 w-10 h-10" />
        </div>
        <h2 className="text-2xl font-bold text-emerald-900 mb-4">تسجيل الدخول مطلوب</h2>
        <p className="text-emerald-700 mb-8">يجب تسجيل الدخول بحسابك (الإيميل) لتتمكن من التسجيل ومتابعة حالة طلبك.</p>
        <button 
          onClick={handleLogin}
          className="w-full bg-emerald-600 text-white py-4 rounded-xl font-bold flex items-center justify-center gap-3 hover:bg-emerald-700 transition-all shadow-lg"
        >
          <LogIn className="w-5 h-5" />
          تسجيل الدخول باستخدام جوجل
        </button>
      </motion.div>
    );
  }

  if (existingReg) {
    return (
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-md mx-auto mt-20 p-10 bg-white rounded-3xl shadow-xl text-center border border-emerald-100"
      >
        <div className={cn(
          "w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6",
          existingReg.status === 'approved' ? "bg-emerald-100" : 
          existingReg.status === 'rejected' ? "bg-red-100" : "bg-amber-100"
        )}>
          {existingReg.status === 'approved' ? <CheckCircle2 className="text-emerald-600 w-12 h-12" /> :
           existingReg.status === 'rejected' ? <XCircle className="text-red-600 w-12 h-12" /> :
           <Clock className="text-amber-600 w-12 h-12" />}
        </div>
        <h2 className="text-2xl font-bold text-emerald-900 mb-4">حالة طلبك: {
          existingReg.status === 'approved' ? 'مقبول' : 
          existingReg.status === 'rejected' ? 'مرفوض' : 'قيد الانتظار'
        }</h2>
        <p className="text-emerald-700 mb-8">
          {existingReg.status === 'pending' && 'طلبك قيد المراجعة من قبل الإدارة. يرجى العودة لاحقاً للتحقق من النتيجة.'}
          {existingReg.status === 'approved' && 'تهانينا! تم قبول طلبك للاعتكاف. يرجى مراجعة المسجد للمزيد من التفاصيل.'}
          {existingReg.status === 'rejected' && 'نعتذر منك، لم يتم قبول طلبك للاعتكاف هذه المرة.'}
        </p>
        <div className="bg-emerald-50 p-4 rounded-xl text-right mb-8">
          <p className="text-xs text-emerald-500 mb-1">بيانات التسجيل:</p>
          <p className="font-bold text-emerald-900">{existingReg.fullName}</p>
          <p className="text-sm text-emerald-700">{existingReg.phoneNumber}</p>
        </div>
        <Link to="/" className="text-emerald-600 underline text-sm">العودة للرئيسية</Link>
      </motion.div>
    );
  }

  return (
    <div className="max-w-md mx-auto mt-10 p-4">
      <motion.div 
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        className="bg-white p-8 rounded-3xl shadow-xl border border-emerald-100"
      >
        <h2 className="text-2xl font-bold text-emerald-900 mb-6 text-center">طلب تسجيل اعتكاف</h2>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-emerald-800 font-medium mb-2 flex items-center gap-2">
              <User className="w-4 h-4" /> الاسم الكامل
            </label>
            <input 
              required
              type="text"
              value={formData.fullName}
              onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
              className="w-full p-4 bg-emerald-50 border border-emerald-100 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
              placeholder="أدخل اسمك الرباعي"
            />
          </div>
          <div>
            <label className="block text-emerald-800 font-medium mb-2 flex items-center gap-2">
              <Phone className="w-4 h-4" /> رقم الهاتف
            </label>
            <input 
              required
              type="tel"
              value={formData.phoneNumber}
              onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
              className="w-full p-4 bg-emerald-50 border border-emerald-100 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
              placeholder="05xxxxxxxx"
            />
          </div>
          <div>
            <label className="block text-emerald-800 font-medium mb-2 flex items-center gap-2">
              <IdCard className="w-4 h-4" /> رقم الهوية / الإقامة
            </label>
            <input 
              required
              type="text"
              value={formData.nationalId}
              onChange={(e) => setFormData({ ...formData, nationalId: e.target.value })}
              className="w-full p-4 bg-emerald-50 border border-emerald-100 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
              placeholder="أدخل رقم الهوية"
            />
          </div>
          
          {error && <p className="text-red-600 text-sm bg-red-50 p-3 rounded-lg">{error}</p>}
          
          <button 
            disabled={isSubmitting}
            type="submit"
            className={cn(
              "w-full py-4 rounded-xl font-bold text-white transition-all",
              isSubmitting ? "bg-emerald-400 cursor-not-allowed" : "bg-emerald-600 hover:bg-emerald-700 shadow-lg hover:shadow-emerald-200"
            )}
          >
            {isSubmitting ? 'جاري الإرسال...' : 'إرسال الطلب'}
          </button>
        </form>
      </motion.div>
    </div>
  );
};

const AdminLogin = ({ onLogin }: { onLogin: (name: string) => void }) => {
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('يرجى إدخال اسمك أولاً');
      return;
    }
    if (password === 'Oamt@7876330') {
      try {
        // Log supervisor login
        const supervisorId = name.trim().replace(/\s+/g, '-').toLowerCase();
        await setDoc(doc(db, 'supervisors', supervisorId), {
          name: name.trim(),
          lastLogin: new Date().toISOString()
        });
        onLogin(name.trim());
        navigate('/admin');
      } catch (err) {
        console.error(err);
        setError('حدث خطأ أثناء تسجيل الدخول.');
      }
    } else {
      setError('الرقم السري غير صحيح!');
    }
  };

  return (
    <div className="max-w-md mx-auto mt-20 p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-slate-900 p-8 rounded-3xl shadow-2xl text-white"
      >
        <div className="flex justify-center mb-6">
          <div className="bg-slate-800 p-4 rounded-full">
            <ShieldCheck className="w-10 h-10 text-emerald-400" />
          </div>
        </div>
        <h2 className="text-2xl font-bold mb-6 text-center">دخول الإدارة</h2>
        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label className="block text-slate-400 text-sm mb-2">اسم المشرف</label>
            <input 
              required
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full p-4 bg-slate-800 border border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all text-white"
              placeholder="أدخل اسمك"
            />
          </div>
          <div>
            <label className="block text-slate-400 text-sm mb-2">كلمة المرور</label>
            <input 
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full p-4 bg-slate-800 border border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all text-white"
              placeholder="••••••••"
            />
          </div>
          {error && <p className="text-red-400 text-sm text-center">{error}</p>}
          <button 
            type="submit"
            className="w-full bg-emerald-600 hover:bg-emerald-500 py-4 rounded-xl font-bold transition-all shadow-lg shadow-emerald-900/20"
          >
            دخول
          </button>
        </form>
      </motion.div>
    </div>
  );
};

const AdminDashboard = ({ adminName }: { adminName: string }) => {
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [supervisors, setSupervisors] = useState<Supervisor[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'registrations' | 'supervisors'>('registrations');
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const qReg = query(collection(db, 'registrations'), orderBy('createdAt', 'desc'));
    const unsubscribeReg = onSnapshot(qReg, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Registration[];
      setRegistrations(data);
      setLoading(false);
    });

    const qSup = query(collection(db, 'supervisors'), orderBy('lastLogin', 'desc'));
    const unsubscribeSup = onSnapshot(qSup, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Supervisor[];
      setSupervisors(data);
    });

    return () => {
      unsubscribeReg();
      unsubscribeSup();
    };
  }, []);

  const updateStatus = async (id: string, status: 'approved' | 'rejected' | 'pending') => {
    try {
      await updateDoc(doc(db, 'registrations', id), { status });
    } catch (err) {
      console.error(err);
    }
  };

  const [deleteId, setDeleteId] = useState<string | null>(null);

  const deleteRegistration = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'registrations', id));
      setDeleteId(null);
    } catch (err) {
      console.error(err);
    }
  };

  const filteredData = registrations.filter(reg => {
    const matchesFilter = filter === 'all' || reg.status === filter;
    const matchesSearch = reg.fullName.includes(searchTerm) || reg.phoneNumber.includes(searchTerm) || reg.nationalId.includes(searchTerm) || reg.userEmail.includes(searchTerm);
    return matchesFilter && matchesSearch;
  });

  const stats = {
    total: registrations.length,
    pending: registrations.filter(r => r.status === 'pending').length,
    approved: registrations.filter(r => r.status === 'approved').length,
    rejected: registrations.filter(r => r.status === 'rejected').length,
  };

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-3">
            <LayoutDashboard className="text-emerald-600" />
            لوحة إدارة المعتكفين
          </h1>
          <p className="text-slate-500 mt-1">مرحباً بك يا {adminName} | إدارة طلبات التسجيل</p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => setTab('registrations')}
            className={cn(
              "px-6 py-3 rounded-xl font-bold transition-all flex items-center gap-2",
              tab === 'registrations' ? "bg-emerald-600 text-white shadow-lg" : "bg-white text-slate-600 border border-slate-200"
            )}
          >
            <UserPlus className="w-5 h-5" /> الطلبات
          </button>
          <button 
            onClick={() => setTab('supervisors')}
            className={cn(
              "px-6 py-3 rounded-xl font-bold transition-all flex items-center gap-2",
              tab === 'supervisors' ? "bg-slate-800 text-white shadow-lg" : "bg-white text-slate-600 border border-slate-200"
            )}
          >
            <Users className="w-5 h-5" /> المشرفين
          </button>
        </div>
      </div>

      {tab === 'registrations' ? (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
              <p className="text-xs text-slate-500 mb-1">إجمالي الطلبات</p>
              <p className="text-2xl font-bold text-slate-900">{stats.total}</p>
            </div>
            <div className="bg-emerald-50 p-6 rounded-2xl border border-emerald-100">
              <p className="text-xs text-emerald-600 mb-1">المقبولة</p>
              <p className="text-2xl font-bold text-emerald-700">{stats.approved}</p>
            </div>
            <div className="bg-amber-50 p-6 rounded-2xl border border-amber-100">
              <p className="text-xs text-amber-600 mb-1">قيد الانتظار</p>
              <p className="text-2xl font-bold text-amber-700">{stats.pending}</p>
            </div>
            <div className="bg-red-50 p-6 rounded-2xl border border-red-100">
              <p className="text-xs text-red-600 mb-1">المرفوضة</p>
              <p className="text-2xl font-bold text-red-700">{stats.rejected}</p>
            </div>
          </div>

          <div className="bg-white p-6 rounded-3xl shadow-xl border border-slate-100 mb-8">
            <div className="flex flex-col md:flex-row gap-4 mb-6">
              <div className="relative flex-1">
                <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                <input 
                  type="text"
                  placeholder="بحث بالاسم، الجوال، أو الهوية..."
                  className="w-full pr-12 pl-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <div className="flex gap-2 bg-slate-50 p-1 rounded-xl border border-slate-200 overflow-x-auto">
                {(['all', 'pending', 'approved', 'rejected'] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={cn(
                      "px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap",
                      filter === f ? "bg-white text-emerald-700 shadow-sm" : "text-slate-500 hover:text-slate-700"
                    )}
                  >
                    {f === 'all' ? 'الكل' : f === 'pending' ? 'قيد الانتظار' : f === 'approved' ? 'مقبول' : 'مرفوض'}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <div className="text-center py-20">
                <div className="animate-spin w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full mx-auto mb-4"></div>
                <p className="text-slate-500">جاري تحميل البيانات...</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-right">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-400 text-sm">
                      <th className="pb-4 font-medium">المعتكف</th>
                      <th className="pb-4 font-medium">بيانات التواصل</th>
                      <th className="pb-4 font-medium">رقم الهوية</th>
                      <th className="pb-4 font-medium">الحالة</th>
                      <th className="pb-4 font-medium">الإجراءات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    <AnimatePresence mode="popLayout">
                      {filteredData.map((reg) => (
                        <motion.tr 
                          layout
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          key={reg.id} 
                          className="group hover:bg-slate-50 transition-colors"
                        >
                          <td className="py-4">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-700 font-bold">
                                {reg.fullName[0]}
                              </div>
                              <div>
                                <p className="font-bold text-slate-900">{reg.fullName}</p>
                                <p className="text-xs text-slate-400">{reg.userEmail}</p>
                              </div>
                            </div>
                          </td>
                          <td className="py-4">
                            <div className="flex items-center gap-2 text-slate-600">
                              <Phone className="w-4 h-4 text-slate-400" />
                              {reg.phoneNumber}
                            </div>
                          </td>
                          <td className="py-4 text-slate-600 font-mono">{reg.nationalId}</td>
                          <td className="py-4">
                            <span className={cn(
                              "px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 w-fit",
                              reg.status === 'approved' ? "bg-emerald-100 text-emerald-700" :
                              reg.status === 'rejected' ? "bg-red-100 text-red-700" :
                              "bg-amber-100 text-amber-700"
                            )}>
                              {reg.status === 'approved' ? <CheckCircle2 className="w-3 h-3" /> :
                               reg.status === 'rejected' ? <XCircle className="w-3 h-3" /> :
                               <Clock className="w-3 h-3" />}
                              {reg.status === 'approved' ? 'مقبول' : reg.status === 'rejected' ? 'مرفوض' : 'قيد الانتظار'}
                            </span>
                          </td>
                          <td className="py-4">
                            <div className="flex gap-2">
                              <button 
                                onClick={() => updateStatus(reg.id, 'approved')}
                                className="p-2 bg-emerald-50 text-emerald-600 hover:bg-emerald-600 hover:text-white rounded-lg transition-all"
                                title="قبول"
                              >
                                <CheckCircle2 className="w-5 h-5" />
                              </button>
                              <button 
                                onClick={() => updateStatus(reg.id, 'rejected')}
                                className="p-2 bg-red-50 text-red-600 hover:bg-red-600 hover:text-white rounded-lg transition-all"
                                title="رفض"
                              >
                                <XCircle className="w-5 h-5" />
                              </button>
                              <div className="relative">
                                {deleteId === reg.id ? (
                                  <div className="flex items-center gap-1 bg-red-50 p-1 rounded-lg border border-red-200">
                                    <button 
                                      onClick={() => deleteRegistration(reg.id)}
                                      className="text-[10px] font-bold text-red-600 hover:underline"
                                    >
                                      تأكيد الحذف
                                    </button>
                                    <button 
                                      onClick={() => setDeleteId(null)}
                                      className="text-[10px] font-bold text-slate-500 hover:underline"
                                    >
                                      إلغاء
                                    </button>
                                  </div>
                                ) : (
                                  <button 
                                    onClick={() => setDeleteId(reg.id)}
                                    className="p-2 bg-slate-100 text-slate-400 hover:bg-red-600 hover:text-white rounded-lg transition-all"
                                    title="حذف"
                                  >
                                    <Trash2 className="w-5 h-5" />
                                  </button>
                                )}
                              </div>
                            </div>
                          </td>
                        </motion.tr>
                      ))}
                    </AnimatePresence>
                  </tbody>
                </table>
                {filteredData.length === 0 && (
                  <div className="text-center py-10 text-slate-400">
                    لا توجد طلبات مطابقة للبحث
                  </div>
                )}
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="bg-white p-8 rounded-3xl shadow-xl border border-slate-100">
          <h2 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
            <Users className="text-emerald-600" /> قائمة المشرفين الذين سجلوا دخولهم
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {supervisors.map((sup) => (
              <div key={sup.id} className="bg-slate-50 p-6 rounded-2xl border border-slate-100 flex items-center gap-4">
                <div className="w-12 h-12 bg-slate-800 text-white rounded-full flex items-center justify-center font-bold text-lg">
                  {sup.name[0]}
                </div>
                <div>
                  <p className="font-bold text-slate-900">{sup.name}</p>
                  <p className="text-xs text-slate-500">آخر دخول: {new Date(sup.lastLogin).toLocaleString('ar-SA')}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// --- Main App ---

export default function App() {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminName, setAdminName] = useState('');
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleLogout = async () => {
    await signOut(auth);
    setIsAdmin(false);
    setAdminName('');
  };

  // Test connection to Firestore
  useEffect(() => {
    const testConnection = async () => {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (error) {
        if (error instanceof Error && error.message.includes('the client is offline')) {
          console.error("Please check your Firebase configuration.");
        }
      }
    };
    testConnection();
  }, []);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-emerald-50/30">
        <div className="animate-spin w-12 h-12 border-4 border-emerald-600 border-t-transparent rounded-full"></div>
      </div>
    );
  }

  return (
    <Router>
      <div className="min-h-screen bg-emerald-50/30 font-sans" dir="rtl">
        <Header user={user} onLogout={handleLogout} />
        
        <main className="container mx-auto py-8">
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/register" element={<RegistrationForm user={user} />} />
            <Route path="/admin-login" element={<AdminLogin onLogin={(name) => {
              setIsAdmin(true);
              setAdminName(name);
            }} />} />
            <Route 
              path="/admin" 
              element={
                isAdmin ? (
                  <AdminDashboard adminName={adminName} />
                ) : (
                  <div className="text-center mt-20">
                    <h2 className="text-2xl font-bold text-red-600 mb-4">يجب تسجيل الدخول كمسؤول أولاً</h2>
                    <Link to="/admin-login" className="text-emerald-600 underline">الذهاب لصفحة دخول الإدارة</Link>
                  </div>
                )
              } 
            />
          </Routes>
        </main>

        <footer className="py-10 text-center text-emerald-800/50 text-sm">
          &copy; {new Date().getFullYear()} نظام إدارة المعتكفين - جميع الحقوق محفوظة
        </footer>
      </div>
    </Router>
  );
}
