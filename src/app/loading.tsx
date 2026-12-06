
export default function Loading() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#FAF7F2]">
      <div className="flex flex-col items-center">
        <span className="text-4xl font-light tracking-[0.3em] text-[#111111]">
          WOGUE
        </span>

        <div className="mt-5 h-px w-16 animate-pulse bg-[#B89152]" />

        <p className="mt-5 text-xs tracking-[0.2em] text-[#6B665F]">
          Preparing your experience
        </p>
      </div>
    </main>
  );
}
