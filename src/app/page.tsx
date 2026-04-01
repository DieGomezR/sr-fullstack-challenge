export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl items-center justify-center px-6 py-16">
      <section className="w-full rounded-[28px] border border-white/10 bg-[rgba(15,23,42,0.72)] p-8 shadow-[0_24px_80px_rgba(3,7,18,0.32)]">
        <p className="text-sm uppercase tracking-[0.28em] text-orange-200">
          Senior Full-Stack Challenge
        </p>
        <h1 className="mt-5 text-4xl font-semibold tracking-tight text-white">
          Logistics Notification Hub
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-8 text-slate-300">
          Initial application scaffold with Next.js, TypeScript, and Tailwind CSS.
          The real-time notification flow will be added in the next steps.
        </p>
      </section>
    </main>
  );
}
