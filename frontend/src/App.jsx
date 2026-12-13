import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider } from './context/AuthContext.jsx'
import { CityProvider } from './context/CityContext.jsx'
import { AdminRoute, ProtectedRoute } from './routes/ProtectedRoute'
import ScrollToTop from './components/layout/ScrollToTop'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import ExplorePage from './pages/ExplorePage'
import BookingsPage from './pages/BookingsPage'
import AdminPage from './pages/AdminPage'
import NotFoundPage from './pages/NotFoundPage'
import UnauthorizedPage from './pages/UnauthorizedPage'
import CheckoutPage from './pages/CheckoutPage'
import PaymentSuccessPage from './pages/PaymentSuccessPage'
import PaymentFailurePage from './pages/PaymentFailurePage'
import PaymentHistoryPage from './pages/PaymentHistoryPage'
import AllEventsPage from './pages/AllEventsPage'
import EventDetailsPage from './pages/EventDetailsPage'
import ProfilePage from './pages/ProfilePage'
import MoviesPage from './pages/MoviesPage'
import MovieDetailPage from './pages/MovieDetailPage'
import ComedyPage from './pages/ComedyPage'
import ArtistPage from './pages/ArtistPage'
import './App.css'

export default function App() {
  return (
    <AuthProvider>
      <CityProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/" element={<ExplorePage />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/bookings" element={<BookingsPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/payment/success" element={<PaymentSuccessPage />} />
              <Route path="/payment/failure" element={<PaymentFailurePage />} />
              <Route path="/payments" element={<PaymentHistoryPage />} />
              <Route element={<AdminRoute />}>
                <Route path="/admin" element={<AdminPage />} />
              </Route>
            </Route>
            <Route path="/events" element={<AllEventsPage />} />
            <Route path="/events/:id" element={<EventDetailsPage />} />
            <Route path="/movies" element={<MoviesPage />} />
            <Route path="/movies/:id" element={<MovieDetailPage />} />
            <Route path="/comedy" element={<ComedyPage />} />
            <Route path="/artists/:slug" element={<ArtistPage />} />
            <Route path="/unauthorized" element={<UnauthorizedPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </BrowserRouter>
      </CityProvider>
      <Toaster position="top-right" />
    </AuthProvider>
  )
}
