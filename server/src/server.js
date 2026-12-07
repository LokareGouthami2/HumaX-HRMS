require('dotenv').config();
const app = require('./app');
const prisma = require('./utils/prisma');

const PORT = process.env.PORT || 5000;

async function start() {
  try {
    await prisma.$connect();
    app.listen(PORT, () => {
      console.log(`HumaX HRMS API server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start HumaX server:', err);
    process.exit(1);
  }
}

start();
