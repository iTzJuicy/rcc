export function Card({ className = "", ...props }) {
  return (
    <section
      className={`tw-rounded-lg tw-border tw-border-slate-200 tw-bg-white tw-shadow-sm ${className}`}
      {...props}
    />
  );
}

export function CardHeader({ className = "", ...props }) {
  return <div className={`tw-border-b tw-border-slate-100 tw-p-5 ${className}`} {...props} />;
}

export function CardContent({ className = "", ...props }) {
  return <div className={`tw-p-5 ${className}`} {...props} />;
}
