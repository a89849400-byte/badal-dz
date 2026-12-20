export function AmbientBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      {/* Top Emerald Blob */}
      <div
        className="animate-blob-a absolute -top-28 start-[-8%] h-[34rem] w-[34rem] rounded-full blur-[95px]"
        style={{ background: 'var(--blob-emerald)' }}
      />
      {/* Mid Warm Amber/Sand Blob */}
      <div
        className="animate-blob-b absolute top-[26%] end-[-10%] h-[32rem] w-[32rem] rounded-full blur-[105px]"
        style={{ background: 'var(--blob-amber)' }}
      />
      {/* Lower Soft Slate Blob */}
      <div
        className="animate-blob-c absolute bottom-[-14%] start-[22%] h-[30rem] w-[36rem] rounded-full blur-[110px]"
        style={{ background: 'var(--blob-slate)' }}
      />
    </div>
  );
}
