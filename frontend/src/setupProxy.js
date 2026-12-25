// react-scripts loads this file by name. In development it passes /api calls
// from the React server (port 3000) to the backend (port 4000).
const { createProxyMiddleware } = require('http-proxy-middleware');

module.exports = function (app) {
  app.use('/api', createProxyMiddleware({ target: 'http://localhost:4000' }));
};
