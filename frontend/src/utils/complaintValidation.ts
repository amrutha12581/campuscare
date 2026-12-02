import { Category } from '../api/client'

export type ComplaintDraft = { title: string; description: string; category: Category; targetUsn?: string; targetConfirmed?: boolean }
export type ImageValidationFile = Pick<File, 'name' | 'type' | 'size'>

export function sanitizedLength(value: string): number {
  const withoutActiveBlocks = value.replace(/<\s*(script|style)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
  const withoutMarkup = withoutActiveBlocks.replace(/<[^>]*>/g, '')
  return withoutMarkup.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g, '').trim().length
}

export function validateImageSelection(files: ImageValidationFile[], existingCount = 0): string | null {
  if (files.length + existingCount > 3) return 'A complaint can have no more than 3 images.'
  for (const file of files) {
    if (file.size > 5 * 1024 * 1024) return `${file.name}: each image must be 5 MB or smaller.`
    const extension = file.name.toLowerCase().split('.').pop()
    const valid = (file.type === 'image/jpeg' && ['jpg', 'jpeg'].includes(extension || ''))
      || (file.type === 'image/png' && extension === 'png')
      || (file.type === 'image/webp' && extension === 'webp')
    if (!valid) return `${file.name}: use a JPG, PNG, or WEBP image whose extension matches its file type.`
  }
  return null
}

export function validateComplaintDraft(draft: ComplaintDraft): Record<string, string> {
  const errors: Record<string, string> = {}
  const titleLength = sanitizedLength(draft.title)
  const descriptionLength = sanitizedLength(draft.description)
  if (titleLength < 5 || titleLength > 150) errors.title = 'Title must be between 5 and 150 characters.'
  if (descriptionLength < 20 || descriptionLength > 4000) errors.description = 'Description must be between 20 and 4000 characters.'
  if (draft.category === 'STUDENT_RELATED' && !draft.targetConfirmed) errors.targetUsn = 'Look up and confirm the student before submitting.'
  return errors
}
