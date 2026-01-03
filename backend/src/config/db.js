import mongoose from "mongoose"

export async function connectDB() {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      autoIndex: true
    })

    console.log("✅ MongoDB connected successfully")
  } catch (err) {
    console.error("❌ MongoDB connection failed")
    console.error(err.message)
    process.exit(1)
  }
}
