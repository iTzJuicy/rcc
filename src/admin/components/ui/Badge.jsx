const variants = {
  default: "tw-bg-brand-50 tw-text-brand-700",
  success: "tw-bg-emerald-50 tw-text-emerald-700",
  warning: "tw-bg-amber-50 tw-text-amber-700",
  muted: "tw-bg-slate-100 tw-text-slate-600",
};

export default function Badge({ variant = "default", className = "", ...props }) {
  return (
    <span
      className={`tw-inline-flex tw-items-center tw-rounded-full tw-px-2.5 tw-py-1 tw-text-xs tw-font-semibold ${variants[variant] || variants.default} ${className}`}
      {...props}
    />
  );
}
