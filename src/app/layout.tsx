import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: '企业业绩查询系统',
  description: '企业内部业绩数据查询与管理平台',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased bg-[#f8fafc] text-gray-900 min-h-screen">
        {children}
      </body>
    </html>
  );
}
