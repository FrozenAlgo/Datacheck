const variants = {
  success: "bg-success-container text-on-success-container",
  warning: "bg-warning-container text-on-warning-container",
  error: "bg-error-container text-on-error-container",
  neutral: "bg-surface-container text-on-surface-variant",
  secondary: "bg-secondary-container text-on-secondary-container",
};

export default function Badge({ children, variant = "neutral" }) {
  return (
    <span
      role="status"
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium whitespace-nowrap ${variants[variant] || variants.neutral}`}
    >
      {children}
    </span>
  );
}
