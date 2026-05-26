const app = require('./app');
const schedulerService = require('./services/schedulerService');

const PORT = process.env.PORT || 5000;
const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';

app.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(`✦ Server is running in ${process.env.NODE_ENV || 'development'} mode`);
  console.log(`✦ API Gateway: http://localhost:${PORT}`);
  console.log(`✦ Client Portal: ${clientUrl}`);
  console.log(`=======================================================`);

  schedulerService.initializeScheduler();
});
