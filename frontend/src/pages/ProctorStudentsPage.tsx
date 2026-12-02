import { FormEvent, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError, api } from '../api/client'
import { useAuth } from '../auth/AuthProvider'

export default function ProctorStudentsPage() {
  const { token } = useAuth()
  const cache = useQueryClient()
  const [query, setQuery] = useState('')
  const [usn, setUsn] = useState('')
  const [selected, setSelected] = useState<{ usn: string; name: string; already_assigned: boolean } | null>(null)
  const [removeTarget, setRemoveTarget] = useState<{ usn: string; name: string } | null>(null)
  const [error, setError] = useState('')
  const roster = useQuery({ queryKey: ['proctor-students', token, query], queryFn: () => api.proctor.students(token!, query), enabled: Boolean(token) })
  const lookup = useMutation({ mutationFn: (value: string) => api.proctor.searchStudents(token!, value) })
  const add = useMutation({ mutationFn: (value: string) => api.proctor.addStudent(token!, value), onSuccess: async () => { setSelected(null); setUsn(''); setError(''); await cache.invalidateQueries({ queryKey: ['proctor-students'] }) } })
  const remove = useMutation({ mutationFn: (value: string) => api.proctor.removeStudent(token!, value), onSuccess: async () => { setRemoveTarget(null); setError(''); await cache.invalidateQueries({ queryKey: ['proctor-students'] }); await cache.invalidateQueries({ queryKey: ['dashboard'] }) } })

  async function findStudent(event: FormEvent) {
    event.preventDefault(); setSelected(null); setError('')
    if (!usn.trim()) return
    try {
      const matches = await lookup.mutateAsync(usn.trim().toUpperCase())
      const exact = matches.find((item) => item.usn === usn.trim().toUpperCase())
      if (!exact) { setError('No matching student was found in your department.'); return }
      setSelected(exact)
    } catch (caught) { setError(caught instanceof ApiError ? caught.message : 'Student lookup failed.') }
  }
  async function addStudent() { if (!selected || selected.already_assigned) return; try { await add.mutateAsync(selected.usn) } catch (caught) { setError(caught instanceof Error ? caught.message : 'The student could not be assigned.') } }

  return <div className="space-y-5">
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="text-xl font-semibold text-slate-950">My students</h2><p className="mt-1 text-sm text-slate-600">Manage current student assignments in your department.</p><form onSubmit={findStudent} className="mt-4 flex flex-col gap-2 sm:flex-row"><div className="flex-1"><label htmlFor="student-usn" className="form-label">Add a student by USN</label><input id="student-usn" className="form-input mt-1" value={usn} onChange={(e) => { setUsn(e.target.value.toUpperCase()); setSelected(null); setError('') }} autoCapitalize="characters" maxLength={128} /></div><button className="secondary-button self-end" disabled={!usn.trim() || lookup.isPending}>{lookup.isPending ? 'Looking up…' : 'Find student'}</button></form>
      {selected && <div className="mt-3 flex flex-col gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 sm:flex-row sm:items-center sm:justify-between"><p className="text-sm text-blue-950"><strong>{selected.name}</strong> · {selected.usn}{selected.already_assigned && <span className="ml-2 font-semibold">Already assigned</span>}</p><button type="button" className="primary-button" disabled={selected.already_assigned || add.isPending} onClick={addStudent}>{add.isPending ? 'Adding…' : 'Add student'}</button></div>}
      {error && <p role="alert" className="mt-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
    </section>
    <section aria-label="Current student assignments" className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between"><div><h3 className="font-semibold text-slate-950">Current assignments</h3><p className="text-sm text-slate-500">{roster.data?.length || 0} student{roster.data?.length === 1 ? '' : 's'}</p></div><div><label htmlFor="roster-search" className="sr-only">Search USN or student name</label><input id="roster-search" className="form-input py-2" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search USN or name" /></div></div>
      {roster.isPending ? <p role="status" className="p-8 text-center text-sm text-slate-600">Loading your students…</p> : roster.isError ? <p role="alert" className="p-6 text-sm text-rose-800">Your roster could not be loaded.</p> : roster.data.length === 0 ? <p className="p-8 text-center text-sm text-slate-600">No current students match this search.</p> : <ul className="divide-y divide-slate-100">{roster.data.map((student) => <li key={student.usn} className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5"><div><p className="font-semibold text-slate-900">{student.name}</p><p className="mt-1 font-mono text-sm text-slate-600">{student.usn}</p></div><button className="secondary-button border-rose-200 text-rose-800 hover:bg-rose-50" onClick={() => setRemoveTarget(student)}>Remove assignment</button></li>)}</ul>}
    </section>
    {removeTarget && <div className="fixed inset-0 z-40 grid place-items-center bg-slate-950/50 p-4"><section role="alertdialog" aria-modal="true" aria-labelledby="remove-student-title" aria-describedby="remove-student-description" className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"><h2 id="remove-student-title" className="text-xl font-semibold text-slate-950">Remove this student?</h2><p id="remove-student-description" className="mt-3 text-sm leading-6 text-slate-600">Remove {removeTarget.name} ({removeTarget.usn}) from your current roster? The student's complaints and history will be kept.</p><div className="mt-6 flex justify-end gap-3"><button className="secondary-button" onClick={() => setRemoveTarget(null)} disabled={remove.isPending}>Cancel</button><button className="primary-button bg-rose-700 hover:bg-rose-800" disabled={remove.isPending} onClick={() => remove.mutate(removeTarget.usn)}>{remove.isPending ? 'Removing…' : 'Remove assignment'}</button></div></section></div>}
  </div>
}
