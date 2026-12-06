import mongoose from "mongoose";

// Disable command buffering so queries fail fast instead of hanging 10s if DB is disconnected
mongoose.set("bufferCommands", false);

export async function connectDB() {
  const isProd = process.env.NODE_ENV === "production";
  const uris = isProd && process.env.MONGO_URI
    ? [process.env.MONGO_URI]
    : [
        process.env.MONGO_URI,
        "mongodb://127.0.0.1:27017/rcc_infrastructure",
        "mongodb://127.0.0.1:27018/rcc_infrastructure",
      ].filter(Boolean);

  const uniqueUris = [...new Set(uris)];

  for (const uri of uniqueUris) {
    try {
      const conn = await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 5000,
        connectTimeoutMS: 5000,
        socketTimeoutMS: 30000,
        maxPoolSize: 10,
        minPoolSize: 2,
      });
      console.log(`[Database] MongoDB Connected: ${conn.connection.host}:${conn.connection.port}`);
      return conn;
    } catch (error) {
      console.warn(`[Database] Connection attempt failed: ${error.message}`);
    }
  }

  console.error("[Database Error] Could not connect to any MongoDB instance.");
  return null;
}

export default connectDB;
