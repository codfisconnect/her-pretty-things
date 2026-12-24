import { Router } from 'express'
import { cancelExistingOrder, newOrder, readOrder, readUserOrders } from '../controllers/orderController.js'

const orderRoutes = Router()

orderRoutes.post('/', newOrder)
orderRoutes.get('/mine', readUserOrders)
// Legacy path kept so older cached frontends fail safe (session identity
// is used; the :userId segment is ignored, never trusted).
orderRoutes.get('/user/:userId', readUserOrders)
orderRoutes.post('/:orderId/cancel', cancelExistingOrder)
orderRoutes.get('/:orderId', readOrder)

export default orderRoutes
