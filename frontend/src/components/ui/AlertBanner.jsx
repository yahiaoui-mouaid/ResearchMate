export function AlertBanner({ variant = 'error', message }) {
  if (!message) return null;

  const isSuccess = variant === 'success';
  const classes = isSuccess
    ? 'bg-success-container text-on-success-container border border-success/25'
    : 'bg-error-container text-on-error-container border border-error/30';

  return (
    <div
      role={isSuccess ? 'status' : 'alert'}
      className={`p-space-4 rounded-card shadow-xs font-body text-body-md flex items-start gap-space-3 no-print ${classes}`}
    >
      <span className="material-symbols-outlined text-[20px] shrink-0" aria-hidden="true">
        {isSuccess ? 'check_circle' : 'error'}
      </span>
      <span>{message}</span>
    </div>
  );
}
