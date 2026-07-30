import Link from "next/link";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col justify-center px-6 py-16">
      <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
        Каркас проекта
      </p>
      <h1 className="text-4xl font-bold tracking-tight text-slate-950">Каталог компаний</h1>
      <p className="mt-4 max-w-2xl text-lg text-slate-600">
        Бизнес-логика и подключение PostgreSQL будут добавлены на следующих этапах согласно
        утверждённой архитектуре.
      </p>
      <Link
        className="mt-8 w-fit rounded-md bg-slate-900 px-4 py-2 font-medium text-white hover:bg-slate-700"
        href="/companies"
      >
        Открыть раздел компаний
      </Link>
    </main>
  );
}
