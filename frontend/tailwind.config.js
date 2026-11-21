/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        aqi: {
          good: '#10B981',       // 0-50 (Emerald)
          moderate: '#F59E0B',   // 51-100 (Amber)
          unhealthySensitive: '#F97316', // 101-150 (Orange)
          unhealthy: '#EF4444',   // 151-200 (Red)
          veryUnhealthy: '#8B5CF6', // 201-300 (Purple)
          hazardous: '#7F1D1D',   // 301+ (Maroon)
        },
        smog: {
          950: '#090a0f',
          900: '#11131c',
          800: '#1c1f2e',
          700: '#2b3047',
        },
        stitch: {
          surface: '#11131c',
          'surface-dim': '#11131c',
          'surface-bright': '#373943',
          'surface-lowest': '#0c0e17',
          'surface-low': '#191b24',
          'surface-container': '#1d1f29',
          'surface-high': '#282933',
          'surface-highest': '#32343e',
          primary: '#4cd7f6',
          'primary-container': '#06b6d4',
          secondary: '#4edea3',
          'secondary-container': '#00a572',
          tertiary: '#ffb95f',
          'tertiary-container': '#e79400',
          error: '#ffb4ab',
          'error-container': '#93000a',
        }
      },
      fontFamily: {
        sans: ['Inter', 'Plus Jakarta Sans', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      }
    },
  },
  plugins: [],
}
