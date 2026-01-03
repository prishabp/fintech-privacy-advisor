import express from "express"
import cors from "cors"
import helmet from "helmet"
import rateLimit from "express-rate-limit"

import { cspConfig } from "./config/csp.js"
import { authLimiter } from "./middleware/rateLimit.js"
import authRoutes from "./routes/auth.routes.js"
import healthRoutes from "./routes/health.routes.js"
import { errorHandler } from "./middleware/errorHandler.js"

export const app = express()

// Global middlewares
app.use(cors())
app.use(express.json())

// Security headers
app.use(
  helmet({
    contentSecurityPolicy: cspConfig
  })
)

// Global rate limiter (applies to all routes)
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 200
  })
)

// Routes
app.use("/api/auth", authLimiter, authRoutes)
app.use("/api/health", healthRoutes)

// Error handler (MUST be last)
app.use(errorHandler)
