import Link from "next/link";

export default function Brand() {
  return <Link href="/" className="inline-flex items-center gap-2 text-2xl font-bold tracking-tight text-[#103e35]">
    <svg width="36" height="36" viewBox="0 0 40 40" aria-hidden>
      <rect width="40" height="40" rx="11" fill="currentColor" />
      <path fill="#dafa8d" d="M8 10h7l7 10-7 10H8l7-10zm16 0h8l-7 9-4-5zm1 11 7 9h-8l-3-4z"/>
    </svg>InvoX
  </Link>;
}
