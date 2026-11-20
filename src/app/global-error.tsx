"use client";

import "./globals.css";

/** Last resort: the shared layout itself failed, so this page brings its own document. */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body className="bg-background text-foreground">
        <main role="alert" style={{ maxWidth: "36rem", margin: "0 auto", padding: "4rem 1rem", fontFamily: "system-ui, sans-serif" }}>
          <h1 style={{ fontSize: "1.25rem", fontWeight: 700 }}>Athena could not start</h1>
          <p style={{ marginTop: "0.75rem", lineHeight: 1.5 }}>
            Something went wrong while loading the application. Your saved demo data has not been changed. Try again, and if it still does not load, reload the page.
          </p>
          <button type="button" onClick={() => retry()} style={{ marginTop: "1rem", padding: "0.5rem 1rem", fontWeight: 600, border: "1px solid #00245e", borderRadius: "0.5rem", background: "#00245e", color: "#fff" }}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
