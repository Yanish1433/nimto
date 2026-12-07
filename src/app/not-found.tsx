// The 404 page uses the self-hosted brand fonts (.nm-brand, src/app/globals.css). Loading Anek through
// next/font here made every page preload its 252 KB Devanagari file, because the root not-found is part of
// every route's tree.
export default function NotFound() {
  return (
    <main className="nm-brand font-body mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 text-center">
      <h1 className="text-h3 font-semibold">Page not found</h1>
      <p className="mt-2 text-body">We couldn&rsquo;t find this page. Check the link you were sent.</p>
    </main>
  );
}
