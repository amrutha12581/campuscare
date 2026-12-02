import React from 'react'
import ReactDOM from 'react-dom/client'
import { QueryClient, QueryClientProvider, MutationCache, QueryCache } from '@tanstack/react-query'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import './index.css'
import { ToastProvider } from './toast/ToastProvider'
import { messageForError, publishToast } from './toast/toastEvents'

const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: (error) => publishToast({ message: messageForError(error), kind: 'error' }) }),
  mutationCache: new MutationCache({ onError: (error) => publishToast({ message: messageForError(error), kind: 'error' }) }),
  defaultOptions: { queries: { retry: false, staleTime: 30_000 } },
})

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <ToastProvider><BrowserRouter><App /></BrowserRouter></ToastProvider>
    </QueryClientProvider>
  </React.StrictMode>,
)
