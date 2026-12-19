import { Inter } from 'next/font/google';

// Only the production branch of the layout imports this module. Next's font
// loader runs at compilation time, before React can conditionally render it.
export const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});
