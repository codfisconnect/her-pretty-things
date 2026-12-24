import { apiRequest } from './api'

export interface ShippingDetails {
  fullName: string
  phoneNumber: string
  email: string
  addressLine1: string
  addressLine2?: string
  city: string
  state: string
  pincode: string
}

export interface OrderItemResponse {
  id: string
  productId?: string | null
  productName: string
  quantity: number
  unitPrice: number
  totalPrice: number
  mrpAtPurchase?: number | null
  discountAmount?: number | null
  discountPercent?: number | null
  isCustomizedScoop?: boolean
  numberOfScoops?: number | null
  colourTheme?: string | null
  preferredCharacter?: string | null
  preferredItems?: string[]
  excludedItems?: string[]
  additionalMessage?: string | null
  age?: number | null
  isByob?: boolean
  byobDetails?: any
}

export interface OrderResponse {
  id: string
  orderNumber?: string | null
  userId?: string | null
  subtotal: number
  shippingAmount: number
  totalAmount: number
  rewardCodeApplied?: string | null
  rewardDiscount?: number
  orderStatus: string
  paymentStatus: string
  razorpayOrderId?: string | null
  razorpayPaymentId?: string | null
  createdAt: string
  address: ShippingDetails
  items?: OrderItemResponse[]
  // Returned once at creation; lets this browser read the order / retry
  // payment as a guest. Stored locally, sent as a header, never in URLs.
  orderAccessToken?: string
}

const ORDER_ACCESS_KEY = 'hpt_order_access_tokens'

export function saveOrderAccessToken(orderId: string, token?: string): void {
  if (!token) return
  try {
    const map = JSON.parse(localStorage.getItem(ORDER_ACCESS_KEY) || '{}')
    map[orderId] = token
    localStorage.setItem(ORDER_ACCESS_KEY, JSON.stringify(map))
  } catch {
    // Storage unavailable; signed-in owners can still access via session.
  }
}

export function getOrderAccessToken(orderId: string): string | undefined {
  try {
    const map = JSON.parse(localStorage.getItem(ORDER_ACCESS_KEY) || '{}')
    return typeof map[orderId] === 'string' ? map[orderId] : undefined
  } catch {
    return undefined
  }
}

export function orderAccessHeaders(orderId: string): Record<string, string> {
  const token = getOrderAccessToken(orderId)
  return token ? { 'x-order-access-token': token } : {}
}

export async function createOrder(
  cartId: string,
  shipping: ShippingDetails,
  // Kept for call-site compatibility; the backend derives the customer
  // from the session cookie and ignores any supplied userId.
  _userId?: string,
  rewardCode?: string,
) {
  const order = await apiRequest<OrderResponse>('/orders', {
    method: 'POST',
    body: JSON.stringify({ cartId, shipping, rewardCode }),
  })
  saveOrderAccessToken(order.id, order.orderAccessToken)
  return order
}

export function getOrder(orderId: string) {
  return apiRequest<OrderResponse>(`/orders/${encodeURIComponent(orderId)}`, {
    headers: orderAccessHeaders(orderId),
  })
}

export function listUserOrders() {
  return apiRequest<OrderResponse[]>('/orders/mine')
}

export function cancelOrder(orderId: string) {
  return apiRequest<OrderResponse>(`/orders/${encodeURIComponent(orderId)}/cancel`, {
    method: 'POST',
    headers: orderAccessHeaders(orderId),
  })
}
