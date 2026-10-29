'use client';

import { Button } from '@/app/_components/global/Button';
import { useRouter } from 'next/navigation';


export function IrAComparativaButton({ disabled = false }: { disabled?: boolean }) {
  const router = useRouter();

  return (
    <Button
      variant="primary"
      disabled={disabled}
      onClick={() => router.push('/comparativa')}
      className="shadow-sm"
    >
      <span>Comparar precios entre las sucursales cercanas</span>
      {/* Icono opcional de flecha hacia la derecha */}
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
      </svg>
    </Button>
  );
}