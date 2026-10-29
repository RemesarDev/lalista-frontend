'use client';

import { Button } from '@/app/_components/global/Button';
import { useRouter } from 'next/navigation';

interface IrACalculadoraButtonProps {
  fullWidth?: boolean;
}

export function IrACalculadoraButton({ fullWidth = false }: IrACalculadoraButtonProps) {
  const router = useRouter();

  return (
    <Button
      variant="secondary"
      fullWidth={fullWidth} 
      onClick={() => router.push('/calculadora')}
    >
      <span>Calcular variación mensual de precios</span>
    </Button>
  );
}