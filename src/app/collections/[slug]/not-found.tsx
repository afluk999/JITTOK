import Link from "next/link";

export default function CollectionNotFound() {
  return <main style={{ minHeight: "75vh", background: "white", padding: "150px 24px", color: "#111", textAlign: "center" }}>
    <h1>Collection not found</h1>
    <Link href="/collections" style={{ color: "#111" }}>Back to Collections</Link>
  </main>;
}
