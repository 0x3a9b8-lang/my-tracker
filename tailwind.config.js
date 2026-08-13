const { primary, semantic, neutral, text, border } = require("./src/constants/Colors");

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
    "./app/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        // Primary brand colors
        primary: {
          blue: primary.blue,
          "blue-light": primary.blueLight,
          "blue-medium": primary.blueMedium,
          "blue-dark": primary.blueDark,
        },
        // Semantic colors
        semantic: {
          success: semantic.success,
          "success-light": semantic.successLight,
          error: semantic.error,
          "error-light": semantic.errorLight,
          warning: semantic.warning,
          "warning-light": semantic.warningLight,
          info: semantic.info,
          "info-light": semantic.infoLight,
        },
        // Neutral colors
        neutral: {
          0: neutral[0],
          50: neutral[50],
          100: neutral[100],
          200: neutral[200],
          300: neutral[300],
          400: neutral[400],
          500: neutral[500],
          600: neutral[600],
          700: neutral[700],
          800: neutral[800],
          900: neutral[900],
        },
        // Text colors
        text: {
          primary: text.primary,
          secondary: text.secondary,
          tertiary: text.tertiary,
          inverse: text.inverse,
          disabled: text.disabled,
        },
        // Border colors
        border: {
          default: border.default,
          light: border.light,
          medium: border.medium,
          strong: border.strong,
        },
      },
    },
  },
};

