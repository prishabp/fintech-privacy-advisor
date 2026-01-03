import crypto from "crypto"
import User from "../models/User.js"
import { hashPassword, verifyPassword } from "../utils/password.js"
import { signToken } from "../utils/jwt.js"

export async function register(req, res) {
  const { email, password } = req.body

  // basic guard (validation will come later)
  if (!email || !password) {
    return res.status(400).json({ error: "Email and password required" })
  }

  const existing = await User.findOne({ email })
  if (existing) {
    return res.status(409).json({ error: "User already exists" })
  }

  const passwordHash = await hashPassword(password)
  const encryptionSalt = crypto.randomBytes(16)

  await User.create({
    email,
    passwordHash,
    encryptionSalt
  })

  res.status(201).json({ message: "User registered" })
}

export async function login(req, res) {
  const { email, password } = req.body

  if (!email || !password) {
    return res.status(400).json({ error: "Email and password required" })
  }

  const user = await User.findOne({ email })
  if (!user) {
    return res.status(401).json({ error: "Invalid credentials" })
  }

  const valid = await verifyPassword(password, user.passwordHash)
  if (!valid) {
    return res.status(401).json({ error: "Invalid credentials" })
  }

  const token = signToken({
    id: user._id.toString(),
    email: user.email
  })

  res.json({
    token,
    salt: user.encryptionSalt.toString("base64")
  })
}
