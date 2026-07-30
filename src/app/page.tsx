import Link from "next/link";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col justify-center px-6 py-16">
      <h1 className="text-4xl font-bold tracking-tight text-slate-950">Каталог компаний</h1>
      <Link
        className="mt-8 w-fit rounded-md bg-slate-900 px-4 py-2 font-medium text-white hover:bg-slate-700"
        href="/companies"
      >
        Открыть таблицу компаний
      </Link>
    </main>
  );
}
