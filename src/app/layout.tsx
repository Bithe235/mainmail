import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'SketchMail - Your Hand-Drawn Email Client',
  description: 'A beautiful email client with a 2D sketch art style',
};

// Intercept and silence unhandled promise rejections & errors leaking from third-party browser extensions
const extensionErrorSilencer = `
  (function() {
    if (typeof window === 'undefined') return;

    function isExtensionError(msg, stack, filename) {
      var s = String(stack || '');
      var f = String(filename || '');
      var m = String(msg || '');
      return (
        s.indexOf('chrome-extension://') !== -1 ||
        s.indexOf('moz-extension://') !== -1 ||
        s.indexOf('safari-extension://') !== -1 ||
        f.indexOf('chrome-extension://') !== -1 ||
        f.indexOf('moz-extension://') !== -1 ||
        m.indexOf('M_ID') !== -1 ||
        m.indexOf('bis_') !== -1
      );
    }

    window.addEventListener('unhandledrejection', function(event) {
      var reason = event && event.reason;
      var stack = (reason && reason.stack) ? reason.stack : '';
      var msg = (reason && reason.message) ? reason.message : String(reason || '');
      if (isExtensionError(msg, stack, '')) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }, true);

    window.addEventListener('error', function(event) {
      if (isExtensionError(event.message, event.error ? event.error.stack : '', event.filename)) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }, true);
  })();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{ __html: extensionErrorSilencer }}
          suppressHydrationWarning
        />
      </head>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
