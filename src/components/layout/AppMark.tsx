/** The CampusOS mark: a mortarboard on green glass. Matches public/icons. */
export function AppMark({ className }: { className: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/icons/icon.svg" alt="" width={64} height={64} className={className} />
  );
}
