import Link from "next/link";

const MODES = [["/strength", "Strength"], ["/calisthenics", "Calisthenics"], ["/run", "Running"]];

export default function ModeNav({ current }: { current: string }) {
  return (
    <nav aria-label="Training type" className="grid grid-cols-3 gap-1 rounded-2xl bg-panel p-1">
      {MODES.map(([href, label]) => (
        <Link
          key={href}
          href={href}
          aria-current={current === href ? "page" : undefined}
          className={`rounded-xl px-1 py-3 text-center text-sm font-semibold ${current === href ? "bg-line text-chalk" : "text-mute hover:text-chalk"}`}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
