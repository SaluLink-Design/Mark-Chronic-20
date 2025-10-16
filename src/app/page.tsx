"use client";
import Image from "next/image";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    const timeout = setTimeout(() => {
      router.push("/assessment");
    }, 1200);
    return () => clearTimeout(timeout);
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="flex flex-col items-center gap-6">
        <Image
          src="/logo-salulink.svg"
          alt="SaluLink"
          width={200}
          height={40}
          className="opacity-90"
          priority
        />
        <div className="h-2 w-40 rounded bg-black/10 dark:bg-white/20 overflow-hidden">
          <div className="h-full w-1/2 animate-pulse brand-bar" />
        </div>
      </div>
    </div>
  );
}
