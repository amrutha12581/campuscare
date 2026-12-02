import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { useLocation, useNavigate } from 'react-router-dom'
import { Category, api } from '../api/client'
import { useAuth } from '../auth/AuthProvider'
import { validateComplaintDraft, validateImageSelection, sanitizedLength } from '../utils/complaintValidation'

const studentOptions: { value: Category; label: string; helper: string }[] = [
  { value: 'ACADEMIC', label: 'Academic', helper: 'Sent to your current Proctor. A current Proctor assignment is required.' },
  { value: 'DEPARTMENT', label: 'Department', helper: 'Sent to the HOD for your department.' },
  { value: 'INFRASTRUCTURE', label: 'Infrastructure', helper: 'Sent to the HOD for your department.' },
  { value: 'OTHER', label: 'Other', helper: 'Sent to the Principal.' },
]
const staffOptions: { value: Category; label: string; helper: string }[] = [
  { value: 'STUDENT_RELATED', label: 'Student-related', helper: 'Look up and confirm a student. Sent to their current Proctor, or their department HOD if no Proctor is assigned.' },
  { value: 'DEPARTMENT', label: 'Department', helper: 'Sent to the HOD for your department.' },
  { value: 'INFRASTRUCTURE', label: 'Infrastructure', helper: 'Sent to the HOD for your department.' },
  { value: 'OTHER', label: 'Other', helper: 'Sent to the Principal.' },
]

