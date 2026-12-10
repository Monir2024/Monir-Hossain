import React, { useState } from 'react';
import { Category, UserAccount } from '../../types/news';
import { toBengaliNumber } from '../../utils/bengaliDate';
import { FolderTree, Plus, Edit2, Trash2, CheckCircle, Eye, EyeOff } from 'lucide-react';

interface CategoryManagerProps {
  categories: Category[];
  currentUser: UserAccount;
  onSave: (category: Category) => void;
  onDelete: (id: string) => void;
}

export const CategoryManager: React.FC<CategoryManagerProps> = ({
  categories,
  currentUser,
  onSave,
  onDelete,
}) => {
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [name, setName] = useState('');
  const [englishName, setEnglishName] = useState('');
  const [slug, setSlug] = useState('');
  const [order, setOrder] = useState<number>(categories.length + 1);
  const [isActive, setIsActive] = useState<boolean>(true);
  const [showInMenu, setShowInMenu] = useState<boolean>(true);
  const [color, setColor] = useState('#E31E24');

  const startEdit = (cat: Category) => {
    setEditingCategory(cat);
    setName(cat.name);
    setEnglishName(cat.englishName);
    setSlug(cat.slug);
    setOrder(cat.order);
    setIsActive(cat.isActive);
    setShowInMenu(cat.showInMenu);
    setColor(cat.color || '#E31E24');
  };

  const cancelEdit = () => {
    setEditingCategory(null);
    setName('');
    setEnglishName('');
    setSlug('');
    setOrder(categories.length + 1);
    setIsActive(true);
    setShowInMenu(true);
    setColor('#E31E24');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !englishName.trim()) {
      alert('ক্যাটাগরির বাংলা ও ইংরেজি উভয় নাম পূরণ করুন।');
      return;
    }

    const newCat: Category = {
      id: editingCategory ? editingCategory.id : `cat-${Date.now()}`,
      name: name.trim(),
      englishName: englishName.trim(),
      slug: slug.trim() || englishName.toLowerCase().replace(/\s+/g, '-'),
      order: Number(order),
      isActive,
      showInMenu,
      color,
    };

    onSave(newCat);
    cancelEdit();
  };

  const toggleCategoryActive = (cat: Category) => {
    onSave({ ...cat, isActive: !cat.isActive });
  };

  const toggleCategoryMenu = (cat: Category) => {
    onSave({ ...cat, showInMenu: !cat.showInMenu });
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-lg border border-neutral-200">
        <div className="flex items-center gap-2 text-indigo-600">
          <FolderTree className="w-5 h-5" />
          <h2 className="font-serif-bn text-xl md:text-2xl font-bold text-neutral-900">
            ক্যাটাগরি ব্যবস্থাপনা (Category Management)
          </h2>
        </div>
        <p className="text-xs text-neutral-500 mt-1">
          ওয়েবসাইটের মেন্যুবার ও সেকশনগুলোর জন্য ক্যাটাগরি তৈরি, সম্পাদনা ও অগ্রাধিকার নির্ধারণ করুন।
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Form */}
        <div className="lg:col-span-4 bg-white p-5 rounded-lg border border-neutral-200 shadow-2xs">
          <h3 className="font-bold text-sm text-neutral-900 mb-3 border-b border-neutral-100 pb-2">
            {editingCategory ? 'ক্যাটাগরি সম্পাদনা' : 'নতুন ক্যাটাগরি যোগ করুন'}
          </h3>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                বাংলা নাম *
              </label>
              <input
                type="text"
                placeholder="e.g. অর্থনীতি"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full p-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                ইংরেজি নাম *
              </label>
              <input
                type="text"
                placeholder="e.g. Economy"
                value={englishName}
                onChange={(e) => {
                  setEnglishName(e.target.value);
                  if (!editingCategory) setSlug(e.target.value.toLowerCase().replace(/\s+/g, '-'));
                }}
                required
                className="w-full p-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                স্লাগ (URL Slug)
              </label>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="w-full p-2 text-xs font-mono border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  ক্রম / Order
                </label>
                <input
                  type="number"
                  value={order}
                  onChange={(e) => setOrder(Number(e.target.value))}
                  className="w-full p-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  রং / Color Accent
                </label>
                <input
                  type="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="w-full h-8 p-1 border border-neutral-300 rounded cursor-pointer"
                />
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-neutral-100">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="rounded text-[#E31E24] focus:ring-[#E31E24]"
                />
                <span className="text-xs font-medium text-neutral-800">
                  ক্যাটাগরি সক্রিয় (Active)
                </span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showInMenu}
                  onChange={(e) => setShowInMenu(e.target.checked)}
                  className="rounded text-[#E31E24] focus:ring-[#E31E24]"
                />
                <span className="text-xs font-medium text-neutral-800">
                  মূল নেভিগেশন বারে দেখান (Show in Nav)
                </span>
              </label>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="submit"
                className="flex-1 bg-[#E31E24] hover:bg-[#c9171c] text-white text-xs font-bold py-2 rounded transition-colors cursor-pointer"
              >
                {editingCategory ? 'সংরক্ষণ করুন' : 'যোগ করুন'}
              </button>
              {editingCategory && (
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

        {/* Categories List Table */}
        <div className="lg:col-span-8 bg-white p-5 rounded-lg border border-neutral-200 shadow-2xs">
          <h3 className="font-bold text-sm text-neutral-900 mb-3 border-b border-neutral-100 pb-2">
            বর্তমান ক্যাটাগরি তালিকা ({toBengaliNumber(categories.length)})
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-neutral-600">
              <thead className="bg-neutral-50 text-[11px] font-bold uppercase text-neutral-700 border-b border-neutral-200">
                <tr>
                  <th className="py-2.5 px-3">ক্রম</th>
                  <th className="py-2.5 px-3">নাম (বাংলা)</th>
                  <th className="py-2.5 px-3">English</th>
                  <th className="py-2.5 px-3">Slug</th>
                  <th className="py-2.5 px-3">মেন্যু</th>
                  <th className="py-2.5 px-3">স্ট্যাটাস</th>
                  <th className="py-2.5 px-3 text-right">অ্যাকশন</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 font-medium">
                {categories
                  .sort((a, b) => a.order - b.order)
                  .map((cat) => (
                    <tr key={cat.id} className="hover:bg-neutral-50">
                      <td className="py-2.5 px-3 font-mono">{toBengaliNumber(cat.order)}</td>
                      <td className="py-2.5 px-3 font-bold text-neutral-900 flex items-center gap-1.5">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: cat.color || '#E31E24' }}
                        ></span>
                        <span>{cat.name}</span>
                      </td>
                      <td className="py-2.5 px-3">{cat.englishName}</td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-neutral-400">
                        {cat.slug}
                      </td>
                      <td className="py-2.5 px-3">
                        <button
                          onClick={() => toggleCategoryMenu(cat)}
                          className={`text-[10px] font-bold px-2 py-0.5 rounded cursor-pointer ${
                            cat.showInMenu
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-neutral-200 text-neutral-600'
                          }`}
                        >
                          {cat.showInMenu ? 'দেখান' : 'লুকানো'}
                        </button>
                      </td>
                      <td className="py-2.5 px-3">
                        <button
                          onClick={() => toggleCategoryActive(cat)}
                          className={`text-[10px] font-bold px-2 py-0.5 rounded cursor-pointer ${
                            cat.isActive
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {cat.isActive ? 'সক্রিয়' : 'বন্ধ'}
                        </button>
                      </td>
                      <td className="py-2.5 px-3 text-right space-x-1">
                        <button
                          onClick={() => startEdit(cat)}
                          className="p-1 text-blue-600 hover:bg-blue-50 rounded cursor-pointer"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm(`আপনি কি "${cat.name}" ক্যাটাগরি মুছে ফেলতে চান?`)) {
                              onDelete(cat.id);
                            }
                          }}
                          className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
