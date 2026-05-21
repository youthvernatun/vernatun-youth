import Image from "next/image";
import Link from "next/link";

export default function LandingPage(): React.ReactElement {
    return (
        <div className="relative -mx-4 overflow-hidden rounded-3xl border border-brand-border bg-hero-slant bg-orange-glow md:-mx-6">
            <div
                className="absolute -right-20 -top-20 h-64 w-64 rounded-full border-4 border-brand-orange/20 md:h-96 md:w-96"
                aria-hidden
            />
            <div
                className="absolute -bottom-16 -left-16 h-48 w-48 rounded-full border-2 border-brand-border/60 md:h-72 md:w-72"
                aria-hidden
            />
            <div className="relative grid gap-10 px-6 py-14 md:grid-cols-[1fr_1.1fr] md:items-center md:gap-12 md:px-10 md:py-20">
                <div className="flex justify-center md:justify-end">
                    <div className="relative">
                        <div className="absolute inset-0 rounded-full bg-brand-orange/10 blur-3xl" aria-hidden />
                        <Image
                            src="/logo.png"
                            alt=""
                            width={280}
                            height={280}
                            className="relative mx-auto h-48 w-48 object-contain drop-shadow-2xl md:h-64 md:w-64"
                            priority
                        />
                    </div>
                </div>
                <div className="space-y-6 text-center md:text-left">
                    <p className="text-xs font-bold tracking-[0.35em] text-brand-orange">Բարի գալուստ</p>
                    <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-white md:text-5xl lg:text-6xl">
                        Հավատ, ընկերություն
                        <span className="block text-brand-orange">և իրական համայնք</span>
                    </h1>
                    <p className="prose-brand mx-auto max-w-lg text-base md:mx-0 md:text-lg">
                        Ձեր կենտրոնը երիտասարդական միջոցառումների և գրանցումների, լուրերի, խմբային և
                        անձնական զրույցների, ղեկավարության հետ կապի և մեր եկեղեցական ընտանիքի մասին
                        ամեն ինչի համար։
                    </p>
                    <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-center md:justify-start">
                        <Link href="/register" className="btn-primary w-full min-w-[10rem] sm:w-auto">
                            Միանալ մեզ
                        </Link>
                        <Link href="/login" className="btn-secondary w-full min-w-[10rem] sm:w-auto">
                            Մուտք
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}
