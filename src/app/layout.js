import "./globals.css";

export const metadata = {
  title: "EduSpark | One Platform. Every Department. Every B.Tech Year.",
  description:
    "An integrated academic learning, student-support, and examination-preparation platform for B.Tech students.",
};

/**
 * Root application layout enforcing EduSpark's light-theme baseline
 * with zero external font network dependencies.
 * @param {{ children: import("react").ReactNode }} props
 */
export default function RootLayout({ children }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-background text-foreground">
        {children}
      </body>
    </html>
  );
}
