/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#004023', 'primary-container': '#0D5935', 'on-primary': '#FFFFFF',
        secondary: '#934B00', 'secondary-container': '#FFDCC5',
        tertiary: '#602228', 'tertiary-container': '#FFDADA',
        error: '#BA1A1A', 'error-container': '#FFDAD6',
        success: '#15803D', 'success-container': '#DCFCE7', 'on-success-container': '#14532D',
        warning: '#B45309', 'warning-container': '#FEF3C7', 'on-warning-container': '#78350F',
        info: '#0369A1', 'info-container': '#E0F2FE', 'on-info-container': '#0C4A6E',
        surface: '#F8F9FF', card: '#FFFFFF', low: '#EFF4FF', container: '#E6EEFF',
        ink: '#0D1C2E', muted: '#404942', outline: '#707971', line: '#BFC9BF', variant: '#DBE5DB'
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
