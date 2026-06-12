import type { ReactNode } from 'react';
import {
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  isRouteErrorResponse,
} from 'react-router';

export function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <meta name="theme-color" content="#f6f1e7" />
        <meta name="description" content="Online Stone marketplace" />
        <link rel="icon" href="/favicon.ico" />
        <title>Online Stone</title>
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export function HydrateFallback() {
  return (
    <div role="status" aria-live="polite">
      Loading...
    </div>
  );
}

export function ErrorBoundary({ error }: { error: unknown }) {
  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : 'The page could not be loaded.';

  return (
    <main>
      <h1>Something went wrong</h1>
      <p>{message}</p>
      <a href="/">Return to the storefront</a>
    </main>
  );
}

export default function Root() {
  return <Outlet />;
}
