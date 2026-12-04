import Link from 'next/link';

interface BrandLogoProps {
  onClick?: () => void;
  href?: string;
}

export default function BrandLogo({ onClick, href = '/' }: BrandLogoProps) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="flex items-center gap-2 sm:gap-2.5 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 rounded-xl"
    >
      <img
        src="/logo.png"
        alt="Logo Jajak Awak"
        className="w-12 h-10 sm:w-14 sm:h-12 object-contain mix-blend-multiply shrink-0"
      />
      <span className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight whitespace-nowrap">
        Jajak Awak
      </span>
    </Link>
  );
}