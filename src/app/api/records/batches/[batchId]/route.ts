import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ batchId: string }> }
) {
  try {
    const { batchId } = await params;

    if (!batchId) {
      return NextResponse.json({ error: '缺少批次 ID' }, { status: 400 });
    }

    const client = getSupabaseClient();
    const { data, error } = await client
      .from('performance_records')
      .delete()
      .eq('batch_id', batchId)
      .select('id');

    if (error) throw new Error(`删除失败: ${error.message}`);

    return NextResponse.json({
      success: true,
      data: { deleted: data?.length ?? 0 },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : '删除失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
