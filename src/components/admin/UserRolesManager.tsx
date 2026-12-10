import React, { useEffect, useState } from 'react';
import { UserAccount, UserRole } from '../../types/news';
import { toBengaliNumber } from '../../utils/bengaliDate';
import { evaluatePasswordStrength } from '../../utils/security';
import {
  Users,
  Shield,
  CheckCircle,
  Edit2,
  Trash2,
  Lock,
  KeyRound,
  Copy,
  Check,
  HelpCircle,
  AlertTriangle,
  Eye,
  EyeOff,
  UserPlus,
  ShieldCheck,
  Globe,
  MailCheck,
  UserX,
} from 'lucide-react';

interface UserRolesManagerProps {
  users: UserAccount[];
  currentUser: UserAccount;
  onSaveUser: (user: UserAccount) => void;
  onDeleteUser: (id: string) => void;
}

export const UserRolesManager: React.FC<UserRolesManagerProps> = ({
  users,
  currentUser,
  onSaveUser,
  onDeleteUser,
}) => {
  const [editingUser, setEditingUser] = useState<UserAccount | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('reporter');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState<'active' | 'suspended'>('active');
  const [twoFactorEnabled, setTwoFactorEnabled] = useState<boolean>(false);
  const [copiedUserId, setCopiedUserId] = useState<string | null>(null);
  const [inviteModalUser, setInviteModalUser] = useState<UserAccount | null>(null);
  const [tempInvitePassword, setTempInvitePassword] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [securityStatus, setSecurityStatus] = useState<{
    emailConfigured: boolean;
    appSecretConfigured: boolean;
    productionMode: boolean;
    sandboxPreviewActive: boolean;
  } | null>(null);
  const [demoSuspendNotice, setDemoSuspendNotice] = useState<string | null>(null);

  const isSuperAdmin = currentUser.role === 'super_admin' || currentUser.email.toLowerCase() === 'monir.lakshmipur34@gmail.com';
  const passwordStrength = password.trim() ? evaluatePasswordStrength(password) : null;

  useEffect(() => {
    if (!isSuperAdmin) return;
    let cancelled = false;
    fetch('/api/auth/security-status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data) {
          setSecurityStatus(data);
        }
      })
      .catch(() => {
        // Ignore network status check failures in static preview
      });
    return () => {
      cancelled = true;
    };
  }, [isSuperAdmin]);

  const activeLegacyDemoUsers = users.filter(
    (u) =>
      u.email.toLowerCase() !== 'monir.lakshmipur34@gmail.com' &&
      u.email.toLowerCase().endsWith('@unmochon24.com') &&
      u.status === 'active'
  );

  const handleSuspendAllLegacyDemoUsers = () => {
    if (activeLegacyDemoUsers.length === 0) return;
    activeLegacyDemoUsers.forEach((demoUser) => {
      onSaveUser({ ...demoUser, status: 'suspended' });
    });
    setDemoSuspendNotice(
      `${toBengaliNumber(activeLegacyDemoUsers.length)}টি পুরোনো ডেমো স্টাফ অ্যাকাউন্ট নিরাপদে স্থগিত করা হয়েছে।`
    );
    setTimeout(() => setDemoSuspendNotice(null), 5000);
  };

  if (!isSuperAdmin) {
    return (
      <div className="bg-white p-8 rounded-xl border border-red-200 text-center max-w-lg mx-auto my-12 space-y-4 shadow-sm">
        <div className="w-14 h-14 bg-red-100 text-[#E31E24] rounded-full flex items-center justify-center mx-auto">
          <Shield className="w-8 h-8" />
        </div>
        <h3 className="font-serif-bn font-bold text-xl text-neutral-900">
          সংরক্ষিত এলাকা (অননুমোদিত এক্সেস)
        </h3>
        <p className="text-xs text-neutral-600 leading-relaxed">
          ব্যবহারকারী ব্যবস্থাপনা, পাসওয়ার্ড ও রোল নির্ধারণ শুধুমাত্র প্রধান সুপার অ্যাডমিন (মনির হোসেন)-এর জন্য সংরক্ষিত। একজন {currentUser.role === 'reporter' ? 'প্রতিবেদক' : currentUser.role === 'editor' ? 'সম্পাদক' : 'স্টাফ'} হিসেবে আপনার এই পেজে প্রবেশের অনুমতি নেই।
        </p>
      </div>
    );
  }

  const startEdit = (user: UserAccount) => {
    setEditingUser(user);
    setName(user.name);
    setEmail(user.email);
    setRole(user.role);
    setPhone(user.phone || '');
    setPassword('');
    setFormError(null);
    setStatus(user.status);
    setTwoFactorEnabled(
      user.role === 'super_admin' || user.role === 'admin' ? true : Boolean(user.twoFactorEnabled)
    );
    window.scrollTo({ top: 300, behavior: 'smooth' });
  };

  const cancelEdit = () => {
    setEditingUser(null);
    setName('');
    setEmail('');
    setRole('reporter');
    setPhone('');
    setPassword('');
    setFormError(null);
    setStatus('active');
    setTwoFactorEnabled(false);
  };

  const handleGeneratePassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%&*';
    const randomValues = new Uint32Array(12);
    window.crypto.getRandomValues(randomValues);
    let res = '';
    for (let i = 0; i < 12; i++) {
      res += chars.charAt(randomValues[i] % chars.length);
    }
    setPassword(res);
    setShowPassword(true);
    setFormError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!name.trim() || !email.trim()) {
      setFormError('নাম এবং ইমেইল প্রদান করুন।');
      return;
    }

    const assignedPass = password.trim();
    if (!editingUser && !assignedPass) {
      setFormError('নতুন ইউজার তৈরি করতে কমপক্ষে ৮ অক্ষরের পাসওয়ার্ড দিন।');
      return;
    }

    if (assignedPass) {
      const strength = evaluatePasswordStrength(assignedPass);
      if (!strength.valid) {
        setFormError(strength.error || 'পাসওয়ার্ডটি কমপক্ষে ৮ অক্ষরের হতে হবে।');
        return;
      }
    }

    const newUser: UserAccount = {
      id: editingUser ? editingUser.id : `usr-${Date.now()}`,
      name: name.trim(),
      email: email.trim(),
      role,
      avatar:
        editingUser?.avatar ||
        'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&h=200&fit=crop',
      phone: phone.trim(),
      ...(assignedPass ? { password: assignedPass } : { passwordHash: editingUser?.passwordHash }),
      twoFactorEnabled: role === 'super_admin' || role === 'admin' ? true : twoFactorEnabled,
      status,
      createdAt: editingUser ? editingUser.createdAt : new Date().toISOString(),
      lastLogin: editingUser ? editingUser.lastLogin : new Date().toISOString(),
    };

    onSaveUser(newUser);
    setTempInvitePassword(assignedPass || null);
    setInviteModalUser(newUser);
    cancelEdit();
  };

  const toggleUserStatus = (user: UserAccount) => {
    if (user.email.toLowerCase() === 'monir.lakshmipur34@gmail.com') {
      alert('প্রধান অ্যাডমিনের অ্যাকাউন্ট স্থগিত করা যাবে না।');
      return;
    }
    const newStatus = user.status === 'active' ? 'suspended' : 'active';
    onSaveUser({ ...user, status: newStatus });
  };

  const getInvitationText = (user: UserAccount, plainPass?: string | null) => {
    const roleLabelBengali = {
      super_admin: 'সুপার অ্যাডমিন (Super Admin)',
      admin: 'অ্যাডমিন (Admin)',
      editor: 'সম্পাদক (Editor)',
      reporter: 'প্রতিবেদক (Reporter)',
      author: 'কলামিস্ট (Author)',
    }[user.role];

    const passwordLine = plainPass
      ? plainPass
      : '(নিরাপত্তার স্বার্থে পাসওয়ার্ড এনক্রিপ্টেড — নতুন পাসওয়ার্ড দিতে এডিট করুন)';

    const siteOrigin = typeof window !== 'undefined' ? window.location.origin : '';

    return `*সত্যবার্তা২৪ (SHOTTOBARTA24) — স্টাফ লগইন এক্সেস*
সত্যের পথে, মানুষের সাথে

প্রিয় ${user.name},
আপনাকে সত্যবার্তা২৪ নিউজ পোর্টালে *${roleLabelBengali}* হিসেবে এক্সেস প্রদান করা হয়েছে।

ওয়েবসাইট লিংক: ${siteOrigin || 'পোর্টালের ওয়েবসাইট লিংক'}
লগইন লিংক: ${siteOrigin ? `${siteOrigin}/#/admin` : '/#/admin'}
আপনার ইমেইল: ${user.email}
আপনার পাসওয়ার্ড: ${passwordLine}

(লগইন করার পর আপনার ড্যাশবোর্ড থেকে সংবাদ তৈরি ও পরিচালনা করতে পারবেন)`;
  };

  const handleCopyInvite = (user: UserAccount, plainPass?: string | null) => {
    navigator.clipboard.writeText(getInvitationText(user, plainPass));
    setCopiedUserId(user.id);
    setTimeout(() => setCopiedUserId(null), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white p-5 rounded-lg border border-neutral-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[#E31E24]">
            <Users className="w-5 h-5" />
            <h2 className="font-serif-bn text-xl md:text-2xl font-bold text-neutral-900">
              ইউজার, অ্যাডমিন এক্সেস ও ভূমিকা নিয়ন্ত্রণ (RBAC Security)
            </h2>
          </div>
          <p className="text-xs text-neutral-500 mt-1">
            শুধুমাত্র প্রধান অ্যাডমিন হিসেবে আপনার জন্য সর্বোচ্চ প্রশাসনিক এক্সেস সংরক্ষিত এবং অন্যদের ভূমিকা অনুযায়ী সীমিত অধিকার।
          </p>
        </div>

        {/* Master Admin Indicator */}
        <div className="bg-red-50 border border-red-200 p-2.5 rounded-lg flex items-center gap-2.5 text-xs">
          <Shield className="w-4 h-4 text-[#E31E24] shrink-0" />
          <div>
            <span className="font-bold text-[#E31E24] block">একমাত্র প্রধান অ্যাডমিন:</span>
            <span className="font-mono text-neutral-700 font-semibold text-[11px]">
              monir.lakshmipur34@gmail.com
            </span>
          </div>
        </div>
      </div>

      {/* PRE-DOMAIN SECURITY READINESS CHECKLIST */}
      <div className="bg-white rounded-xl border border-neutral-200 p-5 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-100 pb-3">
          <div className="flex items-center gap-2">
            <Globe className="w-5 h-5 text-[#0B2C6B]" />
            <div>
              <h3 className="font-serif-bn font-bold text-base text-neutral-900">
                ডোমেইন সংযোগের পূর্ব-নিরাপত্তা যাচাই (Pre-Domain Security Checklist)
              </h3>
              <p className="text-[11px] text-neutral-500">
                কাস্টম ডোমেইনে লাইভ করার আগে ২FA ইমেইল, সার্ভার সাইন-ইন সিক্রেট ও ডেমো অ্যাকাউন্টের অবস্থা যাচাই করুন।
              </p>
            </div>
          </div>

          {activeLegacyDemoUsers.length > 0 && (
            <button
              type="button"
              onClick={handleSuspendAllLegacyDemoUsers}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition-colors cursor-pointer shrink-0 shadow-2xs"
            >
              <UserX className="w-4 h-4" />
              <span>পুরোনো ডেমো স্টাফ নিষ্ক্রিয় করুন ({toBengaliNumber(activeLegacyDemoUsers.length)})</span>
            </button>
          )}
        </div>

        {demoSuspendNotice && (
          <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{demoSuspendNotice}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div
            className={`p-3 rounded-lg border ${
              securityStatus?.emailConfigured
                ? 'bg-emerald-50 border-emerald-200'
                : 'bg-amber-50 border-amber-200'
            }`}
          >
            <div className="flex items-center gap-1.5 font-bold mb-1">
              <MailCheck
                className={`w-4 h-4 ${
                  securityStatus?.emailConfigured ? 'text-emerald-600' : 'text-amber-600'
                }`}
              />
              <span className="text-neutral-900">লাইভ ২FA ইমেইল</span>
            </div>
            <p className="text-[11px] text-neutral-700 leading-relaxed">
              {securityStatus?.emailConfigured
                ? 'সক্রিয়: আসল ইনবক্সে ওটিপি যাচ্ছে।'
                : 'সেট করা নেই: প্রিভিউ মোড কেবল ডেভেলপমেন্টে কাজ করবে; ডোমেইনের আগে GMAIL_USER / APP_PASSWORD বা RESEND_API_KEY দিন।'}
            </p>
          </div>

          <div
            className={`p-3 rounded-lg border ${
              securityStatus?.appSecretConfigured
                ? 'bg-emerald-50 border-emerald-200'
                : 'bg-amber-50 border-amber-200'
            }`}
          >
            <div className="flex items-center gap-1.5 font-bold mb-1">
              <KeyRound
                className={`w-4 h-4 ${
                  securityStatus?.appSecretConfigured ? 'text-emerald-600' : 'text-amber-600'
                }`}
              />
              <span className="text-neutral-900">সার্ভার সিক্রেট (APP_SECRET)</span>
            </div>
            <p className="text-[11px] text-neutral-700 leading-relaxed">
              {securityStatus?.appSecretConfigured
                ? 'সক্রিয়: স্থায়ী এনভায়রনমেন্ট কী যুক্ত রয়েছে।'
                : 'সাময়িক র‍্যান্ডম কী চলছে: ডোমেইন লাইভের সময় হোস্টিং Secrets-এ শক্তিশালী APP_SECRET যোগ করুন।'}
            </p>
          </div>

          <div
            className={`p-3 rounded-lg border ${
              securityStatus && !securityStatus.sandboxPreviewActive
                ? 'bg-emerald-50 border-emerald-200'
                : 'bg-blue-50 border-blue-200'
            }`}
          >
            <div className="flex items-center gap-1.5 font-bold mb-1">
              <ShieldCheck
                className={`w-4 h-4 ${
                  securityStatus && !securityStatus.sandboxPreviewActive
                    ? 'text-emerald-600'
                    : 'text-[#0B2C6B]'
                }`}
              />
              <span className="text-neutral-900">প্রোডাকশন কোড গেট</span>
            </div>
            <p className="text-[11px] text-neutral-700 leading-relaxed">
              {securityStatus?.productionMode
                ? 'প্রোডাকশন মোড সক্রিয়: স্ক্রিনে কোনো OTP/রিসেট কোড প্রদর্শিত হয় না।'
                : 'সুরক্ষিত গেট যুক্ত আছে: NODE_ENV=production হলে স্ক্রিন প্রিভিউ স্বয়ংক্রিয়ভাবে বন্ধ হবে।'}
            </p>
          </div>

          <div
            className={`p-3 rounded-lg border ${
              activeLegacyDemoUsers.length === 0
                ? 'bg-emerald-50 border-emerald-200'
                : 'bg-red-50 border-red-200'
            }`}
          >
            <div className="flex items-center gap-1.5 font-bold mb-1">
              <Users
                className={`w-4 h-4 ${
                  activeLegacyDemoUsers.length === 0 ? 'text-emerald-600' : 'text-[#E31E24]'
                }`}
              />
              <span className="text-neutral-900">ডেমো স্টাফ অ্যাকাউন্ট</span>
            </div>
            <p className="text-[11px] text-neutral-700 leading-relaxed">
              {activeLegacyDemoUsers.length === 0
                ? 'নিরাপদ: কোনো পুরোনো @unmochon24.com ডেমো স্টাফ সক্রিয় নেই।'
                : `${toBengaliNumber(activeLegacyDemoUsers.length)}টি পুরোনো ডেমো অ্যাকাউন্ট এখনো সক্রিয়। ডোমেইন লাইভের আগে নিষ্ক্রিয় করুন।`}
            </p>
          </div>
        </div>
      </div>

      {/* HOW TO ADD & LOGIN - DETAILED INSTRUCTION CARD */}
      <div className="bg-gradient-to-r from-neutral-900 to-neutral-800 text-white rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex items-center gap-2 border-b border-neutral-700 pb-2.5">
          <HelpCircle className="w-4 h-4 text-amber-400" />
          <h3 className="font-bold text-sm text-neutral-100">
            কাউকে কীভাবে অ্যাড করবেন ও কীভাবে তারা লগইন করবেন? (বিস্তারিত নির্দেশিকা)
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="bg-neutral-800/80 p-3.5 rounded-lg border border-neutral-700 space-y-1.5">
            <div className="flex items-center gap-2 text-amber-400 font-bold">
              <span className="w-5 h-5 rounded-full bg-amber-400 text-neutral-900 flex items-center justify-center font-bold text-[10px]">
                ১
              </span>
              <span>নতুন ইউজার তৈরি করুন</span>
            </div>
            <p className="text-neutral-300 text-[11px] leading-relaxed">
              নিচের ফর্মটিতে ইউজারের পুরো নাম, ইমেইল, মোবাইল ও ভূমিকা (Editor, Reporter বা Author) দিন। একটি সহজ পাসওয়ার্ড সেট করুন বা "পাসওয়ার্ড তৈরি" চাপুন।
            </p>
          </div>

          <div className="bg-neutral-800/80 p-3.5 rounded-lg border border-neutral-700 space-y-1.5">
            <div className="flex items-center gap-2 text-emerald-400 font-bold">
              <span className="w-5 h-5 rounded-full bg-emerald-400 text-neutral-900 flex items-center justify-center font-bold text-[10px]">
                ২
              </span>
              <span>ক্রেডেনশিয়াল কপি করে পাঠান</span>
            </div>
            <p className="text-neutral-300 text-[11px] leading-relaxed">
              ইউজার তালিকার পাশে থাকা <strong>"ইনভাইটেশন কপি"</strong> বোতামে চাপুন। মেসেজটি সরাসরি WhatsApp বা ইমেইলে পাঠিয়ে দিন।
            </p>
          </div>

          <div className="bg-neutral-800/80 p-3.5 rounded-lg border border-neutral-700 space-y-1.5">
            <div className="flex items-center gap-2 text-sky-400 font-bold">
              <span className="w-5 h-5 rounded-full bg-sky-400 text-neutral-900 flex items-center justify-center font-bold text-[10px]">
                ৩
              </span>
              <span>তারা যেভাবে লগইন করবেন</span>
            </div>
            <p className="text-neutral-300 text-[11px] leading-relaxed">
              তারা ওয়েবসাইটে ঢুকে উপরে <strong>"অ্যাডমিন"</strong> বা <strong>"লগইন"</strong>-এ ক্লিক করে তাদের ইমেইল ও পাসওয়ার্ড দেবে। সঙ্গে সঙ্গে তাদের ড্যাশবোর্ড খুলে যাবে।
            </p>
          </div>
        </div>
      </div>

      {/* Role Definitions Matrix */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
        <div className="p-3 bg-red-50 border-2 border-red-300 rounded-lg text-xs shadow-2xs">
          <span className="font-bold text-[#E31E24] flex items-center gap-1 mb-1">
            <Shield className="w-3.5 h-3.5" />
            <span>Super Admin (মনির হোসেন)</span>
          </span>
          <p className="text-neutral-600 text-[11px] leading-relaxed">
            পূর্ণাঙ্গ অধিকার: Adsterra বিজ্ঞাপন, সাইট সেটিংস, ব্যাকআপ, ডিলিট ও সকল ইউজার কন্ট্রোল।
          </p>
        </div>

        <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-xs">
          <span className="font-bold text-blue-800 block mb-1">Admin</span>
          <p className="text-neutral-600 text-[11px] leading-relaxed">
            নিউজ, ক্যাটাগরি, ব্রেকিং নিউজ ও রিপোর্টার প্রোফাইল নিয়ন্ত্রণ (বিজ্ঞাপন ও সিস্টেম সেটিংস ছাড়া)।
          </p>
        </div>

        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs">
          <span className="font-bold text-emerald-800 block mb-1">Editor (সম্পাদক)</span>
          <p className="text-neutral-600 text-[11px] leading-relaxed">
            সকল সংবাদ সম্পাদনা, সরাসরি প্রকাশ ও ড্রাফট অনুমোদন। বিজ্ঞাপন বা সেটিংসে হাত দিতে পারবে না।
          </p>
        </div>

        <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs">
          <span className="font-bold text-amber-800 block mb-1">Reporter (প্রতিবেদক)</span>
          <p className="text-neutral-600 text-[11px] leading-relaxed">
            শুধু নিজের সংবাদ তৈরি ও ড্রাফট হিসেবে জমা দিতে পারবে। অনুমোদনের পর তা সাইটে আসবে।
          </p>
        </div>

        <div className="p-3 bg-purple-50 border border-purple-200 rounded-lg text-xs">
          <span className="font-bold text-purple-800 block mb-1">Author (কলামিস্ট)</span>
          <p className="text-neutral-600 text-[11px] leading-relaxed">
            মতামত ও কলাম বিভাগে নিজস্ব লেখা জমা দেওয়ার এক্সেস।
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* User Form */}
        <div className="lg:col-span-4 bg-white p-5 rounded-lg border border-neutral-200 shadow-2xs">
          <div className="flex items-center gap-2 mb-3 border-b border-neutral-100 pb-2">
            <UserPlus className="w-4 h-4 text-[#E31E24]" />
            <h3 className="font-bold text-sm text-neutral-900">
              {editingUser ? 'ব্যবহারকারী সম্পাদনা' : 'নতুন স্টাফ / রিপোর্টার যোগ করুন'}
            </h3>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {formError && (
              <div className="p-2.5 bg-red-50 border border-red-200 text-red-700 rounded text-[11px] font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[#E31E24] shrink-0" />
                <span>{formError}</span>
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                পুরো নাম *
              </label>
              <input
                type="text"
                placeholder="e.g. তানভীর আহমেদ"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full p-2.5 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                লগইন ইমেইল ঠিকানা *
              </label>
              <input
                type="email"
                placeholder="staff.reporter@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={editingUser?.email.toLowerCase() === 'monir.lakshmipur34@gmail.com'}
                className="w-full p-2.5 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden font-mono disabled:bg-neutral-100"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-neutral-700 flex items-center gap-1">
                  <Lock className="w-3 h-3 text-[#E31E24]" />
                  <span>{editingUser ? 'নতুন পাসওয়ার্ড (ঐচ্ছিক)' : 'লগইন পাসওয়ার্ড *'}</span>
                </label>
                <button
                  type="button"
                  onClick={handleGeneratePassword}
                  className="text-[10px] text-[#E31E24] hover:underline flex items-center gap-0.5 cursor-pointer font-bold"
                >
                  <KeyRound className="w-3 h-3" />
                  <span>পাসওয়ার্ড তৈরি করুন</span>
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder={
                    editingUser
                      ? 'নতুন পাসওয়ার্ড দিন (কমপক্ষে ৮ অক্ষর; অপরিবর্তিত রাখতে খালি রাখুন)'
                      : 'কমপক্ষে ৮ অক্ষরের পাসওয়ার্ড দিন *'
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required={!editingUser}
                  className="w-full p-2.5 pr-8 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-3 text-neutral-400 hover:text-neutral-700 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
              {passwordStrength && (
                <div className="mt-1 flex items-center gap-1.5">
                  <span
                    className={`inline-block w-2 h-2 rounded-full ${
                      passwordStrength.level === 'strong'
                        ? 'bg-emerald-500'
                        : passwordStrength.level === 'medium'
                        ? 'bg-amber-500'
                        : 'bg-red-500'
                    }`}
                  />
                  <span
                    className={`text-[10px] font-semibold ${
                      passwordStrength.level === 'strong'
                        ? 'text-emerald-700'
                        : passwordStrength.level === 'medium'
                        ? 'text-amber-700'
                        : 'text-red-600'
                    }`}
                  >
                    {passwordStrength.label}
                  </span>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                মোবাইল নম্বর
              </label>
              <input
                type="text"
                placeholder="+880 1..."
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full p-2.5 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  ভূমিকা / Role *
                </label>
                <select
                  value={role}
                  onChange={(e) => {
                    const nextRole = e.target.value as UserRole;
                    setRole(nextRole);
                    if (nextRole === 'super_admin' || nextRole === 'admin') {
                      setTwoFactorEnabled(true);
                    }
                  }}
                  disabled={editingUser?.email.toLowerCase() === 'monir.lakshmipur34@gmail.com'}
                  className="w-full p-2.5 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden bg-white"
                >
                  {isSuperAdmin && (
                    <>
                      <option value="super_admin">Super Admin (সর্বোচ্চ)</option>
                      <option value="admin">Admin (প্রশাসক)</option>
                    </>
                  )}
                  <option value="editor">Editor (সম্পাদক)</option>
                  <option value="reporter">Reporter (প্রতিবেদক)</option>
                  <option value="author">Author (কলামিস্ট)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  অবস্থা / Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as any)}
                  disabled={editingUser?.email.toLowerCase() === 'monir.lakshmipur34@gmail.com'}
                  className="w-full p-2.5 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden bg-white"
                >
                  <option value="active">সক্রিয় (Active)</option>
                  <option value="suspended">স্থগিত (Suspended)</option>
                </select>
              </div>
            </div>

            {/* Email 2FA Enforcement Toggle */}
            <label className="flex items-start gap-2.5 p-2.5 rounded-lg bg-emerald-50/70 border border-emerald-200 cursor-pointer">
              <input
                type="checkbox"
                checked={role === 'super_admin' || role === 'admin' ? true : twoFactorEnabled}
                disabled={role === 'super_admin' || role === 'admin'}
                onChange={(e) => setTwoFactorEnabled(e.target.checked)}
                className="mt-0.5 accent-[#E31E24] rounded cursor-pointer"
              />
              <div className="text-[11px] leading-snug">
                <span className="font-bold text-neutral-900 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>ইমেইল ২FA নিরাপত্তা (2-Factor Auth)</span>
                </span>
                <span className="text-neutral-600 block mt-0.5">
                  {role === 'super_admin' || role === 'admin'
                    ? 'Super Admin এবং Admin অ্যাকাউন্টের জন্য ইমেইল ২FA বাধ্যতামূলকভাবে সক্রিয়।'
                    : 'সক্রিয় করলে এই স্টাফ লগইন করার সময় নিবন্ধিত ইমেইলে ৬ ডিজিটের ওটিপি কোড লাগবে।'}
                </span>
              </div>
            </label>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="submit"
                className="flex-1 bg-[#E31E24] hover:bg-[#c9171c] text-white text-xs font-bold py-2.5 rounded transition-colors cursor-pointer shadow-xs"
              >
                {editingUser ? 'হালনাগাদ সংরক্ষণ করুন' : 'ইউজার তৈরি ও ক্রেডেনশিয়াল জেনারেট'}
              </button>
              {editingUser && (
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="px-3 py-2 bg-neutral-200 text-neutral-700 text-xs font-semibold rounded hover:bg-neutral-300 cursor-pointer"
                >
                  বাতিল
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Users Table */}
        <div className="lg:col-span-8 bg-white p-5 rounded-lg border border-neutral-200 shadow-2xs space-y-3">
          <div className="flex items-center justify-between border-b border-neutral-100 pb-2">
            <div>
              <h3 className="font-bold text-sm text-neutral-900">
                নিবন্ধিত ব্যবহারকারী তালিকা ({toBengaliNumber(users.length)} জন)
              </h3>
              <p className="text-[11px] text-neutral-500">
                যেকোনো ইউজারের ইনভাইটেশন কার্ড কপি করে সরাসরি পাঠিয়ে দিতে পারেন।
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-neutral-600">
              <thead className="bg-neutral-50 text-[11px] font-bold uppercase text-neutral-700 border-b border-neutral-200">
                <tr>
                  <th className="py-2.5 px-3">নাম ও ইউজার</th>
                  <th className="py-2.5 px-3">ইমেইল ও পাসওয়ার্ড</th>
                  <th className="py-2.5 px-3">ভূমিকা (Role)</th>
                  <th className="py-2.5 px-3">স্ট্যাটাস</th>
                  <th className="py-2.5 px-3 text-right">লগইন কার্ড ও অ্যাকশন</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 font-medium">
                {users.map((user) => {
                  const isOwner = user.email.toLowerCase() === 'monir.lakshmipur34@gmail.com';
                  return (
                    <tr
                      key={user.id}
                      className={`hover:bg-neutral-50 ${isOwner ? 'bg-red-50/40 font-semibold' : ''}`}
                    >
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={user.avatar}
                            alt=""
                            className="w-7 h-7 rounded-full object-cover border border-neutral-300"
                          />
                          <div>
                            <span className="font-bold text-neutral-900 block">{user.name}</span>
                            {isOwner && (
                              <span className="text-[10px] text-[#E31E24] font-bold">
                                ★ প্রধান মালিক ও সুপার অ্যাডমিন
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="py-2.5 px-3">
                        <span className="font-mono text-[11px] text-neutral-700 block">
                          {user.email}
                        </span>
                        <div className="flex items-center gap-1 mt-0.5 text-emerald-700">
                          <ShieldCheck className="w-3 h-3 shrink-0" />
                          <span className="text-[10px] font-mono">
                            •••••••• (SHA-256 এনক্রিপ্টেড)
                          </span>
                        </div>
                      </td>

                      <td className="py-2.5 px-3 space-y-1">
                        <span
                          className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                            user.role === 'super_admin'
                              ? 'bg-red-100 text-[#E31E24] border border-red-300 font-black'
                              : user.role === 'admin'
                              ? 'bg-blue-100 text-blue-800'
                              : user.role === 'editor'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-neutral-100 text-neutral-700'
                          }`}
                        >
                          {user.role.replace('_', ' ')}
                        </span>
                        {(user.role === 'super_admin' || user.role === 'admin' || user.twoFactorEnabled) && (
                          <span className="flex items-center gap-1 text-[10px] text-emerald-700 font-semibold">
                            <ShieldCheck className="w-3 h-3 shrink-0" />
                            <span>
                              {user.role === 'super_admin' || user.role === 'admin'
                                ? 'ইমেইল ২FA বাধ্যতামূলক'
                                : 'ইমেইল ২FA সক্রিয়'}
                            </span>
                          </span>
                        )}
                      </td>

                      <td className="py-2.5 px-3">
                        <button
                          onClick={() => toggleUserStatus(user)}
                          disabled={isOwner}
                          className={`text-[10px] font-bold px-2 py-0.5 rounded cursor-pointer disabled:opacity-50 ${
                            user.status === 'active'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {user.status === 'active' ? 'সক্রিয়' : 'স্থগিত'}
                        </button>
                      </td>

                      <td className="py-2.5 px-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {/* 1-Click Copy Invite Button */}
                          <button
                            onClick={() => handleCopyInvite(user)}
                            className="flex items-center gap-1 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 px-2 py-1 rounded text-[11px] font-semibold cursor-pointer border border-neutral-300 transition-colors"
                            title="লগইন তথ্য ও ইনভাইটেশন কপি করুন"
                          >
                            {copiedUserId === user.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5 text-neutral-500" />
                            )}
                            <span className="hidden sm:inline">
                              {copiedUserId === user.id ? 'কপি হয়েছে' : 'ইনভাইট কপি'}
                            </span>
                          </button>

                          <button
                            onClick={() => startEdit(user)}
                            className="p-1 text-blue-600 hover:bg-blue-50 rounded cursor-pointer"
                            title="সম্পাদনা"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          {!isOwner && (
                            <button
                              onClick={() => {
                                if (confirm(`আপনি কি "${user.name}" ব্যবহারকারীকে মুছে ফেলতে চান?`)) {
                                  onDeleteUser(user.id);
                                }
                              }}
                              className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                              title="মুছে ফেলুন"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Invitation Pop-up Modal when user is created */}
      {inviteModalUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-2xl border border-neutral-200 space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
              <div className="flex items-center gap-2 text-emerald-600">
                <CheckCircle className="w-5 h-5" />
                <h3 className="font-bold text-base text-neutral-900">
                  ব্যবহারকারী সফলভাবে তৈরি হয়েছে!
                </h3>
              </div>
              <button
                onClick={() => {
                  setInviteModalUser(null);
                  setTempInvitePassword(null);
                }}
                className="text-neutral-400 hover:text-neutral-700 text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-neutral-600">
              নিচের লগইন মেসেজটি কপি করে নতুন যুক্ত হওয়া সদস্যকে WhatsApp, মেসেঞ্জার বা ইমেইলে পাঠিয়ে দিন (পাসওয়ার্ডটি নিরাপত্তার কারণে কেবল এই মুহূর্তেই দেখা যাবে):
            </p>

            <pre className="p-4 bg-neutral-900 text-neutral-200 font-mono text-xs rounded-lg whitespace-pre-wrap leading-relaxed border border-neutral-800 select-all">
              {getInvitationText(inviteModalUser, tempInvitePassword)}
            </pre>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => {
                  setInviteModalUser(null);
                  setTempInvitePassword(null);
                }}
                className="px-4 py-2 bg-neutral-100 text-neutral-700 rounded text-xs font-semibold hover:bg-neutral-200 cursor-pointer"
              >
                সম্পন্ন
              </button>
              <button
                onClick={() => handleCopyInvite(inviteModalUser, tempInvitePassword)}
                className="flex items-center gap-1.5 px-4 py-2 bg-[#E31E24] text-white rounded text-xs font-bold hover:bg-[#c9171c] cursor-pointer shadow-xs"
              >
                {copiedUserId === inviteModalUser.id ? (
                  <Check className="w-4 h-4" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
                <span>
                  {copiedUserId === inviteModalUser.id ? 'কপি সম্পন্ন হয়েছে!' : 'মেসেজটি কপি করুন'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
