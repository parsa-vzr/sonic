export function TopBar({ analyzing }: { analyzing: boolean }) {
  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between px-5 py-5 sm:px-9 sm:py-7">
      <div className="animate-fade-in flex items-center gap-3">
        <span className="relative flex h-7 w-7 items-center justify-center">
          <span className="absolute inset-0 rounded-full bg-gradient-to-br from-cyan-300 via-violet-500 to-fuchsia-600 opacity-70 blur-[6px]" />
          <span className="relative h-2 w-2 rounded-full bg-white shadow-[0_0_12px_3px_rgba(160,130,255,0.7)]" />
        </span>
        <div className="leading-none">
          <div className="text-[15px] font-semibold tracking-[0.34em] text-white/90">SONIC</div>
          <div className="mt-1 text-[9px] font-medium uppercase tracking-[0.3em] text-white/30">
            Liquid audio
          </div>
        </div>
      </div>

      <div className="animate-fade-in flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 backdrop-blur-xl">
        <span
          className={`h-1.5 w-1.5 rounded-full ${
            analyzing ? 'bg-amber-300' : 'bg-cyan-300'
          } shadow-[0_0_10px_2px_currentColor]`}
        />
        <span className="text-[9px] font-medium uppercase tracking-[0.24em] text-white/45">
          {analyzing ? 'Analyzing' : 'Realtime'}
        </span>
      </div>
    </header>
  );
}
