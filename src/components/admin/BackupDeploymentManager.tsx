import React, { useState } from 'react';
import JSZip from 'jszip';
import { StorageService } from '../../services/storage';
import { ensureServerSessionReady, getAuthHeaders } from '../../utils/authSession';
import {
  DownloadCloud,
  UploadCloud,
  FileCode,
  Copy,
  Check,
  RefreshCw,
  FolderArchive,
  ExternalLink,
  Shield,
  Layers,
  Sparkles,
  Zap,
  AlertTriangle,
  CheckCircle,
} from 'lucide-react';

export const BackupDeploymentManager: React.FC = () => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [isGeneratingZip, setIsGeneratingZip] = useState(false);
  const [isDownloadingSource, setIsDownloadingSource] = useState(false);
  const [activeFileTab, setActiveFileTab] = useState<
    'netlify_toml' | 'redirects' | 'live_database' | 'schema_sql' | 'instructions' | 'env_file'
  >('netlify_toml');

  // Supabase PostgreSQL Schema
  const supabaseSql = `-- ========================================================
-- সত্যবার্তা২৪ (SHOTTOBARTA24) - Supabase / PostgreSQL Database Schema
-- Slogan: সত্যের পথে, মানুষের সাথে
-- ========================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS public.users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'reporter' CHECK (role IN ('super_admin', 'admin', 'editor', 'reporter', 'author')),
    avatar TEXT,
    phone TEXT,
    bio TEXT,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_login TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    english_name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    order_index INT NOT NULL DEFAULT 1,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    show_in_menu BOOLEAN NOT NULL DEFAULT TRUE,
    color TEXT DEFAULT '#E31E24',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.news_articles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    short_description TEXT NOT NULL,
    content TEXT NOT NULL,
    featured_image TEXT NOT NULL,
    image_caption TEXT,
    image_credit TEXT,
    category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
    subcategory TEXT,
    reporter_name TEXT NOT NULL,
    tags TEXT[] DEFAULT '{}',
    publish_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    is_featured BOOLEAN NOT NULL DEFAULT FALSE,
    is_breaking BOOLEAN NOT NULL DEFAULT FALSE,
    is_popular BOOLEAN NOT NULL DEFAULT FALSE,
    status TEXT NOT NULL DEFAULT 'published',
    views_count BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.breaking_news (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    link TEXT,
    news_id UUID REFERENCES public.news_articles(id) ON DELETE CASCADE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    priority INT NOT NULL DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.comments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    news_id UUID REFERENCES public.news_articles(id) ON DELETE CASCADE,
    author_name TEXT NOT NULL,
    author_email TEXT NOT NULL,
    content TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'approved',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.advertisements (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    location TEXT NOT NULL,
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    desktop BOOLEAN NOT NULL DEFAULT TRUE,
    mobile BOOLEAN NOT NULL DEFAULT TRUE,
    banner_size TEXT,
    ad_code TEXT,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);`;

  // Netlify Drop configuration - Notice: NO build command so Netlify Drop never fails with exit code 2!
  const netlifyToml = `# Netlify Instant Production Configuration
# No build command needed for Netlify Drop as all production HTML/CSS/JS are pre-packaged!
[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200

[[headers]]
  for = "/*"
  [headers.values]
    X-Frame-Options = "SAMEORIGIN"
    X-XSS-Protection = "1; mode=block"
    X-Content-Type-Options = "nosniff"
    Referrer-Policy = "strict-origin-when-cross-origin"`;

  const redirectsRule = `/*    /index.html   200`;

  const deploymentInstructions = `# সত্যবার্তা২৪ (SHOTTOBARTA24) — Netlify লাইভ করার নির্দেশিকা

স্লোগান: সত্যের পথে, মানুষের সাথে
ডোমেইন: কাস্টম ডোমেইন চূড়ান্ত হলে Netlify Domain Settings থেকে সংযুক্ত করুন

## কেন 'Build script returned non-zero exit code: 2' এরর আসছিল?
Netlify Drop (app.netlify.com/drop)-এ ফাইল ড্রপ করার সময় যদি ফাইলে "command = npm run build" থাকে, তখন নেটলিফাই টার্মিনাল ছাড়া বিল্ড রান করতে গিয়ে ফেইল করে।

## ✅ সমাধান (২ সেকেন্ডে লাইভ করার নিয়ম):
১. অ্যাডমিন প্যানেল থেকে "Netlify Drop (Instant Live ZIP)" ডাউনলোড করুন।
২. জিপ ফাইলটি আনজিপ করুন অথবা সরাসরি জিপ ফাইলটি নিয়ে https://app.netlify.com/drop এ ছেড়ে দিন।
৩. এখানে কোনো বিল্ড স্ক্রিপ্ট রান করার প্রয়োজন নেই, কারণ সমস্ত প্রোডাকশন কোড (HTML, CSS, JS) আগে থেকেই প্রস্তুত করা আছে।
৪. ২ সেকেন্ডে সাইট সবুজ টিকচিহ্ন সহ লাইভ হয়ে যাবে!`;

  const envContent = `# SHOTTOBARTA24 Production Variables
VITE_SITE_NAME="সত্যবার্তা২৪"
VITE_SITE_URL="https://your-custom-domain.com"
VITE_TAGLINE="সত্যের পথে, মানুষের সাথে"
VITE_SUPABASE_URL="https://YOUR_PROJECT_ID.supabase.co"
VITE_SUPABASE_ANON_KEY="YOUR_SUPABASE_ANON_KEY"`;

  // Get current real-time database JSON snapshot
  const liveDbJson = StorageService.exportDatabaseJSON();
  const currentUser = StorageService.getCurrentUser();

  const [isExportingEncrypted, setIsExportingEncrypted] = useState(false);
  const [isRestoringEncrypted, setIsRestoringEncrypted] = useState(false);
  const [showRestoreConfirmModal, setShowRestoreConfirmModal] = useState(false);
  const [pendingRestorePayload, setPendingRestorePayload] = useState<any | null>(null);
  const [confirmCheckbox, setConfirmCheckbox] = useState(false);
  const [backupHistory, setBackupHistory] = useState<Array<{ date: string; filename: string; checksum: string; size: string }>>(() => {
    try {
      const stored =
        localStorage.getItem('shottobarta24_backup_history_v1') ||
        localStorage.getItem('unmochon24_backup_history_v1');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  const handleExportJson = () => {
    const blob = new Blob([liveDbJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shottobarta24-database-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Encrypted AES-256 + HMAC-SHA256 Checksum Backup Export
  const handleExportEncryptedBackup = async () => {
    if (currentUser.role !== 'super_admin' && currentUser.role !== 'admin') {
      alert('শুধুমাত্র Super Admin বা Admin ব্যাকআপ নিতে পারেন।');
      return;
    }

    setIsExportingEncrypted(true);
    try {
      await ensureServerSessionReady();
      const res = await fetch('/api/backup/export', {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          dataJson: liveDbJson,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'ব্যাকআপ প্যাকেজ তৈরিতে ব্যর্থ হয়েছে।');
      }

      // Download encrypted .sbt24 file
      const packageString = JSON.stringify(data.backupPackage, null, 2);
      const blob = new Blob([packageString], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = data.filename || `shottobarta24-encrypted-backup-${new Date().toISOString().slice(0, 10)}.sbt24`;
      a.click();
      URL.revokeObjectURL(url);

      // Record in retention history
      const newRecord = {
        date: new Date().toISOString(),
        filename: data.filename,
        checksum: (data.checksum || '').slice(0, 16) + '...',
        size: `${(packageString.length / 1024).toFixed(1)} KB`,
      };
      const updatedHistory = [newRecord, ...backupHistory.slice(0, 9)];
      setBackupHistory(updatedHistory);
      try {
        localStorage.setItem('shottobarta24_backup_history_v1', JSON.stringify(updatedHistory));
      } catch {}

      StorageService.addAuditLog(
        currentUser.name,
        currentUser.role,
        'Encrypted Backup Exported',
        `এনক্রিপ্টেড ব্যাকআপ ডাউনলোড সম্পন্ন (Checksum: ${data.checksum?.slice(0, 8)})`
      );

      setImportStatus('এনক্রিপ্টেড ব্যাকআপ সফলভাবে ডাউনলোড হয়েছে এবং চেকমার্ক সংরক্ষিত হয়েছে।');
      setTimeout(() => setImportStatus(null), 4000);
    } catch (err: any) {
      alert(err.message || 'এনক্রিপ্টেড ব্যাকআপে সমস্যা হয়েছে।');
    } finally {
      setIsExportingEncrypted(false);
    }
  };

  // Trigger file select for Encrypted Restore
  const handleSelectEncryptedRestoreFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (currentUser.role !== 'super_admin' && currentUser.role !== 'admin') {
      alert('শুধুমাত্র Super Admin ব্যাকআপ রিস্টোর করার অনুমতিপ্রাপ্ত।');
      return;
    }

    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const parsed = JSON.parse(text);
        if (!parsed.payload || !parsed.checksum || !parsed.iv) {
          alert('ফাইলটি সত্যবার্তা২৪ এনক্রিপ্টেড ব্যাকআপ প্যাকেজ (.sbt24 / .unm24) নয়।');
          return;
        }
        setPendingRestorePayload(parsed);
        setConfirmCheckbox(false);
        setShowRestoreConfirmModal(true);
      } catch (err) {
        alert('ফাইলটি সঠিক JSON এনক্রিপ্টেড ফরম্যাটে নেই।');
      }
    };
    reader.readAsText(file);
    e.target.value = ''; // Reset input
  };

  // Perform verified restore with safety snapshot
  const handleExecuteRestore = async () => {
    if (!pendingRestorePayload) return;
    setIsRestoringEncrypted(true);

    try {
      // 1. Take client-side emergency rollback snapshot before executing
      try {
        localStorage.setItem('shottobarta24_emergency_rollback_snapshot', liveDbJson);
      } catch {}

      await ensureServerSessionReady();
      const res = await fetch('/api/backup/restore', {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          backupPackage: pendingRestorePayload,
          currentLiveJson: liveDbJson,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'রিস্টোর ব্যর্থ হয়েছে।');
      }

      // 2. Import into StorageService
      const success = StorageService.importDatabaseJSON(JSON.stringify(data.restoredData));
      if (!success) {
        throw new Error('ডেটাবেজে রিস্টোরকৃত তথ্য লোড করা যায়নি।');
      }

      StorageService.addAuditLog(
        currentUser.name,
        currentUser.role,
        'Database Restored from Encrypted Backup',
        `সফলভাবে এনক্রিপ্টেড ব্যাকআপ থেকে ডেটাবেজ রিস্টোর করা হয়েছে। (পূর্ববর্তী অবস্থার রোলব্যাক স্ন্যাপশট সংরক্ষিত)`
      );

      setShowRestoreConfirmModal(false);
      setPendingRestorePayload(null);
      setImportStatus('এনক্রিপ্টেড ব্যাকআপ সফলভাবে যাচাই ও রিস্টোর সম্পন্ন হয়েছে! রিফ্রেশ হচ্ছে...');
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    } catch (err: any) {
      alert(`রিস্টোর ত্রুটি: ${err.message || 'ফাইলটি যাচাই করা যায়নি।'}`);
    } finally {
      setIsRestoringEncrypted(false);
    }
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const success = StorageService.importDatabaseJSON(content);
      if (success) {
        setImportStatus('ডাটাবেজ সফলভাবে ইমপোর্ট ও রিফ্রেশ হয়েছে!');
        setTimeout(() => {
          setImportStatus(null);
          window.location.reload();
        }, 1500);
      } else {
        alert('ফাইলটি সঠিক JSON ফরম্যাটে নেই।');
      }
    };
    reader.readAsText(file);
  };

  // Download pre-packaged complete production Netlify bundle (dist.zip)
  const handleDownloadDeploymentZip = async () => {
    setIsGeneratingZip(true);
    setImportStatus('ফাইল প্রস্তুত ও ডাউনলোড হচ্ছে...');
    try {
      const res = await fetch('/api/download-dist');
      if (!res.ok) throw new Error('সার্ভার থেকে ফাইলটি রিড করা যায়নি (Status ' + res.status + ')।');

      const contentLength = res.headers.get('content-length');
      const total = contentLength ? parseInt(contentLength, 10) : 0;

      let receivedLength = 0;
      const chunks: BlobPart[] = [];
      const reader = res.body?.getReader();

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            chunks.push(value as unknown as BlobPart);
            receivedLength += value.length;
            if (total > 0) {
              const pct = Math.min(99, Math.round((receivedLength / total) * 100));
              setImportStatus(`ডাউনলোড হচ্ছে: ${pct}%...`);
            }
          }
        }
      } else {
        const fullBlob = await res.blob();
        chunks.push(await fullBlob.arrayBuffer());
      }

      // Create Blob and download
      const finalBlob = new Blob(chunks, { type: 'application/zip' });
      const blobUrl = window.URL.createObjectURL(finalBlob);

      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = blobUrl;
      a.download = 'shottobarta24-dist.zip';
      document.body.appendChild(a);
      a.click();

      setTimeout(() => {
        try {
          document.body.removeChild(a);
          window.URL.revokeObjectURL(blobUrl);
        } catch (_) {}
      }, 5000);

      setImportStatus('✅ Netlify ZIP (shottobarta24-dist.zip) ডাউনলোড সম্পন্ন হয়েছে! Downloads ফোল্ডারে চেক করুন।');
      setTimeout(() => setImportStatus(null), 6000);
    } catch (err: any) {
      alert(`ডাউনলোড ত্রুটি: ${err.message || 'ব্যর্থ হয়েছে'}`);
      setImportStatus(null);
    } finally {
      setIsGeneratingZip(false);
    }
  };

  // Download clean full-stack source code ZIP for Vercel / GitHub
  const handleDownloadSourceZip = async () => {
    setIsDownloadingSource(true);
    setImportStatus('Vercel / GitHub-এর জন্য সম্পূর্ণ সোর্স কোড ZIP প্রস্তুত হচ্ছে...');
    try {
      await ensureServerSessionReady();
      const res = await fetch('/api/download-source', {
        headers: getAuthHeaders(),
      });
      if (!res.ok) {
        let msg = `সার্ভার থেকে সোর্স কোড ডাউনলোড করা যায়নি (Status ${res.status})।`;
        try {
          const errJson = await res.json();
          if (errJson?.error) msg = errJson.error;
        } catch {
          // ignore non-json
        }
        throw new Error(msg);
      }

      const blob = await res.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = blobUrl;
      a.download = 'shottobarta24-vercel-source.zip';
      document.body.appendChild(a);
      a.click();

      setTimeout(() => {
        try {
          document.body.removeChild(a);
          window.URL.revokeObjectURL(blobUrl);
        } catch {
          // ignore cleanup
        }
      }, 5000);

      setImportStatus('✅ সম্পূর্ণ Vercel সোর্স কোড (shottobarta24-vercel-source.zip) ডাউনলোড সম্পন্ন হয়েছে! এটি আনজিপ করে GitHub/Vercel-এ আপলোড করুন।');
      setTimeout(() => setImportStatus(null), 7000);
    } catch (err: any) {
      setImportStatus(`⚠️ ${err?.message || 'সোর্স কোড ডাউনলোড ব্যর্থ হয়েছে। Google দিয়ে অ্যাডমিন লগইন করে আবার চেষ্টা করুন।'}`);
    } finally {
      setIsDownloadingSource(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-lg border border-neutral-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[#E31E24]">
            <DownloadCloud className="w-5 h-5" />
            <h2 className="font-serif-bn text-xl md:text-2xl font-bold text-neutral-900">
              নেটলিফাই লাইভ ডিপ্লয়মেন্ট ও ব্যাকআপ সেন্টার (Netlify Live Deploy)
            </h2>
          </div>
          <p className="text-xs text-neutral-500 mt-1">
            নেটলিফাই থেকে কোনো এরর ছাড়া সরাসরি লাইভ করার জন্য সম্পূর্ণ রেডি ফাইল ও প্রি-বিল্ড প্যাকেজ।
          </p>
        </div>

        {/* Live Auto-Sync Status Badge */}
        <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs px-3 py-1.5 rounded-full font-semibold">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>রিয়েলটাইম লাইভ সিঙ্ক সক্রিয়</span>
        </div>
      </div>

      {importStatus && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded font-medium">
          {importStatus}
        </div>
      )}

      {/* ERROR EXPLANATION & INSTANT SOLUTION BANNER */}
      <div className="bg-amber-50 border-2 border-amber-300 rounded-xl p-5 text-neutral-800 shadow-xs space-y-3">
        <div className="flex items-start gap-3">
          <div className="p-2 bg-amber-200 text-amber-900 rounded-lg shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-neutral-900 flex items-center gap-1.5">
              <span>কেন 'Build script returned non-zero exit code: 2' এররটি আসছিল?</span>
            </h3>
            <p className="text-xs text-neutral-700 mt-1 leading-relaxed">
              আপনার স্ক্রিনশটে দেখা যাচ্ছে আপনি <strong>Netlify Drop (Dropped files)</strong> ব্যবহার করেছেন। Netlify Drop-এ সরাসরি ড্রপ করলে সেখানে কোনো টার্মিনাল বা <code className="font-mono bg-white px-1 py-0.5 rounded border border-amber-300 text-amber-900 font-bold">npm run build</code> কমান্ড কাজ করে না; তাই এটি ফেইল করেছিল।
            </p>
          </div>
        </div>

        <div className="bg-white/80 p-3.5 rounded-lg border border-amber-200 text-xs space-y-1.5">
          <p className="font-bold text-emerald-800 flex items-center gap-1.5">
            <CheckCircle className="w-4 h-4 text-emerald-600" />
            <span>এখন সমাধান অত্যন্ত সহজ:</span>
          </p>
          <p className="text-neutral-700 leading-relaxed pl-5">
            নিচে দেওয়া কালো ব্যানারের <strong>"Netlify Drop (Instant Live ZIP) ডাউনলোড"</strong> বোতামে চাপুন। এই নতুন জিপটিতে আগে থেকেই সম্পূর্ণ বিল্ড করা ফাইল (<code className="font-mono bg-neutral-100 px-1">index.html</code>, <code className="font-mono bg-neutral-100 px-1">assets/</code>, <code className="font-mono bg-neutral-100 px-1">_redirects</code>) অন্তর্ভুক্ত রয়েছে এবং এতে কোনো ফেইলিং বিল্ড স্ক্রিপ্ট রাখা হয়নি। এটি ড্রপ করলেই <strong>২ সেকেন্ডে সাইট সরাসরি লাইভ হয়ে যাবে!</strong>
          </p>
        </div>
      </div>

      {/* Vercel Full-Stack Source Code Card */}
      <div className="bg-gradient-to-r from-[#09152E] via-[#0B2C6B] to-[#0F1E42] text-white p-6 rounded-xl shadow-lg border border-blue-900 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-[10px] font-mono uppercase bg-white text-[#0B2C6B] px-2 py-0.5 rounded font-bold">
              VERCEL & GITHUB FULL-STACK SOURCE
            </span>
            <span className="text-[10px] bg-blue-950 text-blue-200 border border-blue-700 px-2 py-0.5 rounded font-mono font-bold">
              Includes /api + vercel.json
            </span>
          </div>
          <h3 className="font-serif-bn text-xl md:text-2xl font-black">
            Vercel-এ ডিপ্লয়ের জন্য সম্পূর্ণ সোর্স কোড (ZIP)
          </h3>
          <p className="text-xs text-blue-100 mt-1.5 max-w-xl leading-relaxed">
            এই ZIP-টিতে ফ্রন্টএন্ড, ব্যাকএন্ড API (<code className="font-mono bg-blue-950/70 px-1 rounded">api/[...route].ts</code>, <code className="font-mono bg-blue-950/70 px-1 rounded">server.ts</code>) ও <code className="font-mono bg-blue-950/70 px-1 rounded">vercel.json</code> সব একসাথে আছে। ডাউনলোড করে আনজিপ করুন এবং GitHub বা Vercel CLI দিয়ে ডিপ্লয় করুন।
          </p>
        </div>

        <button
          onClick={handleDownloadSourceZip}
          disabled={isDownloadingSource}
          className="shrink-0 flex items-center gap-2 bg-white hover:bg-blue-50 text-[#0B2C6B] text-xs font-bold px-6 py-3.5 rounded-lg shadow-md transition-all cursor-pointer disabled:opacity-50"
        >
          <FolderArchive className="w-5 h-5 text-[#E31E24]" />
          <span>{isDownloadingSource ? 'সোর্স ZIP তৈরি হচ্ছে...' : 'Vercel সোর্স কোড (ZIP) ডাউনলোড'}</span>
        </button>
      </div>

      {/* Main Deployment Card: Download One-Click Ready ZIP */}
      <div className="bg-gradient-to-r from-neutral-950 via-neutral-900 to-neutral-800 text-white p-6 rounded-xl shadow-lg border border-neutral-700 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-[10px] font-mono uppercase bg-[#E31E24] text-white px-2 py-0.5 rounded font-bold">
              100% PRE-BUILT NETLIFY DROP BUNDLE
            </span>
            <span className="text-[10px] bg-emerald-950 text-emerald-400 border border-emerald-700 px-2 py-0.5 rounded font-mono font-bold">
              No Build Error
            </span>
          </div>
          <h3 className="font-serif-bn text-xl md:text-2xl font-black">
            সত্যবার্তা২৪ সরাসরি নেটলিফাই ড্রপ প্যাকেজ (ZIP)
          </h3>
          <p className="text-xs text-neutral-300 mt-1.5 max-w-xl leading-relaxed">
            এই জিপটিতে কোনো বিল্ড কমান্ড রান করতে হয় না। ফাইলটি ডাউনলোড করে <a href="https://app.netlify.com/drop" target="_blank" rel="noreferrer" className="text-red-400 font-bold hover:underline inline-flex items-center gap-0.5">app.netlify.com/drop <ExternalLink className="w-3 h-3" /></a>-এ ড্রপ করলেই কোনো এরর ছাড়াই মুহূর্তের মধ্যে লাইভ হয়ে যাবে।
          </p>
        </div>

        <button
          onClick={handleDownloadDeploymentZip}
          disabled={isGeneratingZip}
          className="shrink-0 flex items-center gap-2 bg-[#E31E24] hover:bg-[#c9171c] text-white text-xs font-bold px-6 py-3.5 rounded-lg shadow-md transition-all cursor-pointer disabled:opacity-50"
        >
          <FolderArchive className="w-5 h-5" />
          <span>{isGeneratingZip ? 'ফাইল ডাউনলোড হচ্ছে...' : 'Netlify Drop (Instant Live ZIP) ডাউনলোড'}</span>
        </button>
      </div>

      {/* Direct Copy-Paste File Tabs */}
      <div className="bg-white rounded-lg border border-neutral-200 p-5 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-100 pb-3">
          <div>
            <h3 className="font-serif-bn font-bold text-base text-neutral-900 flex items-center gap-1.5">
              <FileCode className="w-4 h-4 text-[#E31E24]" />
              <span>নেটলিফাই ও ডেটাবেজ ফাইল সরাসরি কপি-পেস্ট করুন</span>
            </h3>
            <p className="text-xs text-neutral-500">
              নিচের যে ফাইলটি প্রয়োজন সেটি সিলেক্ট করে এক ক্লিকে কোড কপি করে নেটলিফাই বা গিটহাবে পেস্ট করুন।
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                let textToCopy = '';
                if (activeFileTab === 'netlify_toml') textToCopy = netlifyToml;
                else if (activeFileTab === 'redirects') textToCopy = redirectsRule;
                else if (activeFileTab === 'live_database') textToCopy = liveDbJson;
                else if (activeFileTab === 'schema_sql') textToCopy = supabaseSql;
                else if (activeFileTab === 'instructions') textToCopy = deploymentInstructions;
                else if (activeFileTab === 'env_file') textToCopy = envContent;
                handleCopy(textToCopy, activeFileTab);
              }}
              className="flex items-center gap-1.5 bg-[#E31E24] hover:bg-[#c9171c] text-white text-xs font-bold px-3 py-1.5 rounded transition-colors cursor-pointer shadow-xs"
            >
              {copiedKey === activeFileTab ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copiedKey === activeFileTab ? 'সম্পূর্ণ কোড কপি হয়েছে!' : 'এই ফাইলটি কপি করুন'}</span>
            </button>
          </div>
        </div>

        {/* Tab Selectors */}
        <div className="flex flex-wrap gap-1.5 border-b border-neutral-200 pb-2">
          <button
            onClick={() => setActiveFileTab('netlify_toml')}
            className={`px-3 py-1.5 text-xs font-semibold rounded cursor-pointer transition-colors ${
              activeFileTab === 'netlify_toml'
                ? 'bg-neutral-900 text-white'
                : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
            }`}
          >
            netlify.toml (Drop Ready)
          </button>
          <button
            onClick={() => setActiveFileTab('redirects')}
            className={`px-3 py-1.5 text-xs font-semibold rounded cursor-pointer transition-colors ${
              activeFileTab === 'redirects'
                ? 'bg-neutral-900 text-white'
                : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
            }`}
          >
            _redirects
          </button>
          <button
            onClick={() => setActiveFileTab('live_database')}
            className={`px-3 py-1.5 text-xs font-semibold rounded cursor-pointer transition-colors flex items-center gap-1 ${
              activeFileTab === 'live_database'
                ? 'bg-neutral-900 text-white'
                : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
            }`}
          >
            <span>shottobarta24_live_database.json</span>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
          </button>
          <button
            onClick={() => setActiveFileTab('schema_sql')}
            className={`px-3 py-1.5 text-xs font-semibold rounded cursor-pointer transition-colors ${
              activeFileTab === 'schema_sql'
                ? 'bg-neutral-900 text-white'
                : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
            }`}
          >
            schema.sql (PostgreSQL)
          </button>
          <button
            onClick={() => setActiveFileTab('instructions')}
            className={`px-3 py-1.5 text-xs font-semibold rounded cursor-pointer transition-colors ${
              activeFileTab === 'instructions'
                ? 'bg-neutral-900 text-white'
                : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
            }`}
          >
            NETLIFY_DROP_GUIDE.md
          </button>
          <button
            onClick={() => setActiveFileTab('env_file')}
            className={`px-3 py-1.5 text-xs font-semibold rounded cursor-pointer transition-colors ${
              activeFileTab === 'env_file'
                ? 'bg-neutral-900 text-white'
                : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
            }`}
          >
            .env.example
          </button>
        </div>

        {/* Code Content Display */}
        <div className="relative">
          <pre className="p-4 bg-neutral-950 text-emerald-400 font-mono text-xs rounded-lg overflow-x-auto max-h-[360px] leading-relaxed border border-neutral-800">
            {activeFileTab === 'netlify_toml' && netlifyToml}
            {activeFileTab === 'redirects' && redirectsRule}
            {activeFileTab === 'live_database' && liveDbJson}
            {activeFileTab === 'schema_sql' && supabaseSql}
            {activeFileTab === 'instructions' && deploymentInstructions}
            {activeFileTab === 'env_file' && envContent}
          </pre>
        </div>
      </div>

      {/* 2-Columns: Real Encrypted Backup & Integrity Engine + JSON Tools */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Real Encrypted AES-256 Database Backup & Checksum Engine */}
        <div className="bg-white p-5 rounded-lg border-2 border-[#E31E24]/30 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-neutral-100 pb-2">
            <h3 className="font-bold text-sm text-neutral-900 flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-[#E31E24]" />
              <span>নিরাপদ এনক্রিপ্টেড ব্যাকআপ ও রিস্টোর (AES-256 + Checksum)</span>
            </h3>
            <span className="text-[10px] bg-red-100 text-[#E31E24] font-bold px-2 py-0.5 rounded">
              Admin Only
            </span>
          </div>

          <p className="text-xs text-neutral-600 leading-relaxed">
            সত্যবার্তা২৪-এর সকল সংবাদ, পাঠক মন্তব্য, বিজ্ঞাপন এবং সিস্টেম ডেটার <strong>SHA-256 চেকমার্কযুক্ত ও AES-256 এনক্রিপ্টেড</strong> পূর্ণাঙ্গ ব্যাকআপ প্যাকেজ তৈরি করুন। রিস্টোরের সময় চেকমার্ক যাচাই এবং পূর্বাবস্থার স্বয়ংক্রিয় জরুরি রোলব্যাক স্ন্যাপশট নেওয়া হয়।
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              onClick={handleExportEncryptedBackup}
              disabled={isExportingEncrypted}
              className="flex items-center gap-1.5 bg-[#E31E24] hover:bg-[#c9171c] text-white text-xs font-bold px-4 py-2.5 rounded shadow-xs transition-colors cursor-pointer disabled:opacity-50"
            >
              <DownloadCloud className="w-4 h-4" />
              <span>{isExportingEncrypted ? 'এনক্রিপ্ট হচ্ছে...' : 'এনক্রিপ্টেড ব্যাকআপ (.sbt24) ডাউনলোড'}</span>
            </button>

            <label className="flex items-center gap-1.5 bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-bold px-4 py-2.5 rounded shadow-xs cursor-pointer transition-colors">
              <UploadCloud className="w-4 h-4 text-emerald-400" />
              <span>এনক্রিপ্টেড ব্যাকআপ রিস্টোর</span>
              <input
                type="file"
                accept=".sbt24,.unm24,.json"
                onChange={handleSelectEncryptedRestoreFile}
                className="hidden"
              />
            </label>
          </div>

          {/* Retention & History List */}
          {backupHistory.length > 0 && (
            <div className="pt-3 border-t border-neutral-100">
              <span className="text-[11px] font-bold text-neutral-700 block mb-1.5">
                সাম্প্রতিক ব্যাকআপ হিস্ট্রি (Retention Logs):
              </span>
              <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
                {backupHistory.map((rec, i) => (
                  <div key={i} className="text-[10px] p-2 bg-neutral-50 rounded border border-neutral-200 flex items-center justify-between">
                    <div>
                      <span className="font-mono font-bold text-neutral-800">{rec.filename}</span>
                      <span className="text-neutral-400 block">SHA-256: {rec.checksum}</span>
                    </div>
                    <span className="font-mono text-neutral-500">{rec.size}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Backup Location & Storage Info */}
          <div className="p-3 bg-neutral-50 border border-neutral-200 rounded text-[11px] text-neutral-600 space-y-1">
            <p><strong>• ব্যাকআপ কোথায় রাখা হয়:</strong> ডাউনলোডকৃত এনক্রিপ্টেড <code className="font-mono">.sbt24</code> ফাইলটি আপনার সুরক্ষিত লোকাল ডিভাইসে সংরক্ষিত হয়।</p>
            <p><strong>• জরুরি রোলব্যাক সুরক্ষা:</strong> প্রতিটি রিস্টোর অপারেশনের পূর্বমুহূর্তে সার্ভারের <code className="font-mono">public/uploads/</code> ডিরেক্টরি এবং ব্রাউজারে একটি স্বয়ংক্রিয় সেফটি স্ন্যাপশট সংরক্ষিত হয়।</p>
          </div>
        </div>

        {/* Standard JSON Export & Live Drop */}
        <div className="space-y-6">
          {/* JSON Database Backup */}
          <div className="bg-white p-5 rounded-lg border border-neutral-200 shadow-2xs space-y-4">
            <h3 className="font-bold text-sm text-neutral-900 border-b border-neutral-100 pb-2">
              সাধারণ JSON এক্সপোর্ট ও ইমপোর্ট (Plain JSON)
            </h3>
            <p className="text-xs text-neutral-600 leading-relaxed">
              সরাসরি পঠনযোগ্য JSON আকারে সংবাদ ও ক্যাটাগরির ডেটা ডাউনলোড বা ইমপোর্ট করতে নিচের বোতাম ব্যবহার করুন।
            </p>

            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={handleExportJson}
                className="flex items-center gap-1.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-xs font-bold px-4 py-2 rounded transition-colors cursor-pointer border border-neutral-300"
              >
                <DownloadCloud className="w-4 h-4 text-neutral-700" />
                <span>JSON ডাউনলোড</span>
              </button>

              <label className="flex items-center gap-1.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-xs font-semibold px-4 py-2 rounded border border-neutral-300 cursor-pointer transition-colors">
                <UploadCloud className="w-4 h-4 text-[#E31E24]" />
                <span>JSON ইমপোর্ট</span>
                <input
                  type="file"
                  accept=".json"
                  onChange={handleImportJson}
                  className="hidden"
                />
              </label>
            </div>

            <div className="pt-3 border-t border-neutral-100">
              <button
                onClick={() => {
                  if (confirm('আপনি কি সকল ডেটা মুছে ডিফল্ট ডেমো ডেটায় রিসেট করতে চান?')) {
                    StorageService.resetAllToDefaults();
                    window.location.reload();
                  }
                }}
                className="text-xs text-red-600 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>ডিফল্ট সংবাদ ডেটায় রিসেট করুন</span>
              </button>
            </div>
          </div>

          {/* Quick Netlify Live Drop Instructions */}
          <div className="bg-white p-5 rounded-lg border border-neutral-200 shadow-2xs space-y-3">
            <h3 className="font-bold text-sm text-neutral-900 border-b border-neutral-100 pb-2 flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-[#E31E24]" />
              <span>সরাসরি Netlify Drop-এ লাইভ করার নিয়ম</span>
            </h3>
            <ol className="text-xs text-neutral-600 space-y-2 list-decimal list-inside leading-relaxed">
              <li>
                উপরে থাকা <strong>"Netlify Drop (Instant Live ZIP) ডাউনলোড"</strong> বাটনে ক্লিক করে ফাইলটি নামিয়ে নিন।
              </li>
              <li>
                ব্রাউজারে <a href="https://app.netlify.com/drop" target="_blank" rel="noreferrer" className="text-[#E31E24] font-bold hover:underline inline-flex items-center gap-0.5">app.netlify.com/drop <ExternalLink className="w-3 h-3" /></a> ওপেন করুন।
              </li>
              <li>
                ডাউনলোড করা জিপটি সরাসরি ড্রপ করে ছেড়ে দিন। ২-৩ সেকেন্ডে সাইট লাইভ হয়ে যাবে!
              </li>
            </ol>
          </div>
        </div>
      </div>

      {/* RESTORE CONFIRMATION MODAL WITH SAFETY WARNING */}
      {showRestoreConfirmModal && pendingRestorePayload && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-xl max-w-lg w-full overflow-hidden shadow-2xl border border-neutral-300">
            <div className="p-4 bg-red-600 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5" />
                <h3 className="font-bold text-base">ডেটাবেজ রিস্টোর নিশ্চিতকরণ (Warning)</h3>
              </div>
              <button
                onClick={() => {
                  setShowRestoreConfirmModal(false);
                  setPendingRestorePayload(null);
                }}
                className="text-white hover:text-white/80 p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs text-neutral-700">
              <div className="p-3 bg-red-50 border border-red-200 rounded text-red-900 space-y-1">
                <p className="font-bold">সতর্কবার্তা:</p>
                <p>
                  এনক্রিপ্টেড ব্যাকআপ রিস্টোর করলে বর্তমানের সকল সংবাদ, ক্যাটাগরি এবং সেটিংস ব্যাকআপ ফাইলের ডেটা দ্বারা প্রতিস্থাপিত হবে।
                </p>
              </div>

              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded text-emerald-900 space-y-1">
                <p className="font-bold flex items-center gap-1">
                  <Shield className="w-3.5 h-3.5 text-emerald-600" />
                  <span>স্বয়ংক্রিয় রোলব্যাক নিরাপত্তা (Automated Safety Snapshot):</span>
                </p>
                <p>
                  আপনার বর্তমান ডেটার একটি জরুরি সেফটি স্ন্যাপশট স্বয়ংক্রিয়ভাবে <code className="font-mono bg-white px-1">public/uploads/pre-restore-emergency-snapshot.json</code> এবং ব্রাউজারে সংরক্ষণ করা হচ্ছে, যাতে কোনো ভুল হলে যেকোনো সময় আগের অবস্থায় ফেরা যায়।
                </p>
              </div>

              <div className="border border-neutral-200 p-3 rounded bg-neutral-50 space-y-1">
                <p><strong>ফাইল ভার্সন:</strong> {pendingRestorePayload.system || 'SHOTTOBARTA24'}</p>
                <p><strong>ব্যাকআপের তারিখ:</strong> {pendingRestorePayload.timestamp || 'অজানা'}</p>
                <p><strong>এনক্রিপশন:</strong> {pendingRestorePayload.algorithm || 'AES-256'}</p>
                <p className="truncate"><strong>SHA-256 Checksum:</strong> {pendingRestorePayload.checksum}</p>
              </div>

              <label className="flex items-start gap-2 pt-2 cursor-pointer font-medium text-neutral-800">
                <input
                  type="checkbox"
                  checked={confirmCheckbox}
                  onChange={(e) => setConfirmCheckbox(e.target.checked)}
                  className="mt-0.5 rounded text-[#E31E24] focus:ring-[#E31E24]"
                />
                <span>
                  আমি বুঝেছি এবং বর্তমান ডেটা প্রতিস্থাপন করে এই ব্যাকআপটি রিস্টোর করার অনুমতি প্রদান করছি।
                </span>
              </label>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowRestoreConfirmModal(false);
                    setPendingRestorePayload(null);
                  }}
                  className="px-4 py-2 text-xs font-semibold text-neutral-600 hover:bg-neutral-100 rounded cursor-pointer"
                >
                  বাতিল করুন
                </button>
                <button
                  type="button"
                  disabled={!confirmCheckbox || isRestoringEncrypted}
                  onClick={handleExecuteRestore}
                  className="bg-[#E31E24] hover:bg-[#c9171c] disabled:opacity-40 text-white text-xs font-bold px-5 py-2 rounded shadow-xs cursor-pointer transition-colors"
                >
                  {isRestoringEncrypted ? 'যাচাই ও রিস্টোর হচ্ছে...' : 'রিস্টোর নিশ্চিত করুন'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