export default function NewComplaintPage() {
  const { user, token } = useAuth()
  const navigate = useNavigate()
  const isStudent = user?.role === 'STUDENT'
  const options = isStudent ? studentOptions : staffOptions
  const [category, setCategory] = useState<Category>(isStudent ? 'ACADEMIC' : 'STUDENT_RELATED')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [fileError, setFileError] = useState('')
  const [targetUsn, setTargetUsn] = useState('')
  const [confirmedStudent, setConfirmedStudent] = useState<{ usn: string; name: string } | null>(null)
  const [lookupError, setLookupError] = useState('')
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({})
  const previewUrls = useMemo(() => files.map((file) => ({ file, url: URL.createObjectURL(file) })), [files])
  const lookup = useMutation({ mutationFn: () => api.students.lookup(targetUsn.trim().toUpperCase(), token!) })
  const submitComplaint = useMutation({ mutationFn: (data: FormData) => api.complaints.submit(data, token!) })

  useEffect(() => () => previewUrls.forEach(({ url }) => URL.revokeObjectURL(url)), [previewUrls])

  function updateFiles(event: ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.target.files || [])
    const error = validateImageSelection(selected)
    if (error) {
      setFileError(error)
      setFiles([])
      event.target.value = ''
      return
    }
    setFileError('')
    setFiles(selected)
  }

  async function confirmTarget() {
    setLookupError('')
    setConfirmedStudent(null)
    try {
      const result = await lookup.mutateAsync()
      setConfirmedStudent(result)
    } catch (error) {
      setLookupError(error instanceof Error ? error.message : 'Student lookup failed.')
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const errors = validateComplaintDraft({ title, description, category, targetUsn, targetConfirmed: Boolean(confirmedStudent && confirmedStudent.usn === targetUsn.trim().toUpperCase()) })
    const imageProblem = validateImageSelection(files)
    setFileError(imageProblem || '')
    setValidationErrors(errors)
    if (Object.keys(errors).length || imageProblem) return
    const body = new FormData()
    body.append('title', title)
    body.append('description', description)
    body.append('category', category)
    if (category === 'STUDENT_RELATED' && confirmedStudent) body.append('target_usn', confirmedStudent.usn)
    files.forEach((file) => body.append('images', file))
    try {
      const complaint = await submitComplaint.mutateAsync(body)
      navigate('/complaints/submitted', { replace: true, state: { complaintCode: complaint.complaint_code } })
    } catch {
      // QueryClient announces the API error globally. No submitted text or credential is included.
    }
  }

  return <section className="mx-auto max-w-3xl rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
    <div className="mb-7"><p className="text-xs font-bold uppercase tracking-[.15em] text-blue-700">New complaint</p><h2 className="mt-2 text-2xl font-semibold text-slate-950">Tell us what happened</h2><p className="mt-2 text-sm leading-6 text-slate-600">Your selected category determines which authority receives the complaint.</p></div>
    <form className="space-y-6" onSubmit={submit} noValidate>
      <div><label htmlFor="category" className="form-label">Category</label><select id="category" className="form-input mt-2" value={category} onChange={(event) => { const value = event.target.value as Category; setCategory(value); setConfirmedStudent(null); setLookupError(''); setValidationErrors((current) => ({ ...current, targetUsn: '' })) }}>
        {options.map((item) => <option value={item.value} key={item.value}>{item.label}</option>)}
      </select><p className="mt-2 rounded-xl bg-blue-50 px-3 py-2 text-sm leading-5 text-blue-900">{options.find((item) => item.value === category)?.helper}</p></div>

      {category === 'STUDENT_RELATED' && <section className="rounded-2xl border border-slate-200 bg-slate-50 p-4" aria-labelledby="target-student-heading">
        <h3 id="target-student-heading" className="text-sm font-semibold text-slate-900">Confirm the student</h3>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row"><div className="flex-1"><label htmlFor="target-usn" className="form-label">Student USN</label><input id="target-usn" className="form-input mt-1" autoCapitalize="characters" maxLength={128} value={targetUsn} onChange={(event) => { setTargetUsn(event.target.value.toUpperCase()); setConfirmedStudent(null); setLookupError('') }} /></div><button type="button" className="secondary-button self-end" onClick={confirmTarget} disabled={!targetUsn.trim() || lookup.isPending}>{lookup.isPending ? 'Looking up…' : 'Look up student'}</button></div>
        {confirmedStudent && <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900" role="status"><strong>{confirmedStudent.name}</strong><span className="ml-2">({confirmedStudent.usn}) confirmed</span></div>}
        {lookupError && <p role="alert" className="mt-3 text-sm text-rose-800">{lookupError}</p>}
        {validationErrors.targetUsn && <p role="alert" className="mt-2 text-sm text-rose-800">{validationErrors.targetUsn}</p>}
      </section>}

      <div><label htmlFor="title" className="form-label">Title</label><input id="title" className="form-input mt-2" minLength={5} maxLength={150} value={title} onChange={(event) => setTitle(event.target.value)} aria-describedby="title-count title-error" /><div className="mt-1 flex justify-between text-xs text-slate-500"><span>5–150 characters</span><span id="title-count">{sanitizedLength(title)} / 150</span></div>{validationErrors.title && <p id="title-error" role="alert" className="mt-1 text-sm text-rose-800">{validationErrors.title}</p>}</div>
      <div><label htmlFor="description" className="form-label">Description</label><textarea id="description" className="form-input mt-2 min-h-36 resize-y" minLength={20} maxLength={4000} value={description} onChange={(event) => setDescription(event.target.value)} aria-describedby="description-count description-error" /><div className="mt-1 flex justify-between text-xs text-slate-500"><span>20–4000 characters</span><span id="description-count">{sanitizedLength(description)} / 4000</span></div>{validationErrors.description && <p id="description-error" role="alert" className="mt-1 text-sm text-rose-800">{validationErrors.description}</p>}</div>

      <div><label htmlFor="images" className="form-label">Images (optional)</label><p className="mt-1 text-xs text-slate-500">JPG, PNG, or WEBP · up to 5 MB each · maximum 3 images</p><input id="images" type="file" accept="image/jpeg,image/png,image/webp" capture="environment" multiple onChange={updateFiles} className="mt-3 block w-full rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3 text-sm text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-100 file:px-3 file:py-2 file:font-semibold file:text-blue-900" />
        {fileError && <p role="alert" className="mt-2 text-sm text-rose-800">{fileError}</p>}
        {previewUrls.length > 0 && <ul aria-label="Image previews" className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">{previewUrls.map(({ file, url }) => <li key={`${file.name}-${file.lastModified}`} className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50"><img src={url} alt={`Preview: ${file.name}`} className="h-32 w-full object-cover" /><p className="truncate px-3 py-2 text-xs text-slate-600">{file.name}</p></li>)}</ul>}
      </div>

      {submitComplaint.error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900">{submitComplaint.error.message}</p>}
      <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row"><button type="button" className="secondary-button" onClick={() => navigate('/complaints')}>Cancel</button><button className="primary-button" disabled={submitComplaint.isPending}>{submitComplaint.isPending ? 'Submitting…' : 'Submit complaint'}</button></div>
    </form>
  </section>
}

export function ComplaintSubmittedPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const complaintCode = (location.state as { complaintCode?: string } | null)?.complaintCode
  return <section className="mx-auto max-w-xl rounded-3xl border border-emerald-200 bg-white p-7 text-center shadow-sm sm:p-10"><div aria-hidden="true" className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-100 text-2xl font-bold text-emerald-800">✓</div><h2 className="mt-5 text-2xl font-semibold text-slate-950">Complaint submitted</h2><p className="mt-2 text-sm leading-6 text-slate-600">Your complaint has been recorded and routed. Use this reference when discussing it with your college.</p><p className="mt-4 rounded-xl bg-slate-50 px-4 py-3 font-mono text-lg font-semibold text-slate-900">{complaintCode || 'Reference unavailable'}</p><button className="primary-button mt-6" onClick={() => navigate('/complaints')}>View my complaints</button></section>
}
