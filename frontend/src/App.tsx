export default function App() {
  return (
    <main className="min-h-screen px-6 py-10 sm:px-10">
      <div className="mx-auto max-w-5xl">
        <header className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-blue-700 text-lg font-bold text-white">C</div>
          <div><p className="text-sm font-semibold text-blue-700">CAMPUS CARE</p><p className="text-xs text-slate-500">College complaint management</p></div>
        </header>
        <section className="mt-16 rounded-3xl border border-slate-200 bg-white p-8 shadow-sm sm:p-12">
          <p className="text-sm font-semibold uppercase tracking-widest text-blue-700">A clearer way to be heard</p>
          <h1 className="mt-4 max-w-2xl text-4xl font-bold leading-tight tracking-tight text-slate-900 sm:text-5xl">Your campus concerns, moving in the right direction.</h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-slate-600">A single place to register a concern and follow its progress with the right college authority.</p>
          <div className="mt-9 flex flex-wrap gap-3"><button className="rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white">Get started</button><button className="rounded-lg border border-slate-300 px-5 py-3 font-semibold text-slate-700">How it works</button></div>
        </section>
        <p className="mt-6 text-center text-sm text-slate-500">This starter page is ready for the student and staff portal.</p>
      </div>
    </main>
  )
}
