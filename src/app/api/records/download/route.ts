import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';
import * as XLSX from 'xlsx';

const MAX_DOWNLOAD_ROWS = 5000;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const businessDivision = searchParams.get('business_division');
    const implementationDept = searchParams.get('implementation_dept');
    const projectRegion = searchParams.get('project_region');
    const projectCounty = searchParams.get('project_county');
    const clientUnit = searchParams.get('client_unit');
    const serviceKeyword = searchParams.get('service_keyword');
    const serviceCategory = searchParams.get('service_category');
    const investmentMin = searchParams.get('investment_min');
    const investmentMax = searchParams.get('investment_max');

    // Require at least one filter
    const hasFilter = [
      businessDivision, implementationDept, projectRegion, projectCounty,
      clientUnit, serviceKeyword, serviceCategory, investmentMin, investmentMax,
    ].some(v => v !== null && v !== '');

    if (!hasFilter) {
      return NextResponse.json(
        { error: '请先设置筛选条件后再下载，不支持无条件导出全部数据' },
        { status: 400 }
      );
    }

    const client = getSupabaseClient();

    const selectFields = 'implementation_dept, contract_name, project_investment_amount, service_content, service_category, project_region, project_county, client_unit';

    let query = client
      .from('performance_records')
      .select(selectFields);

    if (businessDivision) query = query.eq('business_division', businessDivision);
    if (implementationDept) query = query.eq('implementation_dept', implementationDept);
    if (projectRegion) query = query.eq('project_region', projectRegion);
    if (projectCounty) query = query.eq('project_county', projectCounty);
    if (clientUnit) query = query.eq('client_unit', clientUnit);
    if (serviceKeyword) query = query.ilike('service_content', `%${serviceKeyword}%`);
    if (serviceCategory) query = query.eq('service_category', serviceCategory);
    if (investmentMin) {
      const min = parseFloat(investmentMin);
      if (!isNaN(min)) query = query.gte('project_investment_amount', min);
    }
    if (investmentMax) {
      const max = parseFloat(investmentMax);
      if (!isNaN(max)) query = query.lte('project_investment_amount', max);
    }

    query = query.order('created_at', { ascending: false }).limit(MAX_DOWNLOAD_ROWS);

    const { data, error } = await query;
    if (error) throw new Error(`查询失败: ${error.message}`);

    const records = data || [];

    // Build Excel data
    const headerMap: Record<string, string> = {
      implementation_dept: '实施部门',
      contract_name: '合同名称',
      project_investment_amount: '项目投资金额(万元)',
      service_content: '服务内容',
      service_category: '服务类别',
      project_region: '项目所在地区',
      project_county: '项目所在县区',
      client_unit: '委托单位',
    };

    const headers = Object.values(headerMap);
    const keys = Object.keys(headerMap);

    const rows = records.map((record: Record<string, unknown>) =>
      keys.map(key => {
        const val = record[key];
        if (val === null || val === undefined) return '';
        return val;
      })
    );

    const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);

    // Set column widths
    ws['!cols'] = [
      { wch: 16 }, // 实施部门
      { wch: 40 }, // 合同名称
      { wch: 16 }, // 项目投资金额
      { wch: 30 }, // 服务内容
      { wch: 14 }, // 服务类别
      { wch: 12 }, // 项目所在地区
      { wch: 12 }, // 项目所在县区
      { wch: 30 }, // 委托单位
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '业绩数据');

    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

    // Build filename with filter info
    const now = new Date().toISOString().slice(0, 10);
    const filename = `业绩数据_${now}.xlsx`;

    return new NextResponse(buffer, {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : '下载失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
