const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="currentColor" aria-hidden>
    <path d={d} />
  </svg>
);

export const Play = () => <Icon d="M7 4.5v15l13-7.5z" />;
export const Pause = () => <Icon d="M6 4h4.5v16H6zM13.5 4H18v16h-4.5z" />;
export const Check = () => <Icon d="M9.5 16.2 4.8 11.5 2.7 13.6l6.8 6.8L21.5 8.4l-2.1-2.1z" />;
