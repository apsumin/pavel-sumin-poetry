import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center">
      <h1 className="font-serif text-3xl text-ink dark:text-paper2">
        Страница не найдена
      </h1>
      <Link
        href="/"
        className="rounded-lg border border-accent/60 px-6 py-2 text-sm font-semibold text-accent hover:bg-accent/10"
      >
        На главную
      </Link>
    </div>
  );
}
