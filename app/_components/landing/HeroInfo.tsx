'use client';
import { useRouter } from 'next/navigation';
import { Button } from '../global/Button';

export default function HeroInfo() {
  const router = useRouter();


  return (
    <section 
      className="flex flex-col items-center justify-center text-center px-2 gap-6"
    >
      {/* Badge */}
      <span className="text-[11px] font-bold font-sans uppercase tracking-widest text-primary-400 bg-purple-50 mt-8 px-3 py-1 rounded-full border border-purple-100">
        De las bases oficiales del SEPA a tu celular.
      </span>

      {/* Headline */}
      <div className="flex flex-col gap-3">
        <h1 className="text-4xl font-black tracking-tight font-display text-slate-900 leading-tight">
          Armá tu lista de productos<br />
          <span className="text-primary-500">Compará precios</span><br />
          Ahorrá.
        </h1>
        <p className="text-sm text-slate-500 font-sans leading-relaxed max-w-xs mx-auto">
          Los precios de las principales cadenas minoristas argentinas en un solo lugar.
        </p>
      </div>

      {/* Boton Mi-lista protagonista */}
        <Button
          onClick={() => router.push('/mi-lista')}
          className="mt-3 w-full py-3.5 bg-primary-500 hover:bg-orange-600 ... text-sm"
        >
          Armar una lista de productos
        </Button>

    </section>
  );
}