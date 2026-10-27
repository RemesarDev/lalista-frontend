import Navigation from "../_components/global/Navigation";
import FooterLanding from "../_components/global/Footer-landing";
import Header from "../_components/global/header/Header";
import { Suspense } from "react";
import { ModalProducto } from "../_components/global/ModalProducto";
import { ModalComparar } from "../_components/global/ModalComparar";
import { AvisoComparar } from "../_components/global/AvisoComparar";
import AppProviders from '@/app/_components/global/AppProviders';

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppProviders>
      <div className="flex flex-col min-h-screen bg-slate-50/50">
        <Header />
          <main className="w-full max-w-7xl mx-auto flex-initial pb-24 md:pb-6 px-4 sm:px-6 md:pl-28 2xl:pl-6">
            {children}
          </main>
        <Navigation />

        {/* Ficha de producto. Se monta una sola vez y se controla por la URL
            (?producto=EAN), asi cualquier vista puede abrirla. */}
        <Suspense fallback={null}>
          <ModalProducto />
        </Suspense>

        {/* Comparacion de dos productos, tambien por URL (?comparar=A,B). */}
        <Suspense fallback={null}>
          <ModalComparar />
        </Suspense>

        {/* Aviso de que hay un producto esperando con quien compararse. */}
        <Suspense fallback={null}>
          <AvisoComparar />
        </Suspense>
        <div className="hidden md:block">
          <FooterLanding />
        </div>
      </div>
    </AppProviders>
  );
}
