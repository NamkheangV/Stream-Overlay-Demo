/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        discord: {
          bg:       '#2b2d31',
          sidebar:  '#1e1f22',
          input:    '#383a40',
          text:     '#dbdee1',
          muted:    '#80848e',
          blurple:  '#5865f2',
          green:    '#23a55a',
          red:      '#f23f43',
          yellow:   '#f0b232',
        }
      },
      animation: {
        'slide-in':   'slideIn 0.3s ease-out',
        'bounce-in':  'bounceIn 0.5s cubic-bezier(0.68,-0.55,0.265,1.55)',
        'shrink':     'shrink 5s linear forwards',
        'pulse-dot':  'pulseDot 2s infinite',
      },
      keyframes: {
        slideIn: {
          '0%':   { transform: 'translateX(30px)', opacity: '0' },
          '100%': { transform: 'translateX(0)',    opacity: '1' },
        },
        bounceIn: {
          '0%':   { transform: 'scale(0.5)', opacity: '0' },
          '100%': { transform: 'scale(1)',   opacity: '1' },
        },
        shrink: {
          from: { width: '100%' },
          to:   { width: '0%' },
        },
        pulseDot: {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%':      { opacity: '0.4', transform: 'scale(0.8)' },
        },
      },
    },
  },
  plugins: [],
}
