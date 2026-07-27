import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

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
    const page = parseInt(searchParams.get('page') || '1', 10);
    const pageSize = parseInt(searchParams.get('page_size') || '20', 10);

    const client = getSupabaseClient();

    const selectFields = 'id, batch_id, business_division, implementation_dept, contract_name, project_investment_amount, service_content, service_category, project_region, project_county, client_unit, created_at';

    let query = client
      .from('performance_records')
      .select(selectFields, { count: 'exact' });

    if (businessDivision) {
      query = query.eq('business_division', businessDivision);
    }
    if (implementationDept) {
      query = query.eq('implementation_dept', implementationDept);
    }
    if (projectRegion) {
      query = query.eq('project_region', projectRegion);
    }
    if (projectCounty) {
      query = query.eq('project_county', projectCounty);
    }
    if (clientUnit) {
      query = query.eq('client_unit', clientUnit);
    }
    if (serviceKeyword) {
      query = query.ilike('service_content', `%${serviceKeyword}%`);
    }
    if (serviceCategory) {
      query = query.eq('service_category', serviceCategory);
    }
    if (investmentMin) {
      const min = parseFloat(investmentMin);
      if (!isNaN(min)) {
        query = query.gte('project_investment_amount', min);
      }
    }
    if (investmentMax) {
      const max = parseFloat(investmentMax);
      if (!isNaN(max)) {
        query = query.lte('project_investment_amount', max);
      }
    }

    const offset = (page - 1) * pageSize;
    query = query.order('created_at', { ascending: false }).range(offset, offset + pageSize - 1);

    const { data, error, count } = await query;
    if (error) throw new Error(`查询失败: ${error.message}`);

    return NextResponse.json({
      success: true,
      data: {
        records: data || [],
        total: count ?? 0,
        page,
        page_size: pageSize,
        total_pages: Math.ceil((count ?? 0) / pageSize),
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : '查询失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
