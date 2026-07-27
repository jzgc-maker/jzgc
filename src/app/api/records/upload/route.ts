import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';
import * as XLSX from 'xlsx';
import { randomUUID } from 'crypto';

// 字段映射：数据库字段 -> 可能的 Excel 表头名称（按优先级排列）
const FIELD_HEADER_MAP: Record<string, string[]> = {
  business_division: ['事业部'],
  implementation_dept: ['实施部门', '部门'],
  contract_name: ['合同名称', '项目名称', '合同名'],
  contract_amount: ['合同金额'],
  project_investment_amount: ['项目投资金额', '投资金额', '项目投资', '项目金额'],
  service_content: ['服务内容', '服务类型', '服务范围'],
  service_category: ['服务类别', '项目类别', '业务类别', '项目分类'],
  project_region: ['项目所在地区', '所在地区', '地区', '地市'],
  project_county: ['项目所在县区', '所在县区', '县区', '区县'],
  client_unit: ['委托单位', '建设单位', '业主单位', '甲方'],
};

function buildHeaderMapping(actualHeaders: string[]): Record<string, string> {
  const mapping: Record<string, string> = {};
  const usedHeaders = new Set<string>();

  for (const [dbField, possibleNames] of Object.entries(FIELD_HEADER_MAP)) {
    for (const name of possibleNames) {
      // 精确匹配
      const exactMatch = actualHeaders.find(
        (h) => h.trim() === name && !usedHeaders.has(h)
      );
      if (exactMatch) {
        mapping[dbField] = exactMatch;
        usedHeaders.add(exactMatch);
        break;
      }
    }
    // 如果精确匹配失败，尝试包含匹配
    if (!mapping[dbField]) {
      for (const name of possibleNames) {
        const fuzzyMatch = actualHeaders.find(
          (h) => h.trim().includes(name) && !usedHeaders.has(h)
        );
        if (fuzzyMatch) {
          mapping[dbField] = fuzzyMatch;
          usedHeaders.add(fuzzyMatch);
          break;
        }
      }
    }
  }

  return mapping;
}

function parseAmount(value: string | number | undefined | null): string | null {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value === 'number') return value.toFixed(2);
  const cleaned = String(value).replace(/[,，￥¥\s]/g, '');
  const num = parseFloat(cleaned);
  return isNaN(num) ? null : num.toFixed(2);
}

function getCellValue(row: Record<string, unknown>, headerMapping: Record<string, string>, field: string): string {
  const headerName = headerMapping[field];
  if (!headerName) return '';
  const val = row[headerName];
  if (val === undefined || val === null) return '';
  return String(val).trim();
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: '请上传文件' }, { status: 400 });
    }

    const allowedTypes = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
    ];
    if (!allowedTypes.includes(file.type) && !file.name.match(/\.(xlsx|xls)$/i)) {
      return NextResponse.json({ error: '仅支持 .xlsx 和 .xls 格式' }, { status: 400 });
    }

    // 文件大小限制：10MB
    const MAX_FILE_SIZE = 10 * 1024 * 1024;
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: `文件过大（${(file.size / 1024 / 1024).toFixed(1)}MB），请上传 10MB 以内的文件。如有大量数据，请分批上传。` },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    if (!sheetName) {
      return NextResponse.json({ error: 'Excel 文件中没有工作表' }, { status: 400 });
    }

    const sheet = workbook.Sheets[sheetName];
    const rawRows: Record<string, unknown>[] = XLSX.utils.sheet_to_json(sheet, { defval: '' });

    if (rawRows.length === 0) {
      return NextResponse.json({ error: 'Excel 文件中没有数据' }, { status: 400 });
    }

    // 行数限制：单次最多 5000 行
    const MAX_ROWS = 5000;
    if (rawRows.length > MAX_ROWS) {
      return NextResponse.json(
        { error: `数据行数过多（${rawRows.length}行），单次最多支持 ${MAX_ROWS} 行。请分批上传。` },
        { status: 400 }
      );
    }

    // 获取实际表头并建立映射
    const actualHeaders = Object.keys(rawRows[0]);
    const headerMapping = buildHeaderMapping(actualHeaders);

    // 找出未匹配到的字段（用于返回给前端提示）
    const unmatchedFields = Object.keys(FIELD_HEADER_MAP).filter(
      (field) => !headerMapping[field]
    );

    const batchId = randomUUID();
    const records = rawRows.map((row) => ({
      batch_id: batchId,
      business_division: getCellValue(row, headerMapping, 'business_division') || null,
      implementation_dept: getCellValue(row, headerMapping, 'implementation_dept') || null,
      contract_name: getCellValue(row, headerMapping, 'contract_name') || null,
      contract_amount: parseAmount(getCellValue(row, headerMapping, 'contract_amount')),
      project_investment_amount: parseAmount(getCellValue(row, headerMapping, 'project_investment_amount')),
      service_content: getCellValue(row, headerMapping, 'service_content') || null,
      service_category: getCellValue(row, headerMapping, 'service_category') || null,
      project_region: getCellValue(row, headerMapping, 'project_region') || null,
      project_county: getCellValue(row, headerMapping, 'project_county') || null,
      client_unit: getCellValue(row, headerMapping, 'client_unit') || null,
    }));

    const mode = formData.get('mode');
    if (mode === 'preview') {
      return NextResponse.json({
        success: true,
        data: {
          total: records.length,
          batch_id: batchId,
          preview: records.slice(0, 10),
          header_mapping: headerMapping,
          unmatched_fields: unmatchedFields,
          actual_headers: actualHeaders,
        },
      });
    }

    const client = getSupabaseClient();

    // Supabase 单次 insert 最多 1000 行，需分批插入
    const BATCH_SIZE = 1000;
    let totalInserted = 0;

    for (let i = 0; i < records.length; i += BATCH_SIZE) {
      const batch = records.slice(i, i + BATCH_SIZE);
      const { data, error } = await client
        .from('performance_records')
        .insert(batch)
        .select('id');

      if (error) throw new Error(`导入失败: ${error.message}`);
      totalInserted += data?.length ?? 0;
    }

    return NextResponse.json({
      success: true,
      data: {
        total: records.length,
        imported: totalInserted,
        batch_id: batchId,
        header_mapping: headerMapping,
        unmatched_fields: unmatchedFields,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : '上传失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
