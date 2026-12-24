import React, { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  User,
  Mail,
  Phone,
  Package,
  Heart,
  LogOut,
  Check,
  ArrowRight,
  IndianRupee,
  ShoppingBag,
  RotateCcw,
  MapPin,
  Sparkles,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useWishlist } from '../../context/WishlistContext'
import { useCart } from '../../context/CartContext'
import { listUserOrders, type OrderResponse } from '../../services/orderService'
import { getProducts } from '../../services/productService'
import type { Product } from '../../types/product'
import './Profile.css'

// Customer dashboard (keeps the existing profile structure/design):
// totals, recent orders, purchased products, similar products, buy-again,
// wishlist, saved addresses, and the personal-details form.

interface PurchasedItem {
  key: string
  productId: string | null
  name: string
  quantity: number
  lastPrice: number
  image?: string
  category?: string
  available: boolean
}

const Profile: React.FC = () => {
  const { user, isAuthenticated, logout, updateProfile } = useAuth()
  const { wishlistCount } = useWishlist()
  const { addToCart } = useCart()
  const navigate = useNavigate()

  const [name, setName] = useState(user?.name || '')
  const [phone, setPhone] = useState(user?.phone || '')
  const [saving, setSaving] = useState(false)
  const [savedMsg, setSavedMsg] = useState('')
  const [orders, setOrders] = useState<OrderResponse[]>([])
  const [catalogue, setCatalogue] = useState<Product[]>([])
  const [dashboardLoading, setDashboardLoading] = useState(true)
  const [dashboardError, setDashboardError] = useState('')
  const [buyingKey, setBuyingKey] = useState<string | null>(null)

  useEffect(() => {
    if (!isAuthenticated) {
      setDashboardLoading(false)
      return
    }
    let cancelled = false
    Promise.allSettled([listUserOrders(), getProducts()])
      .then(([ordersResult, productsResult]) => {
        if (cancelled) return
        if (ordersResult.status === 'fulfilled') {
          setOrders(ordersResult.value)
        } else {
          setDashboardError('Could not load your orders right now.')
        }
        if (productsResult.status === 'fulfilled') {
          setCatalogue(productsResult.value)
        }
      })
      .finally(() => {
        if (!cancelled) setDashboardLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [isAuthenticated])

  const productById = useMemo(
    () => new Map(catalogue.map((product) => [product.id, product])),
    [catalogue],
  )
  const productByName = useMemo(
    () =>
      new Map(
        catalogue.map((product) => [product.name.trim().toLowerCase(), product]),
      ),
    [catalogue],
  )

  // Total spent counts only orders whose payment actually succeeded
  // (PAID, or delivered). Pending/failed/cancelled/refunded orders are
  // excluded so the number matches money really spent.
  const totalSpent = useMemo(
    () =>
      orders
        .filter(
          (order) =>
            order.paymentStatus?.toUpperCase() === 'PAID' ||
            order.orderStatus?.toUpperCase() === 'DELIVERED',
        )
        .reduce((sum, order) => sum + (order.totalAmount || 0), 0),
    [orders],
  )

  const purchasedItems = useMemo<PurchasedItem[]>(() => {
    const byKey = new Map<string, PurchasedItem>()
    for (const order of orders) {
      // Purchased = actually paid for (or delivered), not pending/cancelled.
      if (
        order.paymentStatus?.toUpperCase() !== 'PAID' &&
        order.orderStatus?.toUpperCase() !== 'DELIVERED'
      )
        continue
      for (const item of order.items || []) {
        const catalogueProduct =
          (item.productId ? productById.get(item.productId) : undefined) ||
          productByName.get(item.productName.trim().toLowerCase())
        const key = catalogueProduct?.id || item.productId || item.productName
        const existing = byKey.get(key)
        if (existing) {
          existing.quantity += item.quantity
        } else {
          byKey.set(key, {
            key,
            productId: catalogueProduct?.id || item.productId || null,
            name: item.productName,
            quantity: item.quantity,
            lastPrice: item.unitPrice,
            image: catalogueProduct?.image,
            category: catalogueProduct?.category,
            available: Boolean(
              catalogueProduct && catalogueProduct.stock > 0,
            ),
          })
        }
      }
    }
    return [...byKey.values()]
  }, [orders, productById, productByName])

  const similarProducts = useMemo<Product[]>(() => {
    const purchasedIds = new Set(
      purchasedItems.map((item) => item.productId).filter(Boolean),
    )
    const purchasedCategories = new Set(
      purchasedItems.map((item) => item.category).filter(Boolean),
    )
    const pool = catalogue.filter(
      (product) => !purchasedIds.has(product.id) && product.stock > 0,
    )
    const sameCategory = pool.filter((product) =>
      purchasedCategories.has(product.category),
    )
    const featured = pool.filter((product) => product.featured)
    const rest = pool.filter(
      (product) => !sameCategory.includes(product) && !featured.includes(product),
    )
    return [...sameCategory, ...featured, ...rest].slice(0, 6)
  }, [catalogue, purchasedItems])

  // Saved addresses: profile addresses first, then shipping addresses from
  // the customer's own orders (session-derived order list), de-duplicated.
  const addresses = useMemo<Array<Record<string, any>>>(() => {
    const seen = new Set<string>()
    const result: Array<Record<string, any>> = []
    const push = (address: Record<string, any> | null | undefined) => {
      if (!address) return
      const key = [address.addressLine1, address.city, address.pincode]
        .filter(Boolean)
        .join('|')
        .toLowerCase()
      if (!key || seen.has(key)) return
      seen.add(key)
      result.push(address)
    }
    for (const address of (user?.addresses || []) as Array<Record<string, any>>) push(address)
    for (const order of orders) push(order.address as unknown as Record<string, any>)
    return result
  }, [user?.addresses, orders])

  if (!isAuthenticated || !user) {
    return (
      <main className="container profile-page">
        <div className="auth-card" style={{ margin: '2rem auto', textAlign: 'center' }}>
          <h2>Please Sign In</h2>
          <p>Sign in to view your dashboard, orders, and purchased products.</p>
          <Link to="/login" className="button button-dark" style={{ marginTop: '1rem' }}>
            Customer Login
          </Link>
        </div>
      </main>
    )
  }

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setSavedMsg('')
    try {
      await updateProfile({ name: name.trim(), phone: phone.trim() })
      setSavedMsg('Profile updated successfully!')
      setTimeout(() => setSavedMsg(''), 3000)
    } catch (err: any) {
      console.error('Update profile error:', err)
    } finally {
      setSaving(false)
    }
  }

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  const handleBuyAgain = async (item: PurchasedItem) => {
    if (!item.productId || !item.available) return
    setBuyingKey(item.key)
    try {
      await addToCart({ productId: item.productId, quantity: 1 })
    } catch {
      setDashboardError('Could not add that item to your cart. It may be out of stock.')
    } finally {
      setBuyingKey(null)
    }
  }

  const handleAddSimilar = async (product: Product) => {
    setBuyingKey(product.id)
    try {
      await addToCart({ productId: product.id, quantity: 1 })
    } catch {
      setDashboardError('Could not add that item to your cart. It may be out of stock.')
    } finally {
      setBuyingKey(null)
    }
  }

  return (
    <main className="profile-page container">
      {/* Header */}
      <div className="profile-header">
        <div className="profile-avatar">
          {user.name ? user.name[0].toUpperCase() : 'H'}
        </div>
        <div className="profile-header-info">
          <h1>Hello, {user.name || 'Lovely Customer'}!</h1>
          <p>{user.email}</p>
        </div>
        <button type="button" className="profile-logout-btn" onClick={handleLogout}>
          <LogOut size={15} /> Sign Out
        </button>
      </div>

      {/* Dashboard totals */}
      <div className="profile-stats-grid" aria-label="Your shopping summary">
        <div className="profile-stat-card">
          <div className="nav-card-icon orders">
            <Package size={20} />
          </div>
          <div>
            <strong>{dashboardLoading ? '…' : orders.length}</strong>
            <span>Total orders</span>
          </div>
        </div>
        <div className="profile-stat-card">
          <div className="nav-card-icon spent">
            <IndianRupee size={20} />
          </div>
          <div>
            <strong>
              {dashboardLoading ? '…' : `₹${totalSpent.toLocaleString('en-IN')}`}
            </strong>
            <span>Total spent (paid orders)</span>
          </div>
        </div>
        <div className="profile-stat-card">
          <div className="nav-card-icon wishlist">
            <Heart size={20} fill="#db2777" />
          </div>
          <div>
            <strong>{wishlistCount}</strong>
            <span>Wishlist items</span>
          </div>
        </div>
        <div className="profile-stat-card">
          <div className="nav-card-icon purchased">
            <ShoppingBag size={20} />
          </div>
          <div>
            <strong>{dashboardLoading ? '…' : purchasedItems.length}</strong>
            <span>Purchased products</span>
          </div>
        </div>
      </div>

      {dashboardError && (
        <div className="profile-dashboard-error" role="alert">
          {dashboardError}
        </div>
      )}

      {/* Quick Nav Cards */}
      <div className="profile-cards-grid">
        <Link to="/orders" className="profile-nav-card">
          <div className="nav-card-icon orders">
            <Package size={22} />
          </div>
          <div className="nav-card-text">
            <h3>My Orders</h3>
            <p>Track packages & view past receipts</p>
          </div>
          <ArrowRight size={18} className="nav-card-arrow" />
        </Link>

        <Link to="/wishlist" className="profile-nav-card">
          <div className="nav-card-icon wishlist">
            <Heart size={22} fill="#db2777" />
          </div>
          <div className="nav-card-text">
            <h3>My Wishlist ({wishlistCount})</h3>
            <p>View your saved favorite pieces</p>
          </div>
          <ArrowRight size={18} className="nav-card-arrow" />
        </Link>
      </div>

      {/* Recent orders */}
      <section className="profile-section" aria-label="Recent orders">
        <div className="profile-section-head">
          <h2>Recent Orders</h2>
          <Link to="/orders" className="auth-link">
            View all
          </Link>
        </div>
        {dashboardLoading ? (
          <p className="profile-muted">Loading your orders…</p>
        ) : orders.length === 0 ? (
          <p className="profile-muted">
            No orders yet. Your purchases will appear here.{' '}
            <Link to="/jewellery" className="auth-link">
              Start shopping
            </Link>
          </p>
        ) : (
          <div className="profile-order-list">
            {orders.slice(0, 3).map((order) => (
              <Link
                key={order.id}
                to={`/orders/${order.id}`}
                className="profile-order-row"
              >
                <div>
                  <strong>Order #{order.orderNumber || order.id}</strong>
                  <span>
                    {new Date(order.createdAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}{' '}
                    · {order.orderStatus?.replace(/_/g, ' ')}
                  </span>
                </div>
                <strong>₹{order.totalAmount.toLocaleString('en-IN')}</strong>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Purchased products + buy again */}
      <section className="profile-section" aria-label="Purchased products">
          <div className="profile-section-head">
            <h2>
              <RotateCcw size={17} /> Purchased Products
            </h2>
          </div>
          {dashboardLoading ? (
            <p className="profile-muted">Loading your purchased products…</p>
          ) : purchasedItems.length === 0 ? (
            <p className="profile-muted">
              No purchased products yet. Products you buy will appear here for
              easy buy-again.{' '}
              <Link to="/jewellery" className="auth-link">
                Start shopping
              </Link>
            </p>
          ) : (
          <div className="profile-product-grid">
            {purchasedItems.slice(0, 8).map((item) => (
              <div className="profile-product-card" key={item.key}>
                {item.productId ? (
                  <Link to={`/product/${item.productId}`} className="profile-product-media">
                    {item.image ? (
                      <img src={item.image} alt={item.name} loading="lazy" />
                    ) : (
                      <ShoppingBag size={28} />
                    )}
                  </Link>
                ) : (
                  <div className="profile-product-media">
                    <ShoppingBag size={28} />
                  </div>
                )}
                <strong>{item.name}</strong>
                <span>
                  Bought {item.quantity} · ₹{item.lastPrice.toLocaleString('en-IN')}
                </span>
                <button
                  type="button"
                  className="profile-buy-again-btn"
                  disabled={!item.available || buyingKey === item.key}
                  onClick={() => handleBuyAgain(item)}
                >
                  {buyingKey === item.key
                    ? 'Adding…'
                    : item.available
                      ? 'Buy Again'
                      : 'Unavailable'}
                </button>
              </div>
            ))}
          </div>
          )}
      </section>

      {/* Similar products */}
      {similarProducts.length > 0 && (
        <section className="profile-section" aria-label="Similar products">
          <div className="profile-section-head">
            <h2>
              <Sparkles size={17} /> You May Also Like
            </h2>
          </div>
          <div className="profile-product-grid">
            {similarProducts.map((product) => (
              <div className="profile-product-card" key={product.id}>
                <Link to={`/product/${product.id}`} className="profile-product-media">
                  {product.image ? (
                    <img src={product.image} alt={product.name} loading="lazy" />
                  ) : (
                    <ShoppingBag size={28} />
                  )}
                </Link>
                <strong>{product.name}</strong>
                <span>₹{product.price.toLocaleString('en-IN')}</span>
                <button
                  type="button"
                  className="profile-buy-again-btn"
                  disabled={buyingKey === product.id}
                  onClick={() => handleAddSimilar(product)}
                >
                  {buyingKey === product.id ? 'Adding…' : 'Add to Cart'}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Saved addresses */}
      <section className="profile-section" aria-label="Saved addresses">
          <div className="profile-section-head">
            <h2>
              <MapPin size={17} /> Saved Addresses
            </h2>
          </div>
          {dashboardLoading ? (
            <p className="profile-muted">Loading your addresses…</p>
          ) : addresses.length === 0 ? (
            <p className="profile-muted">
              No saved addresses yet. Your delivery address will be saved here
              after your first order.
            </p>
          ) : (
          <div className="profile-address-list">
            {addresses.slice(0, 4).map((address, index) => (
              <div className="profile-address-card" key={address.id || index}>
                <strong>{address.fullName || user.name || 'Address'}</strong>
                <span>
                  {[address.addressLine1, address.addressLine2, address.city, address.state, address.pincode]
                    .filter(Boolean)
                    .join(', ')}
                </span>
                {address.phoneNumber && <span>{address.phoneNumber}</span>}
              </div>
            ))}
          </div>
          )}
      </section>

      {/* Edit Details Form */}
      <div className="profile-edit-section">
        <h2>Personal Details</h2>
        {savedMsg && (
          <div className="profile-success-banner">
            <Check size={16} />
            <span>{savedMsg}</span>
          </div>
        )}

        <form onSubmit={handleUpdate} className="profile-form">
          <div className="profile-field">
            <label htmlFor="name">Full Name</label>
            <div className="input-with-icon">
              <User size={17} className="field-icon" />
              <input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your Name"
              />
            </div>
          </div>

          <div className="profile-field">
            <label htmlFor="email">Email Address</label>
            <div className="input-with-icon">
              <Mail size={17} className="field-icon" />
              <input
                id="email"
                type="email"
                value={user.email}
                disabled
                style={{ opacity: 0.7, cursor: 'not-allowed' }}
              />
            </div>
          </div>

          <div className="profile-field">
            <label htmlFor="phone">Phone Number</label>
            <div className="input-with-icon">
              <Phone size={17} className="field-icon" />
              <input
                id="phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
              />
            </div>
          </div>

          <button type="submit" className="profile-save-btn" disabled={saving}>
            {saving ? 'Saving...' : 'Save Profile Changes'}
          </button>
        </form>
      </div>
    </main>
  )
}

export default Profile
