import AppProviders from '@/app/_components/global/AppProviders';

export default function FullscreenLayout({ children }: { children: React.ReactNode }) {
  return (
  <AppProviders>
    <main className="w-full h-screen overflow-hidden">
      {children}
    </main>
  </AppProviders>
);
}