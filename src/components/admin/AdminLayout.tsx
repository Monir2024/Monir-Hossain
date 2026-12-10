import React, { useState } from 'react';
import { UserAccount, UserRole } from '../../types/news';
import { StorageService } from '../../services/storage';
import { evaluatePasswordStrength } from '../../utils/security';
import { Logo } from '../brand/Logo';
import {
  LayoutDashboard,
  FileText,
  PlusCircle,
  Zap,
  Star,
  FolderTree,
  UserCheck,
  Users,
  Megaphone,
  Image as ImageIcon,
  MessageSquare,
  BarChart3,
  Settings,
  Search,
  DownloadCloud,
  ShieldAlert,
  LogOut,
  ExternalLink,
  ChevronDown,
  Menu,
  X,
  Shield,
  Sparkles,
  Video,
  Lock,
  Eye,
  EyeOff,
  CheckCircle,
  AlertTriangle,
  ShieldCheck,
} from 'lucide-react';

export type AdminSection =
  | 'dashboard'
  | 'all_news'
  | 'add_news'
  | 'ai_newsroom'
  | 'photocard_studio'
  | 'video_news_studio'
  | 'breaking_news'
  | 'featured_news'
  | 'categories'
  | 'reporters'
  | 'users_roles'
  | 'advertisement'
  | 'media_library'
  | 'comments'
  | 'analytics'
  | 'website_settings'
  | 'seo_settings'
  | 'backup_deployment'
  | 'audit_logs';

