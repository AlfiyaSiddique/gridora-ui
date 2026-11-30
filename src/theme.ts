import { createTheme, type MantineColorsTuple } from '@mantine/core';

import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/500.css';
import '@fontsource/ibm-plex-sans/600.css';
import '@fontsource/ibm-plex-sans/700.css';
import '@fontsource/ibm-plex-mono/500.css';
import '@fontsource/ibm-plex-mono/600.css';

// Gridora indigo: deliberately distinct from the green/red/amber that carry
// meaning on the floor map, so brand colour never reads as a stock state.
const brand: MantineColorsTuple = [
  '#eef1ff', '#dce1fd', '#b5c0f6', '#8b9cf1', '#6a7fec', '#566de9', '#4b63e9', '#3c53cf', '#3349ba', '#263ea4',
];

// Deep ink used for the navigation shell.
const ink: MantineColorsTuple = [
  '#f2f4f7', '#e4e7ec', '#d0d5dd', '#98a2b3', '#667085', '#475467', '#344054', '#1d2939', '#151f30', '#101828',
];

export const theme = createTheme({
  primaryColor: 'brand',
  primaryShade: 6,
  colors: { brand, ink },
  fontFamily: '"IBM Plex Sans", system-ui, -apple-system, "Segoe UI", sans-serif',
  fontFamilyMonospace: '"IBM Plex Mono", ui-monospace, "SFMono-Regular", Menlo, monospace',
  headings: { fontFamily: '"IBM Plex Sans", system-ui, sans-serif', fontWeight: '600' },
  defaultRadius: 'md',
  cursorType: 'pointer',
  components: {
    Button: { defaultProps: { fw: 600 } },
    Card: { defaultProps: { withBorder: true, radius: 'lg', padding: 'lg' } },
    Modal: { defaultProps: { radius: 'lg', centered: true, overlayProps: { backgroundOpacity: 0.45, blur: 2 } } },
    Badge: { defaultProps: { radius: 'sm' } },
  },
});
