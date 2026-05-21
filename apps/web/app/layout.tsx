import type { Metadata, Viewport } from "next";
import { Montserrat, Noto_Sans_Armenian } from "next/font/google";
import { Nav } from "@/components/Nav";
import { AuthBootstrap } from "@/components/AuthBootstrap";
import "./globals.css";

const montserrat = Montserrat({
    subsets: ["latin"],
    variable: "--font-montserrat",
    weight: ["400", "600", "700", "800"],
    display: "swap",
});

const notoArmenian = Noto_Sans_Armenian({
    subsets: ["armenian"],
    variable: "--font-armenian",
    weight: ["400", "600", "700"],
    display: "swap",
});

export const metadata: Metadata = {
    title: "Vernatun Youth",
    description: "Երիտասարդական համայնքի հարթակ — միջոցառումներ, լուրեր, զրույցներ և այլն։",
};

export const viewport: Viewport = {
    width: "device-width",
    initialScale: 1,
    themeColor: "#05121D",
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>): React.ReactElement {
    return (
        <html lang="hy" className={`${montserrat.variable} ${notoArmenian.variable}`}>
            <body className="font-sans">
                <AuthBootstrap />
                <Nav />
                <main className="layout-main">{children}</main>
            </body>
        </html>
    );
}
