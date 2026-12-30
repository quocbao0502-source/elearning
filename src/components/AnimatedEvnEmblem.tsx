interface AnimatedEvnEmblemProps {
  src: string;
  alt: string;
  isDefaultEmblem: boolean;
  size?: 'sm' | 'lg';
}

export function AnimatedEvnEmblem({
  src,
  alt,
  isDefaultEmblem,
  size = 'lg',
}: AnimatedEvnEmblemProps) {
  const isLarge = size === 'lg';

  const circleSizeClass = isLarge
    ? 'h-44 w-44 sm:h-56 sm:w-56 md:h-64 md:w-64 lg:h-[21rem] lg:w-[21rem]'
    : 'h-24 w-24 sm:h-28 sm:w-28 md:h-32 md:w-32';

  const outerOrbitInset = isLarge ? '-inset-5' : '-inset-3';
  const innerOrbitInset = isLarge ? '-inset-2.5' : '-inset-1.5';
  const glowInset = isLarge ? '-inset-7' : '-inset-4';

  return (
    <div className="group relative flex items-center justify-center animate-evn-float">
      {/* Pulsing ambient electric aura */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute ${glowInset} rounded-full bg-gradient-to-tr from-amber-500/35 via-sky-400/25 to-amber-300/35 blur-2xl animate-evn-pulse-glow`}
      />

      {isDefaultEmblem && (
        <>
          {/* Outer rotating orbital ring with electric energy sparks */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute ${outerOrbitInset} rounded-full border border-amber-300/30 animate-evn-spin-slow`}
          >
            {/* Glowing gold arc */}
            <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-amber-300/85 border-r-sky-400/60" />
            {/* Orbiting electric spark dots */}
            <span
              className={`absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-300 shadow-[0_0_12px_3px_rgba(252,211,77,0.95)] ${
                isLarge ? 'h-3 w-3' : 'h-2 w-2'
              }`}
            />
            <span
              className={`absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 rounded-full bg-sky-300 shadow-[0_0_12px_3px_rgba(125,211,252,0.9)] ${
                isLarge ? 'h-2.5 w-2.5' : 'h-1.5 w-1.5'
              }`}
            />
          </div>

          {/* Inner counter-rotating dashed precision ring */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute ${innerOrbitInset} rounded-full border border-dashed border-amber-300/50 animate-evn-spin-reverse`}
          />

          {/* Subtle twinkling accent stars around emblem */}
          {isLarge && (
            <>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-4 right-8 h-2 w-2 rounded-full bg-amber-200 shadow-[0_0_10px_2px_rgba(253,224,71,0.9)] animate-evn-twinkle"
              />
              <span
                aria-hidden="true"
                style={{ animationDelay: '0.8s' }}
                className="pointer-events-none absolute bottom-6 -left-4 h-2 w-2 rounded-full bg-sky-200 shadow-[0_0_10px_2px_rgba(125,211,252,0.9)] animate-evn-twinkle"
              />
              <span
                aria-hidden="true"
                style={{ animationDelay: '1.6s' }}
                className="pointer-events-none absolute top-10 -left-3 h-1.5 w-1.5 rounded-full bg-amber-300 shadow-[0_0_8px_2px_rgba(251,191,36,0.9)] animate-evn-twinkle"
              />
            </>
          )}
        </>
      )}

      {/* Emblem Image Container with periodic metallic light sheen */}
      {isDefaultEmblem ? (
        <div
          className={`relative overflow-hidden rounded-full border-[3px] border-amber-400/85 bg-[#081936] shadow-[0_24px_65px_-10px_rgba(245,158,11,0.42)] ring-4 ring-white/10 transition-transform duration-300 group-hover:scale-[1.03] ${circleSizeClass}`}
        >
          <img
            src={src}
            alt={alt}
            className="h-full w-full scale-[1.075] object-cover object-center select-none"
          />
          {/* Periodic sweeping light sheen across glass surface */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-evn-sheen"
          />
        </div>
      ) : (
        <div className="relative overflow-hidden rounded-3xl border border-amber-300/40 bg-white/8 p-3 shadow-2xl backdrop-blur-xs transition-transform duration-300 group-hover:scale-[1.03]">
          <img
            src={src}
            alt={alt}
            className={`w-auto rounded-2xl object-contain ${
              isLarge ? 'max-h-80 sm:max-h-96' : 'max-h-32'
            }`}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/25 to-transparent animate-evn-sheen"
          />
        </div>
      )}
    </div>
  );
}
