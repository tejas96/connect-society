const { composePlugins, withNx } = require('@nx/webpack');

// Nx plugins for webpack.
module.exports = composePlugins(withNx(), (config) => {
  // Update the webpack config as needed here.
  // e.g. `config.plugins.push(new MyPlugin())`
  
  // Ensure proper handling of Node.js modules
  config.target = 'node';
  config.externals = {
    'firebase-admin': 'commonjs firebase-admin',
  };

  return config;
});
