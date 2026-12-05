// Campus Blue: Astryx neutral with the Campus Blue accents from UniVerse_BD_System_Design.md §6.2. Edit here, then `npx astryx theme build src/themes/campus-blue/campusBlueTheme.ts`.
import {defineTheme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral';

export const campusBlueTheme = defineTheme({
  name: 'campus-blue',
  extends: neutralTheme,
  typography: {
    body: {family: 'var(--font-sans)', fallbacks: 'system-ui, sans-serif'},
    heading: {family: 'var(--font-sans)', fallbacks: 'system-ui, sans-serif'},
  },
  tokens: {
    // [light, dark]
    // Deep Campus Blue: blue-700 / blue-600 fills take white text (6.7:1, 5.2:1).
    // Small blue text on dark pages uses a lighter step so it stays readable (4.6:1 on the dark page).
    '--color-accent': ['#1D4ED8', '#2563EB'],
    '--color-on-accent': ['#FFFFFF', '#FFFFFF'],
    '--color-accent-muted': ['#DBE4FF', '#172B66'],
    '--color-text-accent': ['#1D4ED8', '#5A8DFA'],
    '--color-icon-accent': ['#1D4ED8', '#5A8DFA'],
    '--color-info': ['#1D4ED8', '#2563EB'],

    // Everything else (backgrounds, text, borders, status colors, radii) comes from neutral unchanged

    // Marketing type scale (Hallmark layout.md, at 1440): display 84, statement 60, section 52,
    // item title 25, lead 21, body 16. One heading weight (600); body 400.
    '--text-display-1-size': 'clamp(3rem, 2.2rem + 3.4vw, 5.25rem)',
    '--text-display-1-leading': '1.02',
    '--text-display-1-weight': 'var(--font-weight-semibold)',
    '--text-display-2-size': 'clamp(2.25rem, 1.75rem + 2.25vw, 3.75rem)',
    '--text-display-2-leading': '1.08',
    '--text-display-2-weight': 'var(--font-weight-semibold)',
    '--text-display-3-size': 'clamp(2.125rem, 1.75rem + 1.7vw, 3.25rem)',
    '--text-display-3-leading': '1.1',
    '--text-display-3-weight': 'var(--font-weight-semibold)',
    '--text-heading-3-size': '1.5625rem',
    '--text-heading-3-leading': '1.25',
    '--text-heading-3-weight': 'var(--font-weight-semibold)',
    '--text-large-size': '1.3125rem',
    '--text-large-leading': '1.5',
    '--text-large-weight': 'var(--font-weight-normal)',
    '--text-body-leading': '1.6',
  },
  components: {
    // Google Sans reads best tightened at large sizes
    heading: {
      base: {letterSpacing: '-0.015em'},
      'type:display-1': {letterSpacing: '-0.035em'},
      'type:display-2': {letterSpacing: '-0.03em'},
      'type:display-3': {letterSpacing: '-0.025em'},
    },
    // Fields and buttons are pills, matching the landing page
    'text-input': {
      base: {borderRadius: '9999px', paddingInline: '1.125rem'},
    },
    button: {
      base: {borderRadius: '9999px'},
    },
    // Dropdowns match the text fields
    selector: {
      base: {borderRadius: '9999px', paddingInline: '1.125rem'},
    },
    // Search fields are pills with a roomy, rounded results panel
    typeahead: {
      base: {borderRadius: '9999px', minHeight: '3rem', paddingInline: '1.125rem'},
    },
    'typeahead-popup': {
      base: {borderRadius: '1.25rem', padding: '0.375rem'},
    },
    'typeahead-option': {
      base: {borderRadius: '0.875rem'},
    },
    // The current page in the side menu is a solid Campus Blue row
    'side-nav-item': {
      'selected:selected': {backgroundColor: 'var(--color-accent)', color: 'var(--color-on-accent)'},
    },
  },
});
