import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, PackageSearch, ArrowLeft, RefreshCw, X } from 'lucide-react'
import { getAdminOrders, type AdminOrder } from '../../../services/adminService'
import { AdminState } from '../Dashboard/Dashboard'

const STATUS_FILTERS = [
  { id: 'ALL', label: 'All Orders' },
  { id: 'PENDING_PAYMENT', label: 'Pending Payment' },
  { id: 'PROCESSING', label: 'Processing' },
  { id: 'PAID', label: 'Paid' },
  { id: 'SHIPPED', label: 'Shipped' },
  { id: 'DELIVERED', label: 'Delivered' },
  { id: 'CANCELLED', label: 'Cancelled' },
  { id: 'REFUNDED', label: 'Refunded' },
  { id: 'FAILED', label: 'Failed' },
] as const

function formatCustomerEmail(email?: string | null, fallback?: string | null) {
  const candidates = [email, fallback]
    .map((value) => value?.trim() || '')
    .filter(Boolean)

  const validCandidate = candidates.find((value) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value),
  ) || ''

  if (!validCandidate) return candidates[0] || 'Email unavailable'

  const repeatedDomain = validCandidate.match(
    /^(.+)@([a-z0-9.-]+\.[a-z]{2,})(?:@\2)+$/i,
  )

  return repeatedDomain ? `${repeatedDomain[1]}@${repeatedDomain[2]}` : validCandidate
}

function formatOrderDate(value: string) {
  return new Date(value).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function Orders() {
  const [orders, setOrders] = useState<AdminOrder[] | null>(null)
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [activeFilter, setActiveFilter] = useState<string>('ALL')

  const fetchOrders = (search?: string, filter?: string) => {
    setLoading(true)
    setMessage('')
    const currentFilter = filter !== undefined ? filter : activeFilter
    const currentSearch = search !== undefined ? search : searchTerm

    const params: { status?: string; paymentStatus?: string; search?: string } = {}

    if (currentFilter === 'PAID' || currentFilter === 'FAILED' || currentFilter === 'REFUNDED') {
      params.paymentStatus = currentFilter
    } else if (currentFilter !== 'ALL') {
      params.status = currentFilter
    }

    if (currentSearch.trim()) {
      params.search = currentSearch.trim()
    }

    getAdminOrders(params)
      .then((data) => {
        setOrders(data)
        setLoading(false)
      })
      .catch((error: unknown) => {
        setMessage(error instanceof Error ? error.message : 'Could not load orders.')
        setLoading(false)
      })
  }

  useEffect(() => {
    fetchOrders()
  }, [])

  const handleFilterClick = (filterId: string) => {
    setActiveFilter(filterId)
    fetchOrders(searchTerm, filterId)
  }

  const handleClearSearch = () => {
    setSearchTerm('')
    fetchOrders('', activeFilter)
  }

  if (loading && !orders) return <AdminState message={message || 'Loading orders...'} />

  return (
    <div className="admin-content">
      <div className="admin-page-heading" style={{ alignItems: 'flex-start' }}>
        <div>
          <h2>Order Management</h2>
          <p style={{ color: '#716269', fontSize: '0.88rem', margin: '0.25rem 0 0' }}>
            Track customer orders, payments, fulfillment, and shipments.
          </p>
        </div>

        <button
          type="button"
          className={`admin-button admin-refresh-button ${loading ? 'is-refreshing' : ''}`}
          onClick={() => fetchOrders()}
          disabled={loading}
          aria-busy={loading}
          aria-label={loading ? 'Refreshing orders' : 'Refresh orders'}
        >
          <RefreshCw
            size={14}
            className={loading ? 'admin-refresh-icon is-spinning' : 'admin-refresh-icon'}
          />
          <span>{loading ? 'Refreshing...' : 'Refresh'}</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div style={{ margin: '1.25rem 0 1.5rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
        {/* Search Input */}
        <div style={{ position: 'relative', maxWidth: '480px' }}>
          <Search
            size={16}
            style={{
              position: 'absolute',
              left: '12px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: '#8c7b83',
            }}
          />
          <input
            type="search"
            placeholder="Search orders, customers, email or phone"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              width: '100%',
              padding: '0.65rem 2.2rem 0.65rem 2.4rem',
              borderRadius: '999px',
              border: '1px solid #e0d0d8',
              fontSize: '16px',
              background: '#ffffff',
              boxShadow: '0 1px 4px rgba(0,0,0,0.03)',
            }}
          />
          {searchTerm && (
            <button
              type="button"
              onClick={handleClearSearch}
              style={{
                position: 'absolute',
                right: '10px',
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: '#8c7b83',
              }}
              aria-label="Clear search"
            >
              <X size={16} />
            </button>
          )}
        </div>

        {/* Filter Chips */}
        <div className="admin-order-filters">
          {STATUS_FILTERS.map((f) => {
            const isActive = activeFilter === f.id
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => handleFilterClick(f.id)}
                className={`admin-order-filter-chip ${isActive ? 'is-active' : ''}`}
              >
                {f.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Orders List Panel */}
      <section className="admin-panel">
        <div className="admin-table-head">
          <span>Customer</span>
          <span>Order Number</span>
          <span>Total</span>
          <span>Payment</span>
          <span>Status</span>
        </div>

        <div className="admin-table-list">
          {!orders || orders.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem 1rem', color: '#716269' }}>
              <PackageSearch size={36} style={{ color: '#db2777', marginBottom: '0.5rem', opacity: 0.6 }} />
              <p style={{ fontWeight: 600, margin: '0.3rem 0' }}>No matching orders found</p>
              <small>Try adjusting your search terms or filter selection.</small>
            </div>
          ) : (
            orders.map((order) => {
              const isByob = (order.items || []).some((item: any) => item.isByob)
              const isScoop = (order.items || []).some((item: any) => item.isCustomizedScoop)

              const customerEmail = formatCustomerEmail(
                order.customer.email,
                order.address?.email,
              )

              return (
                <Link
                  className={`admin-table-row ${order.paymentStatus === 'PAID' ? 'has-paid-payment' : ''}`}
                  to={`/admin/orders/${order.id}`}
                  key={order.id}
                >
                  <span className="admin-order-cell admin-order-customer">
                    <strong>{order.customer.name || 'Customer'}</strong>
                    <small title={customerEmail}>{customerEmail}</small>
                    {order.customer.phone && <small>{order.customer.phone}</small>}
                  </span>

                  <span className="admin-order-cell admin-order-number">
                    <strong>{order.orderNumber || order.id}</strong>
                    <small>{formatOrderDate(order.createdAt)}</small>
                    {(isByob || isScoop) && (
                      <span className="admin-order-item-label">
                        {isByob ? '🎁 BYOB Box' : '🍨 Mystery Scoop'}
                      </span>
                    )}
                  </span>

                  <strong className="admin-order-total">
                    ₹{order.totalAmount.toLocaleString('en-IN')}
                  </strong>

                  <span
                    className={`admin-status admin-order-payment-status status-${order.paymentStatus.toLowerCase()}`}
                  >
                    {order.paymentStatus}
                  </span>

                  <span className={`admin-status admin-order-status status-${order.orderStatus.toLowerCase()}`}>
                    {order.orderStatus.replace(/_/g, ' ')}
                  </span>
                </Link>
              )
            })
          )}
        </div>
      </section>

      <Link className="admin-mobile-recent" to="/admin" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', marginTop: '1.5rem' }}>
        <ArrowLeft size={15} /> Back to dashboard
      </Link>
    </div>
  )
}

export default Orders
