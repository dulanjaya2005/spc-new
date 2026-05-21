import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { AppLayout } from '@/components/layout/AppLayout'
import { AuthGuard } from '@/components/layout/AuthGuard'
import { ToastContainer } from '@/components/ui'
import { LoginPage } from '@/pages/Login'
import { Dashboard } from '@/pages/Dashboard'
import { Inventory } from '@/pages/Inventory'
import { Recipes } from '@/pages/Recipes'
import { Production } from '@/pages/Production'
import { Packaging } from '@/pages/Packaging'
import { Sales } from '@/pages/Sales'
import { Staff } from '@/pages/Staff'
import { Alerts } from '@/pages/Alerts'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30_000, refetchOnWindowFocus: true },
  },
})

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<AuthGuard />}>
            <Route element={<AppLayout />}>
              <Route path="/"           element={<Dashboard />} />
              <Route path="/inventory"  element={<Inventory />} />
              <Route path="/recipes"    element={<Recipes />} />
              <Route path="/production" element={<Production />} />
              <Route path="/packaging"  element={<Packaging />} />
              <Route path="/sales"      element={<Sales />} />
              <Route path="/staff"      element={<Staff />} />
              <Route path="/alerts"     element={<Alerts />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <ToastContainer />
      </BrowserRouter>
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  )
}

export default App
