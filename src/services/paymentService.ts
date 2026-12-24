import { apiRequest } from './api'
import { orderAccessHeaders } from './orderService'

export interface CreatePaymentResponse {
  orderId: string
  razorpayOrderId: string
  amount: number
  currency: string
  keyId: string
  // True only for the local-development mock flow; never in production.
  isMock?: boolean
}

export interface VerifyPaymentRequest {
  orderId: string
  razorpayOrderId: string
  razorpayPaymentId: string
  razorpaySignature: string
}

export interface VerifyPaymentResponse {
  orderId: string
  paymentStatus: string
  orderStatus: string
  razorpayOrderId: string
  razorpayPaymentId: string
}

export interface CancelPaymentResponse {
  orderId: string
  paymentStatus: string
}

export function createPayment(orderId: string) {
  return apiRequest<CreatePaymentResponse>('/payments/create', {
    method: 'POST',
    headers: orderAccessHeaders(orderId),
    body: JSON.stringify({ orderId }),
  })
}

export function verifyPayment(request: VerifyPaymentRequest) {
  return apiRequest<VerifyPaymentResponse>('/payments/verify', {
    method: 'POST',
    headers: orderAccessHeaders(request.orderId),
    body: JSON.stringify(request),
  })
}

export function cancelPayment(orderId: string) {
  return apiRequest<CancelPaymentResponse>('/payments/cancel', {
    method: 'POST',
    headers: orderAccessHeaders(orderId),
    body: JSON.stringify({ orderId }),
  })
}