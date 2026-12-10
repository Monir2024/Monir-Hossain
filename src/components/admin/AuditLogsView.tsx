import React, { useState } from 'react';
import { AuditLog } from '../../types/news';
import { formatRelativeTime } from '../../utils/bengaliDate';
import { ShieldAlert, Search, ShieldCheck } from 'lucide-react';

interface AuditLogsViewProps {
  logs: AuditLog[];
}

export const AuditLogsView: React.FC<AuditLogsViewProps> = ({ logs }) => {
  const [search, setSearch] = useState('');

  const filteredLogs = logs.filter((log) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      log.userName.toLowerCase().includes(q) ||
      log.action.toLowerCase().includes(q) ||
      log.details.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-lg border border-neutral-200">
        <div className="flex items-center gap-2 text-indigo-600">
          <ShieldAlert className="w-5 h-5" />
          <h2 className="font-serif-bn text-xl md:text-2xl font-bold text-neutral-900">
            নিরাপত্তা ও অডিট লগ (Security & Audit Trail)
          </h2>
        </div>
        <p className="text-xs text-neutral-500 mt-1">
          অ্যাডমিন প্যানেলে সম্পাদিত প্রতিটি সংবাদ প্রকাশ, সম্পাদনা, মুছে ফেলা বা সেটিংস পরিবর্তনের বিস্তারিত লগ।
        </p>
      </div>

      <div className="bg-white p-4 rounded-lg border border-neutral-200 flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            placeholder="ইউজার বা কার্যকলাপ অনুসন্ধান করুন..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
          />
        </div>
        <span className="text-xs text-neutral-500 font-medium">
          মোট রেকর্ড: <strong>{filteredLogs.length}</strong>
        </span>
      </div>

      <div className="bg-white rounded-lg border border-neutral-200 overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-neutral-600">
            <thead className="bg-neutral-50 text-[11px] font-bold uppercase text-neutral-700 border-b border-neutral-200">
              <tr>
                <th className="py-2.5 px-4">সময়কাল</th>
                <th className="py-2.5 px-3">ব্যবহারকারী</th>
                <th className="py-2.5 px-3">ভূমিকা (Role)</th>
                <th className="py-2.5 px-3">কার্যকলাপ (Action)</th>
                <th className="py-2.5 px-4">বিস্তারিত তথ্য</th>
                <th className="py-2.5 px-3">আইপি ঠিকানা</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 font-medium">
              {filteredLogs.map((log) => (
                <tr key={log.id} className="hover:bg-neutral-50">
                  <td className="py-2.5 px-4 whitespace-nowrap text-neutral-400 text-[11px]">
                    {formatRelativeTime(log.timestamp)}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap font-bold text-neutral-900">
                    {log.userName}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <span className="bg-neutral-100 text-neutral-800 text-[10px] font-bold px-2 py-0.5 rounded uppercase font-mono">
                      {log.userRole}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap font-semibold text-neutral-800">
                    {log.action}
                  </td>
                  <td className="py-2.5 px-4 text-neutral-700 text-xs">
                    {log.details}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap font-mono text-[11px] text-neutral-400">
                    {log.ip}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
