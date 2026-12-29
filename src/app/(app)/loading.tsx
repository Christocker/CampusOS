export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading" className="pt-[calc(60px+env(safe-area-inset-top))]">
      <div className="skeleton h-9 w-52" />
      <div className="skeleton mt-7 h-32" />
      <div className="skeleton mt-6 h-56" />
    </div>
  );
}
