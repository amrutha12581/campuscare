import { ChangeEvent, FormEvent, useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ApiError, Category, api } from '../api/client'
import { useAuth } from '../auth/AuthProvider'
import { validateComplaintDraft, validateImageSelection, sanitizedLength } from '../utils/complaintValidation'

const studentCategories: { value: Category; label: string }[] = [
  { value: 'ACADEMIC', label: 'Academic' }, { value: 'DEPARTMENT', label: 'Department' }, { value: 'INFRASTRUCTURE', label: 'Infrastructure' }, { value: 'OTHER', label: 'Other' },
]
const staffCategories: { value: Category; label: string }[] = [
  { value: 'STUDENT_RELATED', label: 'Student-related' }, { value: 'DEPARTMENT', label: 'Department' }, { value: 'INFRASTRUCTURE', label: 'Infrastructure' }, { value: 'OTHER', label: 'Other' },
]

export default function EditComplaintPage() {
  const { complaintId } = useParams()
  const id = Number(complaintId)
  const { token } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const query = useQuery({ queryKey: ['complaint', id], queryFn: () => api.complaints.detail(id, token!), enabled: Boolean(token) && Number.isFinite(id) })
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState<Category>('OTHER')
  const [files, setFiles] = useState<File[]>([])
  const [removed, setRemoved] = useState<number[]>([])
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const edit = useMutation({ mutationFn: (body: FormData) => api.complaints.edit(id, body, token!), onSuccess: async (complaint) => { await queryClient.invalidateQueries({ queryKey: ['complaint', id] }); await queryClient.invalidateQueries({ queryKey: ['complaints'] }); navigate(`/complaints/${complaint.id}`) } })

  useEffect(() => {
    if (!query.data) return
    setTitle(query.data.title); setDescription(query.data.description); setCategory(query.data.selected_category)
  }, [query.data])

  if (query.isPending) return <p role="status" className="rounded-2xl bg-white p-8 text-center">Loading complaint…</p>
  if (query.isError) return <p role="alert" className="rounded-xl bg-rose-50 p-4 text-rose-800">This complaint cannot be edited.</p>
  const complaint = query.data
  if (complaint.access_level !== 'READ' || complaint.is_withdrawn || complaint.status === 'RESOLVED') return <section className="rounded-2xl bg-white p-6"><h2 className="text-lg font-semibold">Editing is unavailable</h2><p className="mt-2 text-sm text-slate-600">Only your open complaints can be edited.</p><Link className="mt-4 inline-block text-blue-800 underline" to={`/complaints/${id}`}>Back to complaint</Link></section>
  const categoryLocked = complaint.status !== 'PENDING'
  const categories = complaint.complainant_role === 'STUDENT' ? studentCategories : staffCategories
  const remainingImageSlots = Math.max(0, 3 - complaint.attachments.length + removed.length)
  const visibleAttachments = complaint.attachments.filter((item) => !removed.includes(item.id))

  function updateFiles(event: ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.target.files || [])
    const problem = validateImageSelection(selected) || (selected.length > remainingImageSlots ? `You can add up to ${remainingImageSlots} more image${remainingImageSlots === 1 ? '' : 's'}.` : '')
    if (problem) { setError(problem); setFiles([]); event.target.value = ''; return }
    setError(''); setFiles(selected)
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const errors = validateComplaintDraft({ title, description, category, targetUsn: '', targetConfirmed: true })
    setFieldErrors(errors); setError('')
    if (Object.keys(errors).length) return
    const body = new FormData()
    body.append('expected_version', String(complaint.version)); body.append('title', title); body.append('description', description); body.append('category', category)
    files.forEach((file) => body.append('add_images', file)); removed.forEach((attachmentId) => body.append('remove_attachment_ids', String(attachmentId)))
    try { await edit.mutateAsync(body) } catch (caught) {
      if (caught instanceof ApiError && caught.status === 409) setError('This complaint changed since you opened it. Reload the latest version before saving.')
      else setError(caught instanceof Error ? caught.message : 'The complaint could not be saved.')
    }
  }

  return <section className="mx-auto max-w-3xl rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
    <Link to={`/complaints/${id}`} className="text-sm font-semibold text-blue-800 underline">Back to complaint</Link>
    <h2 className="mt-4 text-2xl font-semibold text-slate-950">Edit complaint</h2>
    <form onSubmit={submit} noValidate className="mt-6 space-y-5">
      <div><label htmlFor="edit-title" className="form-label">Title</label><input id="edit-title" className="form-input mt-2" maxLength={150} value={title} onChange={(e) => setTitle(e.target.value)} /><p className="mt-1 text-right text-xs text-slate-500">{sanitizedLength(title)} / 150</p>{fieldErrors.title && <p role="alert" className="text-sm text-rose-800">{fieldErrors.title}</p>}</div>
      <div><label htmlFor="edit-description" className="form-label">Description</label><textarea id="edit-description" className="form-input mt-2 min-h-36" maxLength={4000} value={description} onChange={(e) => setDescription(e.target.value)} /><p className="mt-1 text-right text-xs text-slate-500">{sanitizedLength(description)} / 4000</p>{fieldErrors.description && <p role="alert" className="text-sm text-rose-800">{fieldErrors.description}</p>}</div>
      <div><label htmlFor="edit-category" className="form-label">Category</label><select id="edit-category" className="form-input mt-2" value={category} disabled={categoryLocked} onChange={(e) => setCategory(e.target.value as Category)}>{categories.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select>{categoryLocked && <p className="mt-2 text-sm text-slate-600">Category is locked after the complaint moves to In Progress because routing has already started.</p>}</div>
      <div><p className="form-label">Attached images</p>{visibleAttachments.length ? <ul className="mt-2 space-y-2">{visibleAttachments.map((attachment) => <li key={attachment.id} className="flex items-center justify-between rounded-xl bg-slate-50 p-3 text-sm"><span className="truncate">{attachment.file_name}</span><button type="button" className="text-rose-800 underline" onClick={() => setRemoved([...removed, attachment.id])}>Remove</button></li>)}</ul> : <p className="mt-2 text-sm text-slate-500">No images attached.</p>}<label htmlFor="edit-images" className="form-label mt-4">Add images (up to {remainingImageSlots})</label><input id="edit-images" type="file" accept="image/jpeg,image/png,image/webp" capture="environment" multiple onChange={updateFiles} className="mt-2 block w-full rounded-xl border border-dashed border-slate-300 p-3 text-sm" />{files.length > 0 && <p className="mt-2 text-sm text-slate-600">{files.map((file) => file.name).join(', ')}</p>}</div>
      {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">{error}{error.includes('Reload the latest version') && <button type="button" className="ml-2 font-semibold underline" onClick={() => { setError(''); void query.refetch() }}>Reload latest</button>}</div>}
      <div className="flex justify-end gap-3"><Link to={`/complaints/${id}`} className="secondary-button">Cancel</Link><button className="primary-button" disabled={edit.isPending}>{edit.isPending ? 'Saving…' : 'Save changes'}</button></div>
    </form>
  </section>
}
