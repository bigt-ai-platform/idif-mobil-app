/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,jsx,ts,tsx}',
    './components/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        background: '#16130E',
        surface: '#231F1A',
        'surface-low': '#1E1B16',
        'surface-high': '#2D2924',
        'surface-highest': '#38342E',
        'surface-variant': '#38342E',
        border: '#504534',
        outline: '#9D8F7A',

        primary: '#FFBB39',
        'primary-container': '#E0A01B',
        'primary-pressed': '#B97F0F',
        'on-primary': '#432C00',

        secondary: '#FE581B',
        'secondary-soft': '#FFB59E',

        'hero-from': '#F04E0F',
        'hero-to': '#E8A010',

        text: '#E9E1D8',
        muted: '#D5C4AE',
        'on-surface-variant': '#D5C4AE',

        'folder-blue': '#4F6BED',
        'folder-yellow': '#F2B01E',
        'folder-red': '#E0414B',
        'folder-teal': '#25C2C2',

        success: '#61DE97',
        pending: '#E0A01B',
        danger: '#E0414B',
        error: '#FFB4AB',
      },
      borderRadius: {
        sm: '4px',
        md: '8px',
        btn: '12px',
        card: '12px',
        lg: '16px',
        badge: '9999px',
      },
      spacing: {
        grid: '8px',
        screen: '20px',
      },
      fontSize: {
        display: ['28px', { lineHeight: '34px', fontWeight: '600' }],
        heading: ['22px', { lineHeight: '28px', fontWeight: '600' }],
        body: ['16px', { lineHeight: '24px', fontWeight: '400' }],
        label: ['14px', { lineHeight: '20px', fontWeight: '500' }],
        caption: ['12px', { lineHeight: '16px', fontWeight: '500' }],
        micro: ['10px', { lineHeight: '14px', fontWeight: '600' }],
      },
      fontFamily: {
        sans: ['Inter', 'PlusJakartaSans', 'System'],
        display: ['PlusJakartaSans', 'Inter', 'System'],
      },
    },
  },
  plugins: [],
};
