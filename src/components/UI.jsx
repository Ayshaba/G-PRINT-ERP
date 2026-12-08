export const Icon = ({ name, className = '', fill = false, size }) => (
  <span
    className={`material-symbols-outlined ${className}`}
    style={{ ...(fill ? { fontVariationSettings: "'FILL' 1" } : {}), ...(size ? { fontSize: size } : {}) }}
    aria-hidden="true"
  >
    {name}
  </span>
)

export const Button = ({ variant = 'primary', icon, children, className = '', ...p }) => {
  const styles = {
    primary: 'bg-primary text-on-primary hover:bg-primary-container',
    outline: 'bg-card text-ink border border-line hover:bg-low',
    danger: 'bg-error text-white hover:opacity-90',
    ghost: 'text-primary hover:bg-low'
  }
  return (
    <button
      type="button"
      {...p}
      className={`inline-flex items-center justify-center gap-2 px-4 min-h-[44px] rounded font-semibold text-sm transition-colors disabled:opacity-50 disabled:pointer-events-none ${styles[variant]} ${className}`}
    >
      {icon && <Icon name={icon} size={18} />}
      {children}
    </button>
  )
}

const TONES = {
  success: 'bg-success-container text-on-success-container',
  warning: 'bg-warning-container text-on-warning-container',
  info: 'bg-info-container text-on-info-container',
  error: 'bg-error-container text-error',
  primary: 'bg-container text-primary',
  neutral: 'bg-low text-muted'
}
export const Badge = ({ tone = 'neutral', children }) => (
  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap ${TONES[tone]}`}>
    <span className="w-1.5 h-1.5 rounded-full bg-current opacity-70" />
    {children}
  </span>
)

export const Card = ({ className = '', children }) => (
  <div className={`bg-card border border-line rounded-md ${className}`}>{children}</div>
)

export const Kpi = ({ label, value, sub, icon, tone = 'text-primary', subTone = 'text-muted' }) => (
  <Card className="p-5 flex flex-col justify-between gap-2">
    <div className="flex items-center justify-between">
      <span className="text-[13px] font-medium text-muted">{label}</span>
      <Icon name={icon} className={tone} />
    </div>
    <div>
      <p className="font-headline font-semibold text-[22px] leading-7 tabular-nums break-words">{value}</p>
      {sub && <p className={`text-[13px] mt-1 tabular-nums ${subTone}`}>{sub}</p>}
    </div>
  </Card>
)

export const Field = ({ label, children, hint }) => (
  <label className="flex flex-col gap-1.5">
    <span className="text-[13px] font-medium text-muted">{label}</span>
    {children}
    {hint && <span className="text-xs text-outline">{hint}</span>}
  </label>
)

const inputCls =
  'w-full min-h-[44px] px-3 rounded border border-line bg-card text-ink focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary'
export const Input = (p) => <input {...p} className={`${inputCls} ${p.className || ''}`} />
export const Select = ({ children, ...p }) => (
  <select {...p} className={`${inputCls} ${p.className || ''}`}>{children}</select>
)
export const Textarea = (p) => <textarea rows={3} {...p} className={`${inputCls} py-2 ${p.className || ''}`} />

export const PageHeader = ({ title, subtitle, children }) => (
  <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
    <div className="min-w-0">
      <h1 className="font-headline font-semibold text-[22px] leading-7">{title}</h1>
      {subtitle && <p className="text-[13px] text-muted mt-0.5">{subtitle}</p>}
    </div>
    <div className="flex flex-wrap items-center gap-2">{children}</div>
  </div>
)

export const Chips = ({ options, value, onChange }) => (
  <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
    {options.map((o) => (
      <button
        key={o.value}
        type="button"
        onClick={() => onChange(o.value)}
        className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
          value === o.value ? 'bg-primary text-on-primary' : 'bg-low text-muted hover:text-ink'
        }`}
      >
        {o.label}
      </button>
    ))}
  </div>
)

export const Empty = ({ icon = 'inbox', title, hint }) => (
  <div className="py-12 px-4 text-center text-muted">
    <Icon name={icon} className="text-outline" size={36} />
    <p className="font-medium mt-2">{title}</p>
    {hint && <p className="text-[13px] mt-1">{hint}</p>}
  </div>
)

export const Loading = () => (
  <div className="py-12 text-center text-muted text-sm">Chargement…</div>
)

export const ErrorBox = ({ children }) =>
  children ? <p className="text-sm text-error bg-error-container rounded p-3">{children}</p> : null
