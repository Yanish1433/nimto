export default async function WeddingPage({ params }: PageProps<"/w/[slug]">) {
  const { slug } = await params;
  return (
    <main>
      <h1>{`Wedding: ${slug}`}</h1>
    </main>
  );
}
