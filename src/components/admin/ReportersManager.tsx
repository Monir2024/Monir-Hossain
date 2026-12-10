import React, { useState } from 'react';
import { Reporter, UserAccount } from '../../types/news';
import { toBengaliNumber } from '../../utils/bengaliDate';
import { UserCheck, Plus, Edit2, Trash2, Mail, Phone } from 'lucide-react';

interface ReportersManagerProps {
  reporters: Reporter[];
  currentUser: UserAccount;
  onSaveReporter: (reporter: Reporter) => void;
  onDeleteReporter: (id: string) => void;
}

export const ReportersManager: React.FC<ReportersManagerProps> = ({
  reporters,
  currentUser,
  onSaveReporter,
  onDeleteReporter,
}) => {
  const [editingReporter, setEditingReporter] = useState<Reporter | null>(null);
  const [name, setName] = useState('');
  const [designation, setDesignation] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [avatar, setAvatar] = useState('https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop');
  const [bio, setBio] = useState('');
  const [status, setStatus] = useState<'active' | 'inactive'>('active');

  const startEdit = (r: Reporter) => {
    setEditingReporter(r);
    setName(r.name);
    setDesignation(r.designation);
    setEmail(r.email);
    setPhone(r.phone);
    setAvatar(r.avatar);
    setBio(r.bio);
    setStatus(r.status);
  };

  const cancelEdit = () => {
    setEditingReporter(null);
    setName('');
    setDesignation('');
    setEmail('');
    setPhone('');
    setAvatar('https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop');
    setBio('');
    setStatus('active');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !designation.trim()) {
      alert('প্রতিবেদকের নাম ও পদবি পূরণ করুন।');
      return;
    }

    const newReporter: Reporter = {
      id: editingReporter ? editingReporter.id : `rep-${Date.now()}`,
      name: name.trim(),
      designation: designation.trim(),
      email: email.trim(),
      phone: phone.trim(),
      avatar: avatar.trim(),
      bio: bio.trim(),
      articlesCount: editingReporter ? editingReporter.articlesCount : 0,
      status,
    };

    onSaveReporter(newReporter);
    cancelEdit();
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-lg border border-neutral-200">
        <div className="flex items-center gap-2 text-[#E31E24]">
          <UserCheck className="w-5 h-5" />
          <h2 className="font-serif-bn text-xl md:text-2xl font-bold text-neutral-900">
            প্রতিবেদক ও সাংবাদিক প্রোফাইল (Reporters Directory)
          </h2>
        </div>
        <p className="text-xs text-neutral-500 mt-1">
          অনলাইন সংবাদমাধ্যমের লেখক ও সাংবাদিকদের প্রোফাইল, ছবি, পদবি ও যোগাযোগ তথ্য পরিচালনা করুন।
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Form */}
        <div className="lg:col-span-4 bg-white p-5 rounded-lg border border-neutral-200 shadow-2xs">
          <h3 className="font-bold text-sm text-neutral-900 mb-3 border-b border-neutral-100 pb-2">
            {editingReporter ? 'প্রতিবেদক তথ্য হালনাগাদ' : 'নতুন প্রতিবেদক যুক্ত করুন'}
          </h3>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                নাম *
              </label>
              <input
                type="text"
                placeholder="e.g. তানভীর আহমেদ"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full p-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                পদবি / Designation *
              </label>
              <input
                type="text"
                placeholder="e.g. বিশেষ প্রতিবেদক (রাজনীতি)"
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                required
                className="w-full p-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                ইমেইল ঠিকানা
              </label>
              <input
                type="email"
                placeholder="reporter@domain.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full p-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                ফোন নম্বর
              </label>
              <input
                type="text"
                placeholder="+880 1..."
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full p-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                ছবির লিংক (Avatar URL)
              </label>
              <input
                type="url"
                value={avatar}
                onChange={(e) => setAvatar(e.target.value)}
                className="w-full p-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                সংক্ষিপ্ত পরিচিতি / Bio
              </label>
              <textarea
                rows={2}
                placeholder="সাংবাদিকতার অভিজ্ঞতা ও বিশেষজ্ঞ বিষয়..."
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full p-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
              />
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="submit"
                className="flex-1 bg-[#E31E24] hover:bg-[#c9171c] text-white text-xs font-bold py-2 rounded transition-colors cursor-pointer"
              >
                {editingReporter ? 'সংরক্ষণ করুন' : 'যোগ করুন'}
              </button>
              {editingReporter && (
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

        {/* Reporter Cards Grid */}
        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {reporters.map((rep) => (
            <div
              key={rep.id}
              className="bg-white p-4 rounded-lg border border-neutral-200 shadow-2xs flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <img
                    src={rep.avatar}
                    alt={rep.name}
                    className="w-12 h-12 rounded-full object-cover border-2 border-[#E31E24]"
                  />
                  <div>
                    <h4 className="font-bold text-sm text-neutral-900">{rep.name}</h4>
                    <p className="text-[11px] text-[#E31E24] font-medium">{rep.designation}</p>
                    <span className="text-[10px] text-neutral-400">
                      মোট সংবাদ: {toBengaliNumber(rep.articlesCount || 0)} টি
                    </span>
                  </div>
                </div>

                <p className="text-xs text-neutral-600 line-clamp-2 mb-3 leading-relaxed">
                  {rep.bio || 'সত্যবার্তা২৪-এর অনুসন্ধানী সাংবাদিক ও বিশ্লেষক।'}
                </p>

                <div className="space-y-1 text-[11px] text-neutral-500 border-t border-neutral-100 pt-2">
                  {rep.email && (
                    <div className="flex items-center gap-1.5 truncate">
                      <Mail className="w-3 h-3 text-neutral-400 shrink-0" />
                      <span className="truncate">{rep.email}</span>
                    </div>
                  )}
                  {rep.phone && (
                    <div className="flex items-center gap-1.5">
                      <Phone className="w-3 h-3 text-neutral-400 shrink-0" />
                      <span>{rep.phone}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-4 pt-2 border-t border-neutral-100 flex items-center justify-end gap-2">
                <button
                  onClick={() => startEdit(rep)}
                  className="px-2.5 py-1 text-xs font-semibold text-blue-600 hover:bg-blue-50 rounded cursor-pointer"
                >
                  সম্পাদনা
                </button>
                <button
                  onClick={() => {
                    if (confirm(`আপনি কি "${rep.name}"-এর প্রোফাইল মুছে ফেলতে চান?`)) {
                      onDeleteReporter(rep.id);
                    }
                  }}
                  className="px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 rounded cursor-pointer"
                >
                  মুছে ফেলুন
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
