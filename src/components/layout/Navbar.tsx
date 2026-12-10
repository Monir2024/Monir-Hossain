import React, { useState } from 'react';
import { Category } from '../../types/news';
import { Menu, X, Home, Video, Image as ImageIcon, Flame } from 'lucide-react';

interface NavbarProps {
  categories: Category[];
  activeCategoryId?: string;
  onSelectCategory: (category: Category | 'all') => void;
  onSelectVideoSection: () => void;
  onSelectPhotoSection: () => void;
  onSelectTrendingSection: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  categories,
  activeCategoryId,
  onSelectCategory,
  onSelectVideoSection,
  onSelectPhotoSection,
  onSelectTrendingSection,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const visibleCategories = categories
    .filter((c) => c.isActive && c.showInMenu)
    .sort((a, b) => a.order - b.order);

  const handleCategoryClick = (cat: Category | 'all') => {
    onSelectCategory(cat);
    setMobileMenuOpen(false);
  };

  return (
    <nav className="sticky top-0 z-40 bg-[#0F1E42] border-b-2 border-[#E31E24] shadow-md">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between h-12">
          {/* Mobile hamburger button */}
          <div className="flex items-center lg:hidden">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-1.5 text-white hover:text-[#E31E24] focus:outline-hidden"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
            <span
              onClick={() => handleCategoryClick('all')}
              className="ml-2 font-serif-bn font-black text-white text-lg tracking-tight cursor-pointer"
            >
              সত্যবার্তা<span className="text-[#E31E24]">২৪</span>
            </span>
          </div>

          {/* Desktop Navigation Links */}
          <div className="hidden lg:flex items-center space-x-1 xl:space-x-2 overflow-x-auto py-1">
            {/* Home / প্রচ্ছদ */}
            <button
              onClick={() => handleCategoryClick('all')}
              className={`flex items-center gap-1.5 px-3 py-2 text-sm font-semibold tracking-wide transition-colors cursor-pointer border-b-2 ${
                !activeCategoryId
                  ? 'border-[#E31E24] text-white bg-[#1E3A8A]/70'
                  : 'border-transparent text-blue-100 hover:text-white hover:bg-[#1E3A8A]/40'
              }`}
            >
              <Home className="w-3.5 h-3.5 text-[#E31E24]" />
              <span>প্রচ্ছদ</span>
            </button>

            {/* Dynamic Category Links */}
            {visibleCategories.map((category) => {
              const isActive = activeCategoryId === category.id;
              return (
                <button
                  key={category.id}
                  onClick={() => handleCategoryClick(category)}
                  className={`px-3 py-2 text-sm font-medium tracking-normal transition-colors whitespace-nowrap cursor-pointer border-b-2 ${
                    isActive
                      ? 'border-[#E31E24] text-white font-bold bg-[#1E3A8A]/70'
                      : 'border-transparent text-blue-100 hover:text-white hover:bg-[#1E3A8A]/40'
                  }`}
                >
                  {category.name}
                </button>
              );
            })}
          </div>

          {/* Right quick features on Desktop */}
          <div className="hidden xl:flex items-center gap-2">
            <button
              onClick={onSelectTrendingSection}
              className="flex items-center gap-1 text-xs text-amber-300 hover:text-amber-200 font-semibold px-2 py-1 rounded bg-amber-950/50 border border-amber-700/60 cursor-pointer"
            >
              <Flame className="w-3.5 h-3.5 fill-current" />
              <span>শীর্ষ সংবাদ</span>
            </button>
            <button
              onClick={onSelectVideoSection}
              className="flex items-center gap-1 text-xs text-red-300 hover:text-red-200 font-semibold px-2 py-1 rounded bg-red-950/50 border border-red-800/60 cursor-pointer"
            >
              <Video className="w-3.5 h-3.5" />
              <span>ভিডিও</span>
            </button>
            <button
              onClick={onSelectPhotoSection}
              className="flex items-center gap-1 text-xs text-cyan-300 hover:text-cyan-200 font-semibold px-2 py-1 rounded bg-cyan-950/50 border border-cyan-800/60 cursor-pointer"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>ছবিঘর</span>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-[#0B1938] border-t border-blue-900 px-4 pt-2 pb-6 max-h-[80vh] overflow-y-auto">
          <div className="flex flex-col space-y-1">
            <button
              onClick={() => handleCategoryClick('all')}
              className={`flex items-center gap-2 px-3 py-2.5 rounded text-left font-semibold text-sm ${
                !activeCategoryId
                  ? 'bg-[#E31E24] text-white'
                  : 'text-blue-100 hover:bg-[#1E3A8A]/50'
              }`}
            >
              <Home className="w-4 h-4" />
              <span>প্রচ্ছদ</span>
            </button>

            {visibleCategories.map((category) => (
              <button
                key={category.id}
                onClick={() => handleCategoryClick(category)}
                className={`px-3 py-2.5 rounded text-left text-sm ${
                  activeCategoryId === category.id
                    ? 'bg-[#E31E24] text-white font-bold'
                    : 'text-blue-100 hover:bg-[#1E3A8A]/50'
                }`}
              >
                {category.name}
              </button>
            ))}

            <div className="pt-3 border-t border-blue-900 grid grid-cols-3 gap-2">
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  onSelectTrendingSection();
                }}
                className="flex items-center justify-center gap-1 text-xs text-amber-300 p-2 bg-[#0F2352] rounded font-medium"
              >
                <Flame className="w-3.5 h-3.5" />
                <span>শীর্ষ</span>
              </button>
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  onSelectVideoSection();
                }}
                className="flex items-center justify-center gap-1 text-xs text-red-300 p-2 bg-[#0F2352] rounded font-medium"
              >
                <Video className="w-3.5 h-3.5" />
                <span>ভিডিও</span>
              </button>
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  onSelectPhotoSection();
                }}
                className="flex items-center justify-center gap-1 text-xs text-cyan-300 p-2 bg-[#0F2352] rounded font-medium"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>ছবিঘর</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
};
