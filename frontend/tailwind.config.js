/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['DM Sans', 'system-ui', 'sans-serif'],
        display: ['Syne', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        ink: {
          50:  '#f0f0f5',
          100: '#dcdce8',
          200: '#b9b9d2',
          300: '#9090b8',
          400: '#6e6e9e',
          500: '#4f4f84',
          600: '#3c3c68',
          700: '#2e2e52',
          800: '#1e1e38',
          900: '#12121f',
          950: '#090910',
        },
        volt: {
          50:  '#f5ffe0',
          100: '#eaffb8',
          200: '#d4ff73',
          300: '#baff2a',
          400: '#a3f700',
          500: '#82cc00',
          600: '#5e9900',
          700: '#477300',
          800: '#355700',
          900: '#263d00',
        },
        coral: {
          400: '#ff6b6b',
          500: '#ff4757',
        },
        amber: {
          400: '#ffa502',
          500: '#ff8c00',
        }
      },
      animation: {
        'slide-up': 'slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
        'fade-in': 'fadeIn 0.2s ease-out',
        'scale-in': 'scaleIn 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
        'shimmer': 'shimmer 2s linear infinite',
      },
      keyframes: {
        slideUp: {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        scaleIn: {
          '0%': { transform: 'scale(0.95)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      boxShadow: {
        'glow-volt': '0 0 20px rgba(163, 247, 0, 0.25)',
        'glow-coral': '0 0 20px rgba(255, 71, 87, 0.25)',
        'card': '0 1px 3px rgba(0,0,0,0.4), 0 1px 2px rgba(0,0,0,0.3)',
        'card-hover': '0 8px 25px rgba(0,0,0,0.5)',
      },
    },
  },
  plugins: [],
}
