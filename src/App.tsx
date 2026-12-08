import { lazy, Suspense } from 'react'
import { HashRouter, Route, Routes } from 'react-router'
import { Shell } from '@/components/layout/Shell'
import Home from '@/pages/Home'
import PostPage from '@/pages/PostPage'
const KitPage = lazy(() => import('@/pages/KitPage'))

export default function App() {
  return (
    <HashRouter>
      <Shell>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/post/:slug" element={<PostPage />} />
          <Route path="/kit" element={<Suspense fallback={null}><KitPage /></Suspense>} />
          <Route path="*" element={<PostPage />} />
        </Routes>
      </Shell>
    </HashRouter>
  )
}
