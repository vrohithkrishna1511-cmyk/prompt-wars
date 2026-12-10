/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#FFF4E5',
        paper: '#FFFFFF',
        sunset: '#FF6B35',
        coral: '#F0445E',
        cobalt: '#3155D9',
        lime: '#C7F464',
        ink: '#202020',
        stone: '#77716B',
        sand: '#E8DCCB',
        peach: '#FFD6C2',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Space Grotesk"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        editorial: '0 10px 30px rgba(32, 32, 32, 0.06)',
        brutal: '4px 4px 0px #202020',
        brutalSm: '3px 3px 0px #202020',
        brutalOrange: '4px 4px 0px #FF6B35',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-8px)' },
        },
      },
      animation: {
        float: 'float 6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
