import { MotionConfig } from 'framer-motion'
import { Component, StrictMode, lazy, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { Button, Toaster } from './components/ui'
import './index.css'
import { ready, resetDemo } from './lib/store'
import Home from './pages/Home'
import { ArticlePage, DemoPage, InsightsPage, NotFound } from './pages/Reading'

const Doctors = lazy(() => import('./pages/Doctors'))
const DoctorProfile = lazy(() => import('./pages/DoctorProfile'))
const Book = lazy(() => import('./pages/Book'))
const Track = lazy(() => import('./pages/Track'))
const AdminShell = lazy(() => import('./admin/Shell'))
const Overview = lazy(() => import('./admin/Overview'))
const Appointments = lazy(() => import('./admin/Appointments'))
const CalendarView = lazy(() => import('./admin/CalendarView'))
const Patients = lazy(() => import('./admin/Patients'))
const DoctorsAdmin = lazy(() => import('./admin/DoctorsAdmin'))
const Analytics = lazy(() => import('./admin/Analytics'))

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError = () => ({ failed: true })
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="grid min-h-dvh place-items-center bg-mist p-6 text-center">
        <div>
          <h1 className="title text-3xl">This page stopped working</h1>
          <p className="mt-3 text-muted">Reload to try again. If it keeps happening, reset the demo data.</p>
          <div className="mt-6 flex justify-center gap-3"><Button onClick={() => location.reload()}>Reload</Button><Button variant="outline" onClick={() => { resetDemo(); location.assign('/') }}>Reset demo data</Button></div>
        </div>
      </main>
    )
  }
}

void ready.then(() => createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Boundary>
      <MotionConfig reducedMotion="user">
        <BrowserRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Home />} />
              <Route path="doctors" element={<Doctors />} />
              <Route path="doctors/:id" element={<DoctorProfile />} />
              <Route path="book" element={<Book />} />
              <Route path="track" element={<Track />} />
              <Route path="insights" element={<InsightsPage />} />
              <Route path="insights/:slug" element={<ArticlePage />} />
              <Route path="about-this-demo" element={<DemoPage />} />
              <Route path="*" element={<NotFound />} />
            </Route>
            <Route path="admin" element={<AdminShell />}>
              <Route index element={<Overview />} />
              <Route path="appointments" element={<Appointments />} />
              <Route path="calendar" element={<CalendarView />} />
              <Route path="patients" element={<Patients />} />
              <Route path="doctors" element={<DoctorsAdmin />} />
              <Route path="analytics" element={<Analytics />} />
              <Route path="*" element={<Overview />} />
            </Route>
          </Routes>
        </BrowserRouter>
        <Toaster />
      </MotionConfig>
    </Boundary>
  </StrictMode>,
))
