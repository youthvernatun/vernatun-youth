import Image from "next/image";
import Link from "next/link";

type BrandLogoProps = Readonly<{
    size?: "sm" | "md" | "lg";
    showWordmark?: boolean;
    href?: string;
}>;

const sizeClass = {
    sm: "h-11 w-11",
    md: "h-[52px] w-[52px]",
    lg: "h-24 w-24 md:h-28 md:w-28",
} as const;

export function BrandLogo({
    size = "md",
    showWordmark = true,
    href = "/home",
}: BrandLogoProps): React.ReactElement {
    const dim = size === "sm" ? 44 : size === "lg" ? 96 : 52;
    const inner = (
        <>
            <Image
                src="/logo.png"
                alt="Vernatun Youth"
                width={dim}
                height={dim}
                className={`${sizeClass[size]} shrink-0 object-contain drop-shadow-lg`}
                priority={size === "lg"}
            />
            {showWordmark ? (
                <span className="flex flex-col leading-none">
                    <span className="text-[0.65rem] font-extrabold uppercase tracking-[0.25em] text-brand-orange md:text-xs">
                        Vernatun
                    </span>
                    <span className="text-lg font-extrabold uppercase tracking-wide text-white md:text-xl">
                        Youth
                    </span>
                </span>
            ) : null}
        </>
    );

    return (
        <Link
            href={href}
            className="flex items-center gap-3 outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-brand-orange focus-visible:ring-offset-2 focus-visible:ring-offset-brand-navy"
        >
            {inner}
        </Link>
    );
}
