import Link from "next/link";

export default function Brand() {
  return <Link href="/" className="inline-flex items-center gap-2 text-xl font-semibold tracking-tight">
    <svg width="30" height="30" viewBox="0 0 40 40" aria-hidden>
      <rect width="40" height="40" rx="11" fill="#0071e3" />
      <path fill="#ffffff" d="M8 10h7l7 10-7 10H8l7-10zm16 0h8l-7 9-4-5zm1 11 7 9h-8l-3-4z"/>
    </svg>InvoX
  </Link>;
}
