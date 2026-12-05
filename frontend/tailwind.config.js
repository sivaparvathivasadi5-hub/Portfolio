/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: 'rgb(var(--color-ink) / <alpha-value>)',
        muted: 'rgb(var(--color-muted) / <alpha-value>)',
        canvas: 'rgb(var(--color-canvas) / <alpha-value>)',
        leaf: {
          50: 'rgb(var(--color-leaf-50) / <alpha-value>)',
          100: 'rgb(var(--color-leaf-100) / <alpha-value>)',
          500: 'rgb(var(--color-leaf-500) / <alpha-value>)',
          600: 'rgb(var(--color-leaf-600) / <alpha-value>)',
          700: 'rgb(var(--color-leaf-700) / <alpha-value>)',
        },
        line: 'rgb(var(--color-line) / <alpha-value>)',
        butter: 'rgb(var(--color-butter) / <alpha-value>)',
      },
      fontFamily: {
        sans: ['DM Sans', 'Noto Sans Telugu', 'Noto Sans Devanagari', 'sans-serif'],
        display: ['Manrope', 'Noto Sans Telugu', 'Noto Sans Devanagari', 'sans-serif'],
      },
      boxShadow: { soft: '0 24px 70px rgba(32, 43, 37, 0.10)' },
      borderRadius: { '4xl': '2rem' },
    },
  },
  plugins: [],
}