interface AdminLayoutProps {
  currentSection: AdminSection;
  onSelectSection: (section: AdminSection) => void;
  currentUser: UserAccount;
  allUsers: UserAccount[];
  onSwitchUser: (user: UserAccount) => void;
  onExitAdmin: () => void;
  onLogout: () => void;
  children: React.ReactNode;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  currentSection,
  onSelectSection,
  currentUser,
  allUsers,
  onSwitchUser,
  onExitAdmin,
  onLogout,
  children,
}) => {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [myPhone, setMyPhone] = useState(currentUser.phone || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [profileErrorMsg, setProfileErrorMsg] = useState<string | null>(null);
  const [profileSuccessMsg, setProfileSuccessMsg] = useState<string | null>(null);

  const isSuperAdmin = currentUser.role === 'super_admin' || currentUser.email.toLowerCase() === 'monir.lakshmipur34@gmail.com';
  const passwordStrength = newPassword.trim() ? evaluatePasswordStrength(newPassword) : null;

  const handleUpdateProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setProfileErrorMsg(null);

    if (!currentPassword.trim()) {
      setProfileErrorMsg('পরিচয় নিশ্চিত করতে আপনার বর্তমান পাসওয়ার্ড দিন।');
      return;
    }

    if (newPassword.trim()) {
      const strength = evaluatePasswordStrength(newPassword);
      if (!strength.valid) {
        setProfileErrorMsg(strength.error || 'নতুন পাসওয়ার্ডটি কমপক্ষে ৬ অক্ষরের হতে হবে।');
        return;
      }
    }

    const res = StorageService.updateOwnProfile(
      currentUser.id,
      currentPassword,
      myPhone,
      newPassword.trim() || undefined
    );

    if (!res.success || !res.user) {
      setProfileErrorMsg(res.error || 'প্রোফাইল আপডেট করতে সমস্যা হয়েছে।');
      return;
    }

    onSwitchUser(res.user);
    setCurrentPassword('');
    setNewPassword('');
    setProfileSuccessMsg('আপনার প্রোফাইল ও পাসওয়ার্ড নিরাপদ এনক্রিপশনসহ সংরক্ষিত হয়েছে!');
    setTimeout(() => {
      setProfileSuccessMsg(null);
      setIsProfileModalOpen(false);
    }, 1200);
  };

  const navItems: { id: AdminSection; label: string; icon: React.ReactNode; badge?: string }[] = [
    { id: 'dashboard', label: 'ড্যাশবোর্ড (Overview)', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'all_news', label: 'সকল সংবাদ (All News)', icon: <FileText className="w-4 h-4" /> },
    { id: 'add_news', label: 'নতুন সংবাদ যুক্ত (Editor)', icon: <PlusCircle className="w-4 h-4" /> },
    { id: 'ai_newsroom', label: 'বাংলা এআই নিউজরুম', icon: <Sparkles className="w-4 h-4 text-amber-500" />, badge: 'AI' },
    { id: 'photocard_studio', label: 'ফটো কার্ড বাই এআই', icon: <ImageIcon className="w-4 h-4 text-[#E31E24]" />, badge: 'Studio' },
    { id: 'video_news_studio', label: 'ভিডিও থাম্বনেইল স্টুডিও', icon: <Video className="w-4 h-4 text-red-500" />, badge: 'TV Style' },
    { id: 'breaking_news', label: 'ব্রেকিং নিউজ কন্ট্রোল', icon: <Zap className="w-4 h-4" />, badge: 'Live' },
    { id: 'featured_news', label: 'ফিচার্ড ও প্রধান সংবাদ', icon: <Star className="w-4 h-4" /> },
    { id: 'categories', label: 'ক্যাটাগরি ব্যবস্থাপনা', icon: <FolderTree className="w-4 h-4" /> },
    { id: 'reporters', label: 'প্রতিবেদক প্রোফাইল', icon: <UserCheck className="w-4 h-4" /> },
    { id: 'users_roles', label: 'ইউজার ও রোলস (RBAC)', icon: <Users className="w-4 h-4" /> },
    { id: 'advertisement', label: 'Adsterra বিজ্ঞাপন', icon: <Megaphone className="w-4 h-4" />, badge: 'Ads' },
    { id: 'media_library', label: 'মিডিয়া লাইব্রেরি', icon: <ImageIcon className="w-4 h-4" /> },
    { id: 'comments', label: 'পাঠক মন্তব্য (Comments)', icon: <MessageSquare className="w-4 h-4" /> },
    { id: 'analytics', label: 'ভিজিটর ও অ্যানালিটিক্স', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'website_settings', label: 'ওয়েবসাইট সেটিংস', icon: <Settings className="w-4 h-4" /> },
    { id: 'seo_settings', label: 'এসইও ও সাইটম্যাপ', icon: <Search className="w-4 h-4" /> },
    { id: 'backup_deployment', label: 'ব্যাকআপ ও ডিপ্লয়মেন্ট (ZIP)', icon: <DownloadCloud className="w-4 h-4" />, badge: 'Netlify' },
    { id: 'audit_logs', label: 'অডিট লগ ও নিরাপত্তা', icon: <ShieldAlert className="w-4 h-4" /> },
  ];

  // Role-Based Section Filtering
  const allowedSections: Record<UserRole, AdminSection[]> = {
    super_admin: [
      'dashboard', 'all_news', 'add_news', 'ai_newsroom', 'photocard_studio', 'video_news_studio', 'breaking_news', 'featured_news',
      'categories', 'reporters', 'users_roles', 'advertisement', 'media_library',
      'comments', 'analytics', 'website_settings', 'seo_settings', 'backup_deployment', 'audit_logs'
    ],
    admin: [
      'dashboard', 'all_news', 'add_news', 'ai_newsroom', 'photocard_studio', 'video_news_studio', 'breaking_news', 'featured_news',
      'categories', 'reporters', 'media_library', 'comments', 'analytics', 'seo_settings'
    ],
    editor: [
      'dashboard', 'all_news', 'add_news', 'ai_newsroom', 'photocard_studio', 'video_news_studio', 'breaking_news', 'featured_news',
      'categories', 'reporters', 'media_library', 'comments'
    ],
    reporter: [
      'dashboard', 'all_news', 'add_news', 'ai_newsroom', 'photocard_studio', 'video_news_studio', 'media_library'
    ],
    author: [
      'dashboard', 'all_news', 'add_news', 'ai_newsroom', 'photocard_studio', 'video_news_studio'
    ],
  };

  const visibleNavItems = navItems.filter((item) => {
    const list = allowedSections[currentUser.role] || allowedSections.reporter;
    return list.includes(item.id);
  });

  const handleNavClick = (section: AdminSection) => {
    onSelectSection(section);
    setMobileSidebarOpen(false);
  };

  return (
    <div className="min-h-screen bg-neutral-100 flex flex-col font-sans">
      {/* Top Admin Bar */}
      <header className="bg-[#0B2C6B] text-white border-b-2 border-[#E31E24] sticky top-0 z-50">
        <div className="px-4 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
              className="lg:hidden p-1 text-blue-200 hover:text-white"
            >
              {mobileSidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>

            <div className="flex items-center gap-2">
              <span className="font-serif-bn font-black text-xl tracking-tight text-white">
                সত্যবার্তা<span className="text-[#E31E24]">২৪</span>
              </span>
              <span className="text-[10px] font-mono uppercase bg-white/10 text-blue-100 px-1.5 py-0.5 rounded border border-white/20">
                CMS PANEL
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* View Live Website */}
            <button
              onClick={onExitAdmin}
              className="hidden sm:flex items-center gap-1.5 text-xs text-neutral-300 hover:text-white bg-neutral-800 hover:bg-neutral-700 px-3 py-1.5 rounded transition-colors cursor-pointer"
            >
              <span>মূল ওয়েবসাইটে যান</span>
              <ExternalLink className="w-3.5 h-3.5 text-[#E31E24]" />
            </button>

            {/* Current User Switcher dropdown */}
            <div className="relative">
              <button
                onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                className="flex items-center gap-2 bg-neutral-800/80 hover:bg-neutral-800 p-1.5 pr-2.5 rounded-full border border-neutral-700 text-left transition-colors cursor-pointer"
              >
                <img
                  src={currentUser.avatar}
                  alt={currentUser.name}
                  className="w-7 h-7 rounded-full object-cover border border-[#E31E24]"
                />
                <div className="hidden md:block">
                  <p className="text-xs font-bold leading-tight text-neutral-200">
                    {currentUser.name}
                  </p>
                  <p className="text-[10px] text-[#E31E24] font-semibold uppercase">
                    {currentUser.role.replace('_', ' ')}
                  </p>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-neutral-400" />
              </button>

              {userDropdownOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white text-neutral-900 rounded-lg shadow-xl border border-neutral-200 py-2 z-50">
                  <div className="px-3 py-2 border-b border-neutral-100">
                    <p className="text-xs text-neutral-500 font-medium">বর্তমানে লগইন আছেন:</p>
                    <p className="text-sm font-bold text-neutral-900">{currentUser.name}</p>
                    <span className="inline-block mt-0.5 text-[10px] bg-red-100 text-[#E31E24] font-bold px-1.5 py-0.5 rounded">
                      {currentUser.role.toUpperCase()}
                    </span>
                  </div>

                  <div className="py-2 px-3 space-y-1 text-xs text-neutral-600 bg-neutral-50 border-b border-neutral-100">
                    <p className="flex justify-between">
                      <span className="text-neutral-500">মোবাইল:</span>
                      <span className="font-mono font-medium text-neutral-800">{currentUser.phone || '01712345678'}</span>
                    </p>
                    <p className="flex justify-between">
                      <span className="text-neutral-500">ইমেইল:</span>
                      <span className="font-mono text-neutral-800 truncate max-w-[150px]">{currentUser.email}</span>
                    </p>
                    <button
                      onClick={() => {
                        setMyPhone(currentUser.phone || '');
                        setCurrentPassword('');
                        setNewPassword('');
                        setProfileErrorMsg(null);
                        setProfileSuccessMsg(null);
                        setIsProfileModalOpen(true);
                        setUserDropdownOpen(false);
                      }}
                      className="w-full mt-2 text-left text-[11px] text-neutral-800 hover:text-[#E31E24] hover:underline font-semibold cursor-pointer pt-1.5 border-t border-neutral-200 flex items-center gap-1.5"
                    >
                      <Lock className="w-3.5 h-3.5 text-[#E31E24]" />
                      <span>আমার প্রোফাইল ও পাসওয়ার্ড পরিবর্তন</span>
                    </button>

                    {isSuperAdmin && (
                      <button
                        onClick={() => {
                          onSelectSection('users_roles');
                          setUserDropdownOpen(false);
                        }}
                        className="w-full text-left text-[11px] text-[#E31E24] hover:underline font-semibold cursor-pointer pt-1 flex items-center gap-1.5"
                      >
                        <Shield className="w-3.5 h-3.5 text-[#E31E24]" />
                        <span>ইউজার ও রোলস নিয়ন্ত্রণ (RBAC)</span>
                      </button>
                    )}
                  </div>

                  <div className="pt-2 border-t border-neutral-100 px-2 space-y-1">
                    <button
                      onClick={onExitAdmin}
                      className="w-full text-left px-2 py-1.5 text-xs text-neutral-700 hover:bg-neutral-100 rounded flex items-center gap-1.5 cursor-pointer font-medium"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-[#E31E24]" />
                      <span>মূল ওয়েবসাইটে ফিরে যান</span>
                    </button>
                    <div className="px-2 py-1.5 text-[10px] text-emerald-700 bg-emerald-50 rounded space-y-0.5 font-medium">
                      <div className="flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                        <span>৩০ মি. নিষ্ক্রিয়তায় অটো-লগআউট সক্রিয়</span>
                      </div>
                      {StorageService.isTwoFactorRequired(currentUser) && (
                        <div className="flex items-center gap-1.5 text-emerald-800 font-bold">
                          <Shield className="w-3.5 h-3.5 shrink-0 text-[#E31E24]" />
                          <span>ইমেইল ২FA যাচাইকরণ সক্রিয়</span>
                        </div>
                      )}
                    </div>
                    <button
                      onClick={onLogout}
                      className="w-full text-left px-2 py-1.5 text-xs text-red-600 hover:bg-red-50 rounded flex items-center gap-1.5 cursor-pointer font-semibold"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>লগআউট (Logout)</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Body */}
      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        <aside
          className={`w-64 bg-[#1E1E1E] text-neutral-300 flex flex-col shrink-0 border-r border-neutral-800 transition-all z-40 ${
            mobileSidebarOpen ? 'fixed inset-y-0 left-0 pt-14 w-64' : 'hidden lg:flex'
          }`}
        >
          <div className="p-3 text-[11px] font-bold uppercase tracking-wider text-neutral-400 border-b border-neutral-800 flex items-center justify-between">
            <span>মেনু / NAVIGATION</span>
            <span className="text-[10px] text-[#E31E24] font-mono font-bold uppercase">
              {currentUser.role}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto py-2 px-2 space-y-0.5">
            {visibleNavItems.map((item) => {
              const isActive = currentSection === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded text-xs font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#E31E24] text-white font-bold shadow-xs'
                      : 'text-neutral-300 hover:bg-neutral-800 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-2.5 truncate">
                    {item.icon}
                    <span className="truncate">{item.label}</span>
                  </div>
                  {item.badge && (
                    <span
                      className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                        isActive
                          ? 'bg-black/40 text-white'
                          : 'bg-neutral-800 text-amber-400'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="p-3 border-t border-neutral-800 text-[11px] text-neutral-400 text-center space-y-1">
            <div>সত্যবার্তা২৪ সিএমএস সংস্করণ ১.২.০</div>
            <div className="text-[10px] text-emerald-400 flex items-center justify-center gap-1">
              <ShieldCheck className="w-3 h-3" />
              <span>
                {StorageService.isTwoFactorRequired(currentUser)
                  ? 'ইমেইল ২FA + ৩০ মি. অটো-লগআউট'
                  : '৩০ মি. নিষ্ক্রিয়তায় অটো-লগআউট সক্রিয়'}
              </span>
            </div>
          </div>
        </aside>

        {/* Dynamic Content Body */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
          {children}
        </main>
      </div>
 
       {/* Private Profile & Password Modal for Current User */}
       {isProfileModalOpen && (
         <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
           <div className="bg-white rounded-xl shadow-2xl max-w-md w-full overflow-hidden border border-neutral-200">
             <div className="bg-neutral-900 text-white p-4 flex items-center justify-between">
               <div className="flex items-center gap-2">
                 <Lock className="w-5 h-5 text-[#E31E24]" />
                 <h3 className="font-serif-bn font-bold text-lg text-white">
                   আমার প্রোফাইল ও পাসওয়ার্ড পরিবর্তন
                 </h3>
               </div>
               <button
                 onClick={() => setIsProfileModalOpen(false)}
                 className="text-neutral-400 hover:text-white p-1 cursor-pointer"
               >
                 <X className="w-5 h-5" />
               </button>
             </div>

             <form onSubmit={handleUpdateProfile} className="p-5 space-y-4">
               {profileErrorMsg && (
                 <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded-lg text-xs font-semibold flex items-center gap-2">
                   <AlertTriangle className="w-4 h-4 text-[#E31E24] shrink-0" />
                   <span>{profileErrorMsg}</span>
                 </div>
               )}

               {profileSuccessMsg && (
                 <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs font-semibold flex items-center gap-2">
                   <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                   <span>{profileSuccessMsg}</span>
                 </div>
               )}

               <div className="bg-neutral-50 p-3 rounded-lg border border-neutral-200 text-xs space-y-1">
                 <div className="flex justify-between">
                   <span className="text-neutral-500">নাম:</span>
                   <span className="font-bold text-neutral-800">{currentUser.name}</span>
                 </div>
                 <div className="flex justify-between">
                   <span className="text-neutral-500">ইমেইল (লগইন আইডি):</span>
                   <span className="font-mono text-neutral-800">{currentUser.email}</span>
                 </div>
                 <div className="flex justify-between">
                   <span className="text-neutral-500">পদবী / রোল:</span>
                   <span className="font-bold text-[#E31E24] uppercase text-[10px] bg-red-50 px-2 py-0.5 rounded">
                     {currentUser.role.replace('_', ' ')}
                   </span>
                 </div>
               </div>

               <div>
                 <label className="block text-xs font-semibold text-neutral-700 mb-1">
                   মোবাইল নম্বর
                 </label>
                 <input
                   type="text"
                   value={myPhone}
                   onChange={(e) => setMyPhone(e.target.value)}
                   placeholder="017xxxxxxxx"
                   className="w-full p-2.5 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
                 />
                 <span className="text-[10px] text-neutral-500 mt-1 block">
                   জরুরী যোগাযোগ ও রিপোর্টিং কোঅর্ডিনেশনের জন্য
                 </span>
               </div>

               <div>
                 <label className="block text-xs font-semibold text-neutral-700 mb-1">
                   বর্তমান পাসওয়ার্ড * (যাচাইয়ের জন্য)
                 </label>
                 <div className="relative">
                   <input
                     type={showCurrentPassword ? 'text' : 'password'}
                     value={currentPassword}
                     onChange={(e) => setCurrentPassword(e.target.value)}
                     placeholder="আপনার বর্তমান পাসওয়ার্ড লিখুন"
                     required
                     className="w-full p-2.5 pr-10 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden font-mono"
                   />
                   <button
                     type="button"
                     onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                     className="absolute right-2.5 top-2.5 text-neutral-400 hover:text-neutral-700 cursor-pointer"
                   >
                     {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                   </button>
                 </div>
               </div>

               <div>
                 <label className="block text-xs font-semibold text-neutral-700 mb-1">
                   নতুন পাসওয়ার্ড (পরিবর্তন করতে চাইলে)
                 </label>
                 <div className="relative">
                   <input
                     type={showNewPassword ? 'text' : 'password'}
                     value={newPassword}
                     onChange={(e) => setNewPassword(e.target.value)}
                     placeholder="কমপক্ষে ৬ অক্ষরের নতুন পাসওয়ার্ড (অপরিবর্তিত রাখতে খালি রাখুন)"
                     className="w-full p-2.5 pr-10 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden font-mono"
                   />
                   <button
                     type="button"
                     onClick={() => setShowNewPassword(!showNewPassword)}
                     className="absolute right-2.5 top-2.5 text-neutral-400 hover:text-neutral-700 cursor-pointer"
                   >
                     {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                   </button>
                 </div>
                 {passwordStrength && (
                   <div className="mt-1.5 flex items-center gap-1.5">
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
                 <span className="text-[10px] text-neutral-500 mt-1 block">
                   পাসওয়ার্ড SHA-256 হ্যাশ হিসেবে নিরাপদে সংরক্ষিত থাকে।
                 </span>
               </div>

               <div className="pt-2 flex items-center justify-end gap-2 border-t border-neutral-100">
                 <button
                   type="button"
                   onClick={() => setIsProfileModalOpen(false)}
                   className="px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-semibold rounded cursor-pointer transition-colors"
                 >
                   বাতিল
                 </button>
                 <button
                   type="submit"
                   className="px-4 py-2 bg-[#E31E24] hover:bg-[#c9171c] text-white text-xs font-bold rounded cursor-pointer transition-colors shadow-xs"
                 >
                   সংরক্ষণ করুন
                 </button>
               </div>
             </form>
           </div>
         </div>
       )}
    </div>
  );
};
