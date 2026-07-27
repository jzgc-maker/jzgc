'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import {
  regionCountyMap,
  allRegions,
  allCounties,
  DEPARTMENT_OPTIONS,
  INVESTMENT_RANGE_OPTIONS,
  SERVICE_CATEGORY_OPTIONS,
} from '@/lib/constants';

interface Record {
  id: number;
  batch_id: string;
  business_division: string | null;
  implementation_dept: string | null;
  contract_name: string | null;
  project_investment_amount: string | null;
  service_content: string | null;
  service_category: string | null;
  project_region: string | null;
  project_county: string | null;
  client_unit: string | null;
  created_at: string;
}

interface QueryResult {
  records: Record[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

const PAGE_SIZE = 20;

export default function QueryPage() {
  const [selectedFilters, setSelectedFilters] = useState({
    project_region: '',
    project_county: '',
    implementation_dept: '',
    investment_range: '',
    service_category: '',
    service_keyword: '',
  });

  const [result, setResult] = useState<QueryResult | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);

  // 级联：根据选中的地区计算县区选项
  const countyOptions = useMemo(() => {
    if (selectedFilters.project_region && regionCountyMap[selectedFilters.project_region]) {
      return regionCountyMap[selectedFilters.project_region];
    }
    return allCounties;
  }, [selectedFilters.project_region]);

  useEffect(() => {
    setReady(true);
  }, []);

  const fetchRecords = useCallback(async (page: number, currentFilters: typeof selectedFilters) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (currentFilters.project_region) params.set('project_region', currentFilters.project_region);
      if (currentFilters.project_county) params.set('project_county', currentFilters.project_county);
      if (currentFilters.implementation_dept) params.set('implementation_dept', currentFilters.implementation_dept);
      if (currentFilters.service_category) params.set('service_category', currentFilters.service_category);
      if (currentFilters.service_keyword) params.set('service_keyword', currentFilters.service_keyword);
      if (currentFilters.investment_range) {
        const range = INVESTMENT_RANGE_OPTIONS[parseInt(currentFilters.investment_range, 10)];
        if (range) {
          params.set('investment_min', String(range.min));
          if (range.max !== null) params.set('investment_max', String(range.max));
        }
      }
      params.set('page', String(page));
      params.set('page_size', String(PAGE_SIZE));

      const res = await fetch(`/api/records?${params.toString()}`);
      const json = await res.json();
      if (json.success) {
        setResult(json.data);
      }
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, []);

  const handleSearch = () => {
    setCurrentPage(1);
    fetchRecords(1, selectedFilters);
  };

  const handleReset = () => {
    setSelectedFilters({
      project_region: '',
      project_county: '',
      implementation_dept: '',
      investment_range: '',
      service_category: '',
      service_keyword: '',
    });
    setCurrentPage(1);
    setResult(null);
  };

  const hasActiveFilter = Object.entries(selectedFilters).some(
    ([key, value]) => key !== 'service_keyword' && value !== ''
  ) || selectedFilters.service_keyword.trim() !== '';

  const [downloading, setDownloading] = useState(false);

  const handleDownload = async () => {
    if (!hasActiveFilter) return;
    setDownloading(true);
    try {
      const params = new URLSearchParams();
      if (selectedFilters.project_region) params.set('project_region', selectedFilters.project_region);
      if (selectedFilters.project_county) params.set('project_county', selectedFilters.project_county);
      if (selectedFilters.implementation_dept) params.set('implementation_dept', selectedFilters.implementation_dept);
      if (selectedFilters.service_category) params.set('service_category', selectedFilters.service_category);
      if (selectedFilters.service_keyword.trim()) params.set('service_keyword', selectedFilters.service_keyword.trim());
      if (selectedFilters.investment_range) {
        const range = INVESTMENT_RANGE_OPTIONS[parseInt(selectedFilters.investment_range, 10)];
        if (range) {
          params.set('investment_min', String(range.min));
          if (range.max !== null) params.set('investment_max', String(range.max));
        }
      }
      const res = await fetch(`/api/records/download?${params.toString()}`);
      if (!res.ok) {
        const err = await res.json();
        alert(err.error || '下载失败');
        return;
      }
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `业绩数据_${new Date().toISOString().slice(0, 10)}.xlsx`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch {
      alert('下载失败，请重试');
    } finally {
      setDownloading(false);
    }
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    fetchRecords(page, selectedFilters);
  };

  // 级联更新：切换地区时重置县区
  const handleRegionChange = (value: string) => {
    setSelectedFilters((prev) => ({
      ...prev,
      project_region: value,
      project_county: '',
    }));
  };

  const updateFilter = (key: string, value: string) => {
    setSelectedFilters((prev) => ({ ...prev, [key]: value }));
  };

  const formatAmount = (value: string | null) => {
    if (!value) return '-';
    const num = parseFloat(value);
    if (isNaN(num)) return value;
    return num.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const selectClass =
    'w-full px-3 py-2 border border-gray-300 rounded-md text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent appearance-none';

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/" className="text-gray-500 hover:text-gray-700 transition-colors">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </Link>
            <h1 className="text-lg font-semibold text-slate-800">业绩数据查询</h1>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        {/* Filters */}
        <section className="bg-white rounded-lg border border-gray-200 p-4 sm:p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* 项目所在地区 */}
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">项目所在地区</label>
              <select
                value={selectedFilters.project_region}
                onChange={(e) => handleRegionChange(e.target.value)}
                className={selectClass}
              >
                <option value="">全部</option>
                {allRegions.map((v) => (
                  <option key={v} value={v}>{v}</option>
                ))}
              </select>
            </div>

            {/* 项目所在县区（级联） */}
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">
                项目所在县区
                {selectedFilters.project_region && (
                  <span className="text-sky-500 ml-1">({selectedFilters.project_region})</span>
                )}
              </label>
              <select
                value={selectedFilters.project_county}
                onChange={(e) => updateFilter('project_county', e.target.value)}
                className={selectClass}
              >
                <option value="">全部</option>
                {countyOptions.map((v) => (
                  <option key={v} value={v}>{v}</option>
                ))}
              </select>
            </div>

            {/* 委托单位 */}
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">实施部门</label>
              <select
                value={selectedFilters.implementation_dept}
                onChange={(e) => updateFilter('implementation_dept', e.target.value)}
                className={selectClass}
              >
                <option value="">全部</option>
                {DEPARTMENT_OPTIONS.map((v) => (
                  <option key={v} value={v}>{v}</option>
                ))}
              </select>
            </div>

            {/* 投资金额 */}
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">投资金额</label>
              <select
                value={selectedFilters.investment_range}
                onChange={(e) => updateFilter('investment_range', e.target.value)}
                className={selectClass}
              >
                <option value="">全部</option>
                {INVESTMENT_RANGE_OPTIONS.map((v, i) => (
                  <option key={v.label} value={String(i)}>{v.label}</option>
                ))}
              </select>
            </div>

            {/* 服务类别 */}
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">服务类别</label>
              <select
                value={selectedFilters.service_category}
                onChange={(e) => updateFilter('service_category', e.target.value)}
                className={selectClass}
              >
                <option value="">全部</option>
                {SERVICE_CATEGORY_OPTIONS.map((v) => (
                  <option key={v} value={v}>{v}</option>
                ))}
              </select>
            </div>

            {/* 服务内容关键词 */}
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">服务内容（关键词）</label>
              <input
                type="text"
                value={selectedFilters.service_keyword}
                onChange={(e) => updateFilter('service_keyword', e.target.value)}
                placeholder="输入关键词搜索"
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent"
              />
            </div>
          </div>

          <div className="flex gap-2 mt-4 pt-4 border-t border-gray-100">
            <button
              onClick={handleSearch}
              className="px-4 py-2 text-sm text-white bg-sky-500 rounded-md hover:bg-sky-600 transition-colors disabled:opacity-50"
              disabled={loading}
            >
              {loading ? '查询中...' : '查询'}
            </button>
            <button
              onClick={handleReset}
              className="px-4 py-2 text-sm text-gray-600 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors"
            >
              重置
            </button>
            <button
              onClick={handleDownload}
              disabled={!hasActiveFilter || downloading}
              className="ml-auto px-4 py-2 text-sm text-white bg-emerald-500 rounded-md hover:bg-emerald-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              title={hasActiveFilter ? '导出当前筛选结果为Excel' : '请先设置筛选条件'}
            >
              {downloading ? '导出中...' : '下载结果'}
            </button>
          </div>
        </section>

        {/* Results */}
        <section className="bg-white rounded-lg border border-gray-200 relative">
          {result && (
            <div className="px-4 sm:px-6 py-3 border-b border-gray-100 flex items-center justify-between">
              <p className="text-sm text-gray-500">
                共 <span className="font-medium text-slate-800">{result.total}</span> 条结果
              </p>
              <p className="text-xs text-gray-400">
                第 {result.page} / {result.total_pages || 1} 页
              </p>
            </div>
          )}

          {!ready ? (
            <div className="flex items-center justify-center py-16">
              <svg className="w-5 h-5 animate-spin text-gray-400" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            </div>
          ) : !result ? (
            <div className="flex flex-col items-center justify-center py-16 text-gray-400">
              <svg className="w-10 h-10 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <p className="text-sm">设置筛选条件后点击查询</p>
            </div>
          ) : result.records.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-gray-400">
              <svg className="w-10 h-10 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
              </svg>
              <p className="text-sm">未找到匹配的数据</p>
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden lg:block overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-3 py-2.5 text-center text-xs font-medium text-gray-500 whitespace-nowrap w-12">序号</th>
                      <th className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 whitespace-nowrap">实施部门</th>
                      <th className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 whitespace-nowrap">合同名称</th>
                      <th className="px-3 py-2.5 text-right text-xs font-medium text-gray-500 whitespace-nowrap">项目投资金额</th>
                      <th className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 whitespace-nowrap">服务内容</th>
                      <th className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 whitespace-nowrap">服务类别</th>
                      <th className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 whitespace-nowrap">项目所在地区</th>
                      <th className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 whitespace-nowrap">项目所在县区</th>
                      <th className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 whitespace-nowrap">委托单位</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {result.records.map((record, index) => (
                      <tr key={record.id} className="hover:bg-gray-50">
                        <td className="px-3 py-2.5 text-gray-500 text-center tabular-nums">{(result.page - 1) * result.page_size + index + 1}</td>
                        <td className="px-3 py-2.5 text-gray-700 whitespace-nowrap">{record.implementation_dept ?? '-'}</td>
                        <td className="px-3 py-2.5 text-gray-700 whitespace-nowrap max-w-[200px] truncate" title={record.contract_name ?? ''}>{record.contract_name ?? '-'}</td>
                        <td className="px-3 py-2.5 text-gray-700 text-right whitespace-nowrap tabular-nums">{formatAmount(record.project_investment_amount)}</td>
                        <td className="px-3 py-2.5 text-gray-700 whitespace-nowrap max-w-[200px] truncate" title={record.service_content ?? ''}>{record.service_content ?? '-'}</td>
                        <td className="px-3 py-2.5 text-gray-700 whitespace-nowrap">{record.service_category ?? '-'}</td>
                        <td className="px-3 py-2.5 text-gray-700 whitespace-nowrap">{record.project_region ?? '-'}</td>
                        <td className="px-3 py-2.5 text-gray-700 whitespace-nowrap">{record.project_county ?? '-'}</td>
                        <td className="px-3 py-2.5 text-gray-700 whitespace-nowrap max-w-[150px] truncate" title={record.client_unit ?? ''}>{record.client_unit ?? '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards */}
              <div className="lg:hidden divide-y divide-gray-100">
                {result.records.map((record, index) => (
                  <div key={record.id} className="p-4 space-y-2">
                    <div className="flex justify-between items-start">
                      <h3 className="text-sm font-medium text-slate-800 line-clamp-2 flex-1 mr-2">
                        <span className="text-gray-400 tabular-nums mr-1.5">{(result.page - 1) * result.page_size + index + 1}.</span>
                        {record.contract_name ?? '未命名合同'}
                      </h3>
                      <span className="text-xs text-gray-400 whitespace-nowrap">项目投资金额（万元）</span>
                      <span className="text-sm font-medium text-sky-600 whitespace-nowrap tabular-nums">
                        {formatAmount(record.project_investment_amount)}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                      <div>
                        <span className="text-gray-400">实施部门</span>
                        <p className="text-gray-700 truncate">{record.implementation_dept ?? '-'}</p>
                      </div>
                      <div>
                        <span className="text-gray-400">地区</span>
                        <p className="text-gray-700 truncate">{record.project_region ?? '-'} {record.project_county ?? ''}</p>
                      </div>
                      <div>
                        <span className="text-gray-400">委托单位</span>
                        <p className="text-gray-700 truncate">{record.client_unit ?? '-'}</p>
                      </div>
                    </div>
                    {record.service_content && (
                      <div className="text-xs">
                        <span className="text-gray-400">服务内容</span>
                        <p className="text-gray-600 line-clamp-2">{record.service_content}</p>
                      </div>
                    )}
                    {record.service_category && (
                      <div className="text-xs">
                        <span className="text-gray-400">服务类别</span>
                        <p className="text-gray-600">{record.service_category}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Pagination */}
              {result.total_pages > 1 && (
                <div className="px-4 sm:px-6 py-3 border-t border-gray-100 flex items-center justify-between">
                  <button
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage <= 1}
                    className="px-3 py-1.5 text-sm text-gray-600 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    上一页
                  </button>
                  <div className="flex gap-1">
                    {Array.from({ length: Math.min(result.total_pages, 5) }, (_, i) => {
                      let pageNum: number;
                      if (result.total_pages <= 5) {
                        pageNum = i + 1;
                      } else if (currentPage <= 3) {
                        pageNum = i + 1;
                      } else if (currentPage >= result.total_pages - 2) {
                        pageNum = result.total_pages - 4 + i;
                      } else {
                        pageNum = currentPage - 2 + i;
                      }
                      return (
                        <button
                          key={pageNum}
                          onClick={() => handlePageChange(pageNum)}
                          className={`w-8 h-8 text-sm rounded-md transition-colors ${
                            pageNum === currentPage
                              ? 'bg-sky-500 text-white'
                              : 'text-gray-600 hover:bg-gray-100'
                          }`}
                        >
                          {pageNum}
                        </button>
                      );
                    })}
                  </div>
                  <button
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage >= result.total_pages}
                    className="px-3 py-1.5 text-sm text-gray-600 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    下一页
                  </button>
                </div>
              )}
            </>
          )}

          {loading && (
            <div className="absolute inset-0 bg-white/60 flex items-center justify-center rounded-lg">
              <svg className="w-5 h-5 animate-spin text-gray-400" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
