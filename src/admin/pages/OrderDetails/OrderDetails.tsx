import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { ArrowLeft, Check, ChevronDown, Copy, Gift, Package } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { getAdminOrder, updateAdminOrderStatus, type AdminOrder, type AdminOrderStatus } from '../../../services/adminService'

const statuses: AdminOrderStatus[] = ['PENDING_PAYMENT', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED']
const money = (amount: number) => `₹${amount.toLocaleString('en-IN')}`

function OrderDetails() {
  const { orderId } = useParams()
  const [order, setOrder] = useState<AdminOrder | null>(null)
  const [status, setStatus] = useState<AdminOrderStatus | ''>('')
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const [copiedField, setCopiedField] = useState<string | null>(null)

  const copyField = async (field: string, value: string) => {
    if (!value) return
    try {
      await navigator.clipboard.writeText(value)
      setCopiedField(field)
      window.setTimeout(() => setCopiedField((current) => current === field ? null : current), 1400)
    } catch {
      setMessage('Could not copy this value. Please try again.')
    }
  }

  useEffect(() => {
    if (orderId) {
      getAdminOrder(orderId)
        .then((result) => {
          setOrder(result)
          setStatus(result.orderStatus)
        })
        .catch((error: unknown) => setMessage(error instanceof Error ? error.message : 'Could not load order.'))
    }
  }, [orderId])

  if (!order) {
    return (
      <div className="admin-content">
        <div className="admin-state">{message || 'Loading order...'}</div>
      </div>
    )
  }

  const saveStatus = async () => {
    if (!orderId || !status || status === order.orderStatus) return
    if (!window.confirm(`Change this order to ${status.replace('_', ' ')}?`)) return
    setSaving(true)
    setMessage('')
    try {
      setOrder(await updateAdminOrderStatus(orderId, status))
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not update order.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="admin-content">
      <Link className="admin-back-link" to="/admin/orders">
        <ArrowLeft size={16} /> <span>Back to Orders</span>
      </Link>

      <div className="admin-page-heading">
        <div>
          <p className="admin-kicker">Order details</p>
          <h2>{order.orderNumber || order.id}</h2>
          <span className="admin-date">{new Date(order.createdAt).toLocaleString('en-IN')}</span>
        </div>

        <div className="admin-status-editor">
          <div className="admin-select-wrap">
            <select
              className={status ? `admin-status-select status-${status.toLowerCase()}` : ''}
              value={status}
              onChange={(event) => setStatus(event.target.value as AdminOrderStatus)}
            >
              <option value="">Choose status</option>
              {statuses.map((value) => (
                <option value={value} key={value}>
                  {value.replace('_', ' ')}
                </option>
              ))}
            </select>
            <ChevronDown size={15} />
          </div>
          <button
            className="admin-primary-button"
            type="button"
            onClick={saveStatus}
            disabled={saving || status === order.orderStatus}
          >
            {saving ? 'Saving...' : 'Update status'}
          </button>
        </div>
      </div>

      {message && <p className="admin-error">{message}</p>}

      {order.rewardCodeApplied && (
        <div style={{
          backgroundColor: '#fff1f2',
          border: '1px solid #fecdd3',
          padding: '16px 20px',
          borderRadius: '12px',
          marginBottom: '24px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          color: '#be185d'
        }}>
          <Gift size={24} />
          <div>
            <strong>PRETTY PLAY REWARD WINNER — INCLUDE 1x FREE CUTE PEN</strong>
            <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#9d174d' }}>
              Claim Code: <code>{order.rewardCodeApplied}</code>. Packing slip requirement: Place one complimentary Kawaii pen inside the parcel.
            </p>
          </div>
        </div>
      )}

      <div className="admin-detail-grid">
        <InfoPanel title="Customer">
          <div className="admin-copy-list">
            <CopyField label="Name" value={order.customer.name} field="customer-name" copiedField={copiedField} onCopy={copyField} />
            <CopyField label="Email" value={order.customer.email} field="customer-email" copiedField={copiedField} onCopy={copyField} />
            <CopyField label="Phone" value={order.customer.phone} field="customer-phone" copiedField={copiedField} onCopy={copyField} />
          </div>
        </InfoPanel>

        <InfoPanel title="Shipping address">
          <div className="admin-copy-list">
            <CopyField label="Address" value={[order.address.addressLine1, order.address.addressLine2].filter(Boolean).join(', ')} field="address" copiedField={copiedField} onCopy={copyField} />
            <CopyField label="City" value={order.address.city} field="city" copiedField={copiedField} onCopy={copyField} />
            <CopyField label="State" value={order.address.state} field="state" copiedField={copiedField} onCopy={copyField} />
            <CopyField label="Pincode" value={order.address.pincode} field="pincode" copiedField={copiedField} onCopy={copyField} />
          </div>
        </InfoPanel>

        <InfoPanel title="Payment">
          <div className={`admin-payment-summary status-${order.paymentStatus.toLowerCase()}`}>
            <span className="admin-payment-badge">{order.paymentStatus}</span>
            <span className="admin-payment-id-label">Razorpay payment ID</span>
            <div className="admin-payment-copy-row">
              <strong className="admin-payment-id">{order.razorpayPaymentId || 'Not available'}</strong>
              {order.razorpayPaymentId && (
                <button
                  className={`admin-copy-button compact ${copiedField === 'payment-id' ? 'is-copied' : ''}`}
                  type="button"
                  onClick={() => copyField('payment-id', order.razorpayPaymentId || '')}
                  aria-label={copiedField === 'payment-id' ? 'Payment ID copied' : 'Copy payment ID'}
                >
                  {copiedField === 'payment-id' ? <Check size={13} /> : <Copy size={13} />}
                  <span>{copiedField === 'payment-id' ? 'Copied' : 'Copy'}</span>
                </button>
              )}
            </div>
          </div>
        </InfoPanel>
      </div>

      <section className="admin-panel admin-order-panel">
        <div className="admin-panel-heading">
          <div>
            <p className="admin-kicker">Preparation</p>
            <h3>Order items</h3>
          </div>
        </div>

        {order.items.map((item) => (
          <div className="admin-item-detail" key={item.id}>
            <div className="admin-product-order-row">
              <div className="admin-product-thumb">
                {item.productImage ? (
                  <img src={item.productImage} alt={item.productName} />
                ) : (
                  <div className="admin-product-thumb-placeholder">No image</div>
                )}
              </div>

              <div className="admin-product-order-main">
                <div className="admin-product-order-title-row">
                  <div>
                    {item.productId ? (
                      <Link className="admin-product-order-link" to={`/product/${encodeURIComponent(item.productId)}`}>
                        {item.productName}
                      </Link>
                    ) : (
                      <h4>{item.productName}</h4>
                    )}
                    <p className="admin-product-order-meta">
                      Qty {item.quantity} · {money(item.totalPrice)} (Unit: {money(item.unitPrice)})
                      {item.mrpAtPurchase && item.mrpAtPurchase > item.unitPrice && (
                        <span className="admin-product-discount">
                          MRP {money(item.mrpAtPurchase)} · {item.discountPercent}% OFF
                        </span>
                      )}
                    </p>
                  </div>

                  {item.productId && (
                    <Link className="admin-product-view-link" to={`/product/${encodeURIComponent(item.productId)}`}>
                      View product
                    </Link>
                  )}
                </div>

                <div className="admin-product-id-row">
                  <span className="admin-product-id-label">Product ID</span>
                  {item.productId ? (
                    <>
                      <code>{item.productId}</code>
                      <button
                        className="admin-copy-button compact"
                        type="button"
                        onClick={() => copyField(`product-id-${item.id}`, item.productId || '')}
                        aria-label="Copy product ID"
                      >
                        {copiedField === `product-id-${item.id}` ? <Check size={13} /> : <Copy size={13} />}
                        <span>{copiedField === `product-id-${item.id}` ? 'Copied' : 'Copy'}</span>
                      </button>
                    </>
                  ) : (
                    <span className="admin-product-id-empty">No linked product ID</span>
                  )}
                </div>
              </div>
            </div>

            {item.isCustomizedScoop && (
              <div className="scoop-config" style={{ marginTop: '10px' }}>
                <strong><Check size={14} /> Customized scoop · {item.numberOfScoops} scoops</strong>
                <span>Colour: {item.colourTheme || 'No preference'} · Character: {item.preferredCharacter || 'No preference'}</span>
                <span>Age: {item.age ?? 'Not provided'}</span>
                <span>Preferred: {item.preferredItems?.join(', ') || 'None'}</span>
                <span>Exclude: {item.excludedItems?.join(', ') || 'None'}</span>
                {item.additionalMessage && <span>Note: {item.additionalMessage}</span>}
              </div>
            )}

            {item.isByob && item.byobDetails && (
              <div style={{ marginTop: '12px', background: '#fdf2f8', padding: '12px 16px', borderRadius: '8px', border: '1px solid #fce7f3' }}>
                <strong style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#be185d', marginBottom: '8px' }}>
                  <Package size={15} /> BYOB Box Contents ({item.byobDetails.items?.length || 0} items):
                </strong>
                <div style={{ display: 'grid', gap: '8px' }}>
                  {item.byobDetails.items?.map((bi: any, bIdx: number) => (
                    <div key={bIdx} style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px' }}>
                      {bi.image && (
                        <img src={bi.image} alt={bi.name} style={{ width: '36px', height: '36px', borderRadius: '4px', objectFit: 'cover' }} />
                      )}
                      <div>
                        <strong>{bi.name}</strong> × {bi.quantity}
                        <span style={{ marginLeft: '8px', color: '#64748b' }}>({money(bi.price * bi.quantity)})</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}

        <div className="admin-totals">
          <p>Subtotal <strong>{money(order.subtotal)}</strong></p>
          <p>Shipping <strong>{money(order.shippingAmount)}</strong></p>
          {order.rewardCodeApplied && (
            <p style={{ color: '#be185d' }}>
              Free Cute Pen <strong>INCLUDED</strong>
            </p>
          )}
          <p className="admin-grand-total">Total <strong>{money(order.totalAmount)}</strong></p>
        </div>
      </section>
    </div>
  )
}

function InfoPanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="admin-info-panel">
      <p className="admin-kicker">{title}</p>
      {children}
    </section>
  )
}

function CopyField({
  label,
  value,
  field,
  copiedField,
  onCopy,
}: {
  label: string
  value: string
  field: string
  copiedField: string | null
  onCopy: (field: string, value: string) => void
}) {
  const copied = copiedField === field
  return (
    <div className="admin-copy-field">
      <div className="admin-copy-field-main">
        <span className="admin-copy-field-label">{label}</span>
        <strong className="admin-copy-field-value">{value || 'Not available'}</strong>
      </div>
      <button
        className={`admin-copy-button ${copied ? 'is-copied' : ''}`}
        type="button"
        onClick={() => onCopy(field, value)}
        disabled={!value}
        aria-label={copied ? `${label} copied` : `Copy ${label}`}
      >
        {copied ? <Check size={13} /> : <Copy size={13} />}
        <span>{copied ? 'Copied' : 'Copy'}</span>
      </button>
    </div>
  )
}

export default OrderDetails
