const variants = {
  default: "tw-bg-brand-600 tw-text-white hover:tw-bg-brand-700",
  outline: "tw-border tw-border-slate-300 tw-bg-white tw-text-slate-700 hover:tw-bg-slate-50",
  ghost: "tw-text-slate-700 hover:tw-bg-slate-100",
};

export default function Button({
  variant = "default",
  className = "",
  type = "button",
  ...props
}) {
  return (
    <button
      type={type}
      className={`tw-inline-flex tw-items-center tw-justify-center tw-gap-2 tw-rounded-md tw-px-4 tw-py-2 tw-text-sm tw-font-medium tw-transition-colors focus:tw-outline-none focus:tw-ring-2 focus:tw-ring-brand-600 focus:tw-ring-offset-2 disabled:tw-cursor-not-allowed disabled:tw-opacity-50 ${variants[variant] || variants.default} ${className}`}
      {...props}
    />
  );
}
