'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';

interface Batch {
  batch_id: string;
  count: number;
  created_at: string;
}

interface PreviewRow {
  batch_id: string;
  business_division: string | null;
  implementation_dept: string | null;
  contract_name: string | null;
  contract_amount: string | null;
  project_investment_amount: string | null;
  service_content: string | null;
  project_category: string | null;
  project_region: string | null;
  project_county: string | null;
  client_unit: string | null;
}

export default function AdminPage() {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<PreviewRow[] | null>(null);
  const [previewTotal, setPreviewTotal] = useState(0);
  const [previewBatchId, setPreviewBatchId] = useState('');
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [deletingBatch, setDeletingBatch] = useState<string | null>(null);
  const [headerMapping, setHeaderMapping] = useState<Record<string, string>>({});
  const [unmatchedFields, setUnmatchedFields] = useState<string[]>([]);

  const fetchBatches = useCallback(async () => {
    try {
      const res = await fetch('/api/records/batches');
      const json = await res.json();
      if (json.success) {
        setBatches(json.data);
      }
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBatches();
  }, [fetchBatches]);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setPendingFile(file);
    setMessage(null);
    setPreview(null);
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('mode', 'preview');

      const res = await fetch('/api/records/upload', { method: 'POST', body: formData });
      const json = await res.json();

      if (json.success) {
        setPreview(json.data.preview);
        setPreviewTotal(json.data.total);
        setPreviewBatchId(json.data.batch_id);
        setHeaderMapping(json.data.header_mapping ?? {});
        setUnmatchedFields(json.data.unmatched_fields ?? []);
      } else {
        setMessage({ type: 'error', text: json.error || '解析失败' });
        setPendingFile(null);
      }
    } catch {
      setMessage({ type: 'error', text: '文件解析失败' });
      setPendingFile(null);
    } finally {
      setUploading(false);
    }

    e.target.value = '';
  };

  const handleConfirmUpload = async () => {
    if (!pendingFile) return;
    setUploading(true);
    setMessage(null);

    try {
      const formData = new FormData();
      formData.append('file', pendingFile);
      formData.append('mode', 'import');

      const res = await fetch('/api/records/upload', { method: 'POST', body: formData });
      const json = await res.json();

      if (json.success) {
        const unmapped = json.data.unmatched_fields ?? [];
        const unmappedMsg = unmapped.length > 0
          ? `，未识别字段：${unmapped.join('、')}`
          : '';
        setMessage({ type: 'success', text: `成功导入 ${json.data.imported} 条数据${unmappedMsg}` });
        setPreview(null);
        setPendingFile(null);
        setHeaderMapping({});
        setUnmatchedFields([]);
        fetchBatches();
      } else {
        setMessage({ type: 'error', text: json.error || '导入失败' });
      }
    } catch {
      setMessage({ type: 'error', text: '导入失败' });
    } finally {
      setUploading(false);
    }
  };

  const handleCancelPreview = () => {
    setPreview(null);
    setPendingFile(null);
    setMessage(null);
    setHeaderMapping({});
    setUnmatchedFields([]);
  };

  const handleDeleteBatch = async (batchId: string) => {
    if (!confirm('确定要删除该批次的所有数据吗？此操作不可撤销。')) return;

    setDeletingBatch(batchId);
    try {
      const res = await fetch(`/api/records/batches/${batchId}`, { method: 'DELETE' });
      const json = await res.json();

      if (json.success) {
        setMessage({ type: 'success', text: `已删除 ${json.data.deleted} 条数据` });
        fetchBatches();
      } else {
        setMessage({ type: 'error', text: json.error || '删除失败' });
      }
    } catch {
      setMessage({ type: 'error', text: '删除失败' });
    } finally {
      setDeletingBatch(null);
    }
  };

  const fieldLabels: Record<string, string> = {
    implementation_dept: '实施部门',
    contract_name: '合同名称',
    contract_amount: '合同金额',
    project_investment_amount: '项目投资金额',
    service_content: '服务内容',
    project_category: '项目类别',
    project_region: '项目所在地区',
    project_county: '项目所在县区',
    client_unit: '委托单位',
  };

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
            <h1 className="text-lg font-semibold text-slate-800">数据管理</h1>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        {message && (
          <div className={`px-4 py-3 rounded-md text-sm ${message.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
            {message.text}
          </div>
        )}

        {/* Upload Section */}
        <section className="bg-white rounded-lg border border-gray-200 p-6">
          <h2 className="text-base font-medium text-slate-800 mb-4">上传数据</h2>
          <p className="text-sm text-gray-500 mb-4">
            支持 .xlsx / .xls 格式，表头需包含：实施部门、合同名称、合同金额、项目投资金额、服务内容、项目所在地区、项目所在县区、委托单位
          </p>

          {!preview ? (
            <label className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-md text-sm font-medium cursor-pointer transition-colors ${uploading ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-slate-800 text-white hover:bg-slate-700'}`}>
              {uploading ? (
                <>
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  解析中...
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                  </svg>
                  选择 Excel 文件
                </>
              )}
              <input
                type="file"
                accept=".xlsx,.xls"
                onChange={handleFileSelect}
                className="hidden"
                disabled={uploading}
              />
            </label>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-600">
                  共解析 <span className="font-medium text-slate-800">{previewTotal}</span> 条数据，预览前 {preview.length} 条：
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={handleCancelPreview}
                    className="px-3 py-1.5 text-sm text-gray-600 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors"
                    disabled={uploading}
                  >
                    取消
                  </button>
                  <button
                    onClick={handleConfirmUpload}
                    className="px-3 py-1.5 text-sm text-white bg-sky-500 rounded-md hover:bg-sky-600 transition-colors disabled:opacity-50"
                    disabled={uploading}
                  >
                    {uploading ? '导入中...' : '确认导入'}
                  </button>
                </div>
              </div>

              {/* 字段映射信息 */}
              <div className="flex flex-wrap gap-2 text-xs">
                {Object.entries(fieldLabels).map(([key, label]) => {
                  const matched = headerMapping[key];
                  const isUnmatched = unmatchedFields.includes(key);
                  return (
                    <span
                      key={key}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded ${
                        isUnmatched
                          ? 'bg-red-50 text-red-600 border border-red-200'
                          : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      }`}
                    >
                      {label}
                      {isUnmatched ? (
                        <span className="font-medium">未识别</span>
                      ) : (
                        <span className="font-medium">&larr; {matched}</span>
                      )}
                    </span>
                  );
                })}
              </div>
              {unmatchedFields.length > 0 && (
                <p className="text-xs text-red-500">
                  提示：标记为"未识别"的字段在 Excel 中未找到对应表头，请确认表头名称是否正确。
                </p>
              )}

              <div className="overflow-x-auto border border-gray-200 rounded-md">
                <table className="min-w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      {Object.values(fieldLabels).map((label) => (
                        <th key={label} className="px-3 py-2 text-left text-xs font-medium text-gray-500 whitespace-nowrap">
                          {label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {preview.map((row, idx) => (
                      <tr key={idx} className="hover:bg-gray-50">
                        {Object.keys(fieldLabels).map((key) => (
                          <td key={key} className="px-3 py-2 text-gray-700 whitespace-nowrap max-w-[200px] truncate">
                            {row[key as keyof PreviewRow] ?? '-'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>

        {/* Batch List */}
        <section className="bg-white rounded-lg border border-gray-200 p-6">
          <h2 className="text-base font-medium text-slate-800 mb-4">已导入批次</h2>

          {loading ? (
            <div className="flex items-center justify-center py-8">
              <svg className="w-5 h-5 animate-spin text-gray-400" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            </div>
          ) : batches.length === 0 ? (
            <div className="text-center py-8 text-gray-400 text-sm">暂无导入数据</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="border-b border-gray-200">
                  <tr>
                    <th className="px-3 py-2.5 text-left text-xs font-medium text-gray-500">批次ID</th>
                    <th className="px-3 py-2.5 text-left text-xs font-medium text-gray-500">数据条数</th>
                    <th className="px-3 py-2.5 text-left text-xs font-medium text-gray-500">导入时间</th>
                    <th className="px-3 py-2.5 text-right text-xs font-medium text-gray-500">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {batches.map((batch) => (
                    <tr key={batch.batch_id} className="hover:bg-gray-50">
                      <td className="px-3 py-2.5 text-gray-700 font-mono text-xs">{batch.batch_id.slice(0, 8)}...</td>
                      <td className="px-3 py-2.5 text-gray-700">{batch.count}</td>
                      <td className="px-3 py-2.5 text-gray-500 text-xs">
                        {new Date(batch.created_at).toLocaleString('zh-CN')}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <button
                          onClick={() => handleDeleteBatch(batch.batch_id)}
                          className="text-red-500 hover:text-red-600 text-xs font-medium transition-colors disabled:opacity-50"
                          disabled={deletingBatch === batch.batch_id}
                        >
                          {deletingBatch === batch.batch_id ? '删除中...' : '删除'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
