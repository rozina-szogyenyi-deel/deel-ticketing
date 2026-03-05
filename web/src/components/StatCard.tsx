import { ReactNode } from 'react';

interface Props {
  title: ReactNode;
  value: ReactNode;
  sub?: ReactNode;
  className?: string;
}

export default function StatCard({ title, value, sub, className = '' }: Props) {
  return (
    <div className={`card p-5 ${className}`}>
      <p className="text-sm text-gray-500">{title}</p>
      <p className="mt-1 text-3xl font-bold text-gray-900">{value}</p>
      {sub && <p className="mt-1 text-xs text-gray-400">{sub}</p>}
    </div>
  );
}
