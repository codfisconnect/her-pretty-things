import { Router } from 'express'
import {
  register,
  login,
  logout,
  session,
  getProfile,
  updateProfile,
  forgotPassword,
  resetPasswordController,
} from '../controllers/authController.js'
import { rateLimit } from '../middleware/rateLimit.js'

const authRoutes = Router()

const loginLimit = rateLimit({
  name: 'customer-login',
  max: 20,
  windowMs: 15 * 60 * 1000,
})
const registerLimit = rateLimit({
  name: 'customer-register',
  max: 20,
  windowMs: 60 * 60 * 1000,
})
const forgotLimit = rateLimit({
  name: 'customer-forgot-password',
  max: 10,
  windowMs: 60 * 60 * 1000,
})

authRoutes.post('/register', registerLimit, register)
authRoutes.post('/login', loginLimit, login)
authRoutes.post('/logout', logout)
authRoutes.get('/session', session)
authRoutes.get('/profile', getProfile)
authRoutes.put('/profile', updateProfile)
authRoutes.post('/forgot-password', forgotLimit, forgotPassword)
authRoutes.post('/reset-password', resetPasswordController)

export default authRoutes
