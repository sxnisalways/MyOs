interface WaveformBarsProps {
  isPlaying: boolean;
  bars?: number;
  heightClass?: string;
  className?: string;
}

const BAR_HEIGHTS = [34, 62, 46, 86, 54, 96, 70, 40, 82, 66, 94, 48, 76, 56, 88, 42, 64, 36];

export function WaveformBars({
  isPlaying,
  bars = 16,
  heightClass = 'h-7',
  className = '',
}: WaveformBarsProps) {
  const list = BAR_HEIGHTS.slice(0, bars);

  return (
    <div
      className={`flex items-center justify-between gap-[3px] ${heightClass} ${className}`}
      aria-hidden="true"
    >
      {list.map((pct, idx) => {
        const progress = idx / Math.max(1, list.length - 1);
        const color =
          progress < 0.35
            ? 'linear-gradient(180deg, #67e8f9 0%, #22d3ee 100%)'
            : progress < 0.72
              ? 'linear-gradient(180deg, #818cf8 0%, #38bdf8 100%)'
              : 'linear-gradient(180deg, #f472b6 0%, #a855f7 100%)';

        return (
          <span
            key={idx}
            className={`w-[3px] rounded-full transition-opacity duration-200 ${
              isPlaying ? 'sxn-wave-bar-playing opacity-100' : 'opacity-78'
            }`}
            style={{
              height: `${isPlaying ? pct : Math.max(28, Math.round(pct * 0.62))}%`,
              background: color,
              animationDelay: `${(idx % 7) * 0.11}s`,
              animationDuration: `${0.75 + (idx % 5) * 0.14}s`,
            }}
          />
        );
      })}
    </div>
  );
}
