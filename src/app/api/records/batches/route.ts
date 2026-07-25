import { NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

export async function GET() {
  try {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('performance_records')
      .select('batch_id, created_at')
      .order('created_at', { ascending: false });

    if (error) throw new Error(`查询批次失败: ${error.message}`);

    const batchMap = new Map<string, { batch_id: string; count: number; created_at: string }>();
    for (const row of data ?? []) {
      const existing = batchMap.get(row.batch_id);
      if (existing) {
        existing.count += 1;
      } else {
        batchMap.set(row.batch_id, {
          batch_id: row.batch_id,
          count: 1,
          created_at: row.created_at,
        });
      }
    }

    const batches = Array.from(batchMap.values()).sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );

    return NextResponse.json({ success: true, data: batches });
  } catch (err) {
    const message = err instanceof Error ? err.message : '查询批次失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
