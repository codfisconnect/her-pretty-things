import { BrowserRouter, Routes, Route, useLocation, useParams, useSearchParams, Navigate } from 'react-router-dom'
import { Suspense, lazy, useEffect } from 'react'

// Global Context Providers
import { AuthProvider } from './context/AuthContext'
import { WishlistProvider } from './context/WishlistContext'
import { CartProvider } from './context/CartContext'

// Storefront Layout Elements (needed on first paint)
import Navbar from './components/Navbar/Navbar'
import Footer from './components/Footer/Footer'
import CartDrawer from './components/CartDrawer/CartDrawer'

// Decorative, non-critical: load after the main bundle.
const SeasonalCharacterGreeting = lazy(
  () => import('./components/SeasonalCharacterGreeting/SeasonalCharacterGreeting'),
)
const SeasonalStorefrontParticles = lazy(
  () => import('./components/SeasonalStorefrontParticles/SeasonalStorefrontParticles'),
)

// Home stays in the main bundle (landing page). Every other route is
// code-split so first load no longer downloads admin, game, checkout,
// payment, and account pages up front.
import Home from './pages/Home/Home'

const Scoops = lazy(() => import('./pages/Scoops/Scoops'))
const Jewellery = lazy(() => import('./pages/Jewellery/Jewellery'))
const Kawaii = lazy(() => import('./pages/Kawaii/Kawaii'))
const Byob = lazy(() => import('./pages/Byob/Byob'))
const PrettyPlayPage = lazy(() => import('./pages/PrettyPlay/PrettyPlayPage'))
const About = lazy(() => import('./pages/About/About'))
const Contact = lazy(() => import('./pages/Contact/Contact'))
const Shipping = lazy(() => import('./pages/Shipping/Shipping'))
const Returns = lazy(() => import('./pages/Returns/Returns'))
const ProductDetails = lazy(() => import('./pages/ProductDetails/ProductDetails'))
const Cart = lazy(() => import('./pages/Cart/Cart'))
const Wishlist = lazy(() => import('./pages/Wishlist/Wishlist'))
const Checkout = lazy(() => import('./pages/Checkout/Checkout'))
const Payment = lazy(() => import('./pages/Payment/Payment'))
const PaymentSuccess = lazy(() => import('./pages/PaymentSuccess/PaymentSuccess'))
const FAQ = lazy(() => import('./pages/FAQ/FAQ'))

// Customer Account Pages
const Login = lazy(() => import('./pages/Login/Login'))
const Register = lazy(() => import('./pages/Register/Register'))
const ForgotPassword = lazy(() => import('./pages/ForgotPassword/ForgotPassword'))
const ResetPassword = lazy(() => import('./pages/ResetPassword/ResetPassword'))
const Profile = lazy(() => import('./pages/Profile/Profile'))
const Orders = lazy(() => import('./pages/Orders/Orders'))
const CustomerOrderDetails = lazy(
  () => import('./pages/OrderDetails/CustomerOrderDetails'),
)

// Admin Studio
const AdminRoutes = lazy(() => import('./admin/routes/AdminRoutes'))
const NotFound = lazy(() => import('./pages/NotFound/NotFound'))

import './App.css'

function ScrollToTop() {
  const location = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [location.pathname])

  return null
}

function PageFallback() {
  return (
    <main className="container" style={{ padding: '3rem 0', textAlign: 'center' }}>
      <p>Loading…</p>
    </main>
  )
}

function StoreLayout({ children }: { children: React.ReactNode }) {
  const location = useLocation()
  const isAdmin = location.pathname.startsWith('/admin')

  if (isAdmin) {
    return <>{children}</>
  }

  return (
    <>
      <Navbar />
      {children}
      <Footer />
      <CartDrawer />
      <Suspense fallback={null}>
        <SeasonalCharacterGreeting />
        <SeasonalStorefrontParticles />
      </Suspense>
    </>
  )
}

/* Old/shared links like /shop?category=beaded-jewellery used to 404.
   Map them onto the real category routes. */
function ShopRedirect() {
  const [searchParams] = useSearchParams()
  const { category: pathCategory } = useParams()
  const raw = (pathCategory || searchParams.get('category') || '').toLowerCase()
  const target =
    raw.includes('kawaii') ? '/kawaii'
    : raw.includes('scoop') ? '/scoops'
    : raw.includes('byob') || raw.includes('box') ? '/byob'
    : '/jewellery'
  return <Navigate to={target} replace />
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <WishlistProvider>
          <CartProvider>
            <ScrollToTop />
            <StoreLayout>
              <Suspense fallback={<PageFallback />}>
                <Routes>
                  {/* Admin Studio */}
                  <Route path="/admin/*" element={<AdminRoutes />} />

                  {/* Core 4 Shopping Modes */}
                  <Route path="/" element={<Home />} />
                  <Route path="/scoops" element={<Scoops />} />
                  <Route path="/jewellery" element={<Jewellery />} />
                  <Route path="/kawaii" element={<Kawaii />} />
                  <Route path="/byob" element={<Byob />} />
                  <Route path="/shop" element={<ShopRedirect />} />
                  <Route path="/shop/:category" element={<ShopRedirect />} />

                  {/* Pretty Play Game */}
                  <Route path="/play" element={<PrettyPlayPage />} />

                  {/* Products & Checkout */}
                  <Route path="/product/:id" element={<ProductDetails />} />
                  <Route path="/cart" element={<Cart />} />
                  <Route path="/wishlist" element={<Wishlist />} />
                  <Route path="/checkout" element={<Checkout />} />
                  <Route path="/payment/:orderId" element={<Payment />} />
                  <Route path="/payment/success/:orderId" element={<PaymentSuccess />} />

                  {/* Customer Account */}
                  <Route path="/login" element={<Login />} />
                  <Route path="/register" element={<Register />} />
                  <Route path="/forgot-password" element={<ForgotPassword />} />
                  <Route path="/reset-password" element={<ResetPassword />} />
                  <Route path="/profile" element={<Profile />} />
                  <Route path="/orders" element={<Orders />} />
                  <Route path="/orders/:orderId" element={<CustomerOrderDetails />} />

                  {/* Brand & Policies */}
                  <Route path="/about" element={<About />} />
                  <Route path="/contact" element={<Contact />} />
                  <Route path="/shipping" element={<Shipping />} />
                  <Route path="/return" element={<Returns />} />
                  <Route path="/replacement-policy" element={<Returns />} />
                  <Route path="/faq" element={<FAQ />} />
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
            </StoreLayout>
          </CartProvider>
        </WishlistProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
