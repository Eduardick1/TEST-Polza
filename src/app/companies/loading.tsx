export default function CompaniesLoading() {
  return (
    <main className="mx-auto min-h-screen max-w-[1600px] animate-pulse px-4 py-8 sm:px-6 lg:px-8">
      <div className="h-9 w-56 rounded bg-slate-200" />
      <div className="mt-3 h-4 w-28 rounded bg-slate-200" />
      <div className="mt-8 grid gap-4 rounded-xl border border-slate-200 bg-white p-4 md:grid-cols-3">
        <div className="h-10 rounded bg-slate-100" />
        <div className="h-10 rounded bg-slate-100" />
        <div className="h-10 rounded bg-slate-200" />
      </div>
      <div className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white">
        {Array.from({ length: 10 }, (_, index) => (
          <div className="grid grid-cols-4 gap-4 border-b border-slate-100 p-4" key={index}>
            <div className="h-4 rounded bg-slate-200" />
            <div className="h-4 rounded bg-slate-100" />
            <div className="h-4 rounded bg-slate-100" />
            <div className="h-4 rounded bg-slate-100" />
          </div>
        ))}
      </div>
    </main>
  );
}
