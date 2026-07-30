"use client";

interface CompaniesErrorProps {
  readonly reset: () => void;
}

export default function CompaniesError({ reset }: CompaniesErrorProps) {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl items-center px-6 py-16">
      <div className="w-full rounded-xl border border-red-200 bg-white p-8 text-center shadow-sm">
        <h1 className="text-2xl font-bold text-slate-950">Не удалось загрузить компании</h1>
        <p className="mt-2 text-sm text-slate-600">
          Проверьте подключение к базе данных и повторите запрос.
        </p>
        <button
          className="mt-6 rounded-md bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700"
          onClick={reset}
          type="button"
        >
          Повторить
        </button>
      </div>
    </main>
  );
}
