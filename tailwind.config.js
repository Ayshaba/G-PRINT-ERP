/** @type {import('tailwindcss').Config} */
// Les couleurs lisent des variables CSS (index.css) : clair / sombre sans changer les classes.
const c = (n) => `rgb(var(--${n}) / <alpha-value>)`
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        'primary': c('primary'),
        'primary-container': c('primary-container'),
        'on-primary': c('on-primary'),
        'secondary': c('secondary'),
        'secondary-container': c('secondary-container'),
        'tertiary': c('tertiary'),
        'tertiary-container': c('tertiary-container'),
        'error': c('error'),
        'error-container': c('error-container'),
        'success': c('success'),
        'success-container': c('success-container'),
        'on-success-container': c('on-success-container'),
        'warning': c('warning'),
        'warning-container': c('warning-container'),
        'on-warning-container': c('on-warning-container'),
        'info': c('info'),
        'info-container': c('info-container'),
        'on-info-container': c('on-info-container'),
        'surface': c('surface'),
        'card': c('card'),
        'low': c('low'),
        'container': c('container'),
        'ink': c('ink'),
        'muted': c('muted'),
        'outline': c('outline'),
        'line': c('line'),
        'variant': c('variant')
      },
      borderRadius: { sm: '4px', DEFAULT: '8px', md: '12px', lg: '16px' },
      fontFamily: {
        headline: ['"Red Hat Display"', 'sans-serif'],
        body: ['Commissioner', 'sans-serif'],
        mono: ['"Spline Sans Mono"', 'monospace']
      }
    }
  },
  plugins: []
}
