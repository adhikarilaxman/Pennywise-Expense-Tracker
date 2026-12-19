import 'dotenv/config';
import express from 'express';
import app from './app.js';
import connectDB from './config/db.js';
import errorHandler from './middleware/errorHandler.js';

const port = process.env.PORT || 5000;
const server = express();
let connectionPromise;

const connectOnce = () => {
  if (!connectionPromise) {
    connectionPromise = connectDB().catch((error) => {
      connectionPromise = undefined;
      throw error;
    });
  }

  return connectionPromise;
};

server.use(async (_req, _res, next) => {
  try {
    await connectOnce();
    next();
  } catch (error) {
    next(error);
  }
});
server.use(app);
server.use(errorHandler);

export default server;

if (process.env.VERCEL !== '1') {
  try {
    await connectOnce();
    server.listen(port, () => {
      console.log(`API server listening on port ${port}`);
    });
  } catch (error) {
    console.error('Failed to start API server:', error);
    process.exitCode = 1;
  }
}
