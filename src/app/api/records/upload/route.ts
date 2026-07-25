import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';
import * as XLSX from 'xlsx';
import { randomUUID } from 'crypto';

interface ExcelRow {
  '事业部'?: string;
  '实施部门'?: string;
  '合同名称'?: string;
  '合同金额'?: string | number;
  '项目投资金额'?: string | number;
  '服务内容'?: string;
  '项目所在地区'?: string;
  '项目所在县区'?: string;
  '委托单位'?: string;
}

function parseAmount(value: string | number | undefined | null): string | null {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value === 'number') return value.toFixed(2);
  const cleaned = String(value).replace(/[,，￥¥\s]/g, '');
  const num = parseFloat(cleaned);
  return isNaN(num) ? null : num.toFixed(2);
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

    const buffer = Buffer.from(await file.arrayBuffer());
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    if (!sheetName) {
      return NextResponse.json({ error: 'Excel 文件中没有工作表' }, { status: 400 });
    }

    const sheet = workbook.Sheets[sheetName];
    const rows: ExcelRow[] = XLSX.utils.sheet_to_json(sheet, { defval: '' });

    if (rows.length === 0) {
      return NextResponse.json({ error: 'Excel 文件中没有数据' }, { status: 400 });
    }

    const batchId = randomUUID();
    const records = rows.map((row) => ({
      batch_id: batchId,
      business_division: String(row['事业部'] || '').trim() || null,
      implementation_dept: String(row['实施部门'] || '').trim() || null,
      contract_name: String(row['合同名称'] || '').trim() || null,
      contract_amount: parseAmount(row['合同金额']),
      project_investment_amount: parseAmount(row['项目投资金额']),
      service_content: String(row['服务内容'] || '').trim() || null,
      project_region: String(row['项目所在地区'] || '').trim() || null,
      project_county: String(row['项目所在县区'] || '').trim() || null,
      client_unit: String(row['委托单位'] || '').trim() || null,
    }));

    const mode = formData.get('mode');
    if (mode === 'preview') {
      return NextResponse.json({
        success: true,
        data: {
          total: records.length,
          batch_id: batchId,
          preview: records.slice(0, 10),
        },
      });
    }

    const client = getSupabaseClient();
    const { data, error } = await client
      .from('performance_records')
      .insert(records)
      .select('id');

    if (error) throw new Error(`导入失败: ${error.message}`);

    return NextResponse.json({
      success: true,
      data: {
        total: records.length,
        imported: data?.length ?? 0,
        batch_id: batchId,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : '上传失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
