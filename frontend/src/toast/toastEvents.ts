export type ToastPayload = { message: string; kind: 'success' | 'error' }

export function publishToast(payload: ToastPayload): void {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('campuscare:toast', { detail: payload }))
}

export function messageForError(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.'
}
