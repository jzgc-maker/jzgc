import { NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

async function getDistinctValues(column: string): Promise<string[]> {
  const client = getSupabaseClient();
  const { data, error } = await client
    .from('performance_records')
    .select(column)
    .not(column, 'is', null)
    .order(column);

  if (error) throw new Error(`查询 ${column} 失败: ${error.message}`);

  const rows = (data as unknown as Array<Record<string, string>>) ?? [];
  const uniqueValues = [...new Set(rows.map((row) => row[column]).filter(Boolean))];
  return uniqueValues.sort((a, b) => a.localeCompare(b, 'zh-CN'));
}

export async function GET() {
  try {
    const [
      businessDivisions,
      implementationDepts,
      projectRegions,
      projectCounties,
      clientUnits,
    ] = await Promise.all([
      getDistinctValues('business_division'),
      getDistinctValues('implementation_dept'),
      getDistinctValues('project_region'),
      getDistinctValues('project_county'),
      getDistinctValues('client_unit'),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        business_divisions: businessDivisions,
        implementation_depts: implementationDepts,
        project_regions: projectRegions,
        project_counties: projectCounties,
        client_units: clientUnits,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : '获取筛选条件失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
