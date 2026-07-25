'use client';

import Link from 'next/link';
import { useState } from 'react';

export default function HomePage() {
  const [adminPassword, setAdminPassword] = useState('');
  const [showPasswordInput, setShowPasswordInput] = useState(false);
  const [passwordError, setPasswordError] = useState('');

  const ADMIN_PASSWORD = 'admin123';

  const handleAdminClick = (e: React.MouseEvent) => {
    if (showPasswordInput) return;
    e.preventDefault();
    setShowPasswordInput(true);
    setPasswordError('');
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (adminPassword === ADMIN_PASSWORD) {
      window.location.href = '/admin';
    } else {
      setPasswordError('密码错误，请重试');
      setAdminPassword('');
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4">
      <div className="text-center mb-12">
        <div className="w-16 h-16 bg-slate-800 rounded-xl flex items-center justify-center mx-auto mb-6">
          <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        </div>
        <h1 className="text-3xl font-semibold text-slate-800 mb-2">企业业绩查询系统</h1>
        <p className="text-gray-500 text-sm">数据查询与管理平台</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-lg">
        <Link
          href="/query"
          className="group flex flex-col items-center gap-3 p-6 bg-white rounded-lg border border-gray-200 shadow-sm hover:shadow-md hover:border-sky-300 transition-all duration-200"
        >
          <div className="w-12 h-12 bg-sky-50 rounded-lg flex items-center justify-center group-hover:bg-sky-100 transition-colors">
            <svg className="w-6 h-6 text-sky-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <div className="text-center">
            <h2 className="text-base font-medium text-slate-800">数据查询</h2>
            <p className="text-xs text-gray-500 mt-1">多维度筛选查询业绩数据</p>
          </div>
        </Link>

        <div className="relative">
          <button
            onClick={handleAdminClick}
            className="group flex flex-col items-center gap-3 p-6 bg-white rounded-lg border border-gray-200 shadow-sm hover:shadow-md hover:border-sky-300 transition-all duration-200 w-full"
          >
            <div className="w-12 h-12 bg-slate-50 rounded-lg flex items-center justify-center group-hover:bg-slate-100 transition-colors">
              <svg className="w-6 h-6 text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
            </div>
            <div className="text-center">
              <h2 className="text-base font-medium text-slate-800">数据管理</h2>
              <p className="text-xs text-gray-500 mt-1">上传Excel数据与管理批次</p>
            </div>
          </button>

          {showPasswordInput && (
            <div className="absolute inset-0 bg-white rounded-lg border border-sky-300 shadow-md flex flex-col items-center justify-center p-4 z-10">
              <form onSubmit={handlePasswordSubmit} className="w-full">
                <p className="text-sm text-slate-700 font-medium mb-3 text-center">请输入管理密码</p>
                <input
                  type="password"
                  value={adminPassword}
                  onChange={(e) => { setAdminPassword(e.target.value); setPasswordError(''); }}
                  placeholder="输入密码"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent mb-2"
                  autoFocus
                />
                {passwordError && (
                  <p className="text-red-500 text-xs mb-2">{passwordError}</p>
                )}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => { setShowPasswordInput(false); setAdminPassword(''); setPasswordError(''); }}
                    className="flex-1 px-3 py-2 text-sm text-gray-600 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors"
                  >
                    取消
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-3 py-2 text-sm text-white bg-slate-800 rounded-md hover:bg-slate-700 transition-colors"
                  >
                    确认
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>

      <p className="text-xs text-gray-400 mt-8">仅限企业内部使用</p>
    </div>
  );
}
