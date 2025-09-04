const { getJestProjects } = require('@nx/jest');

module.exports = {
  projects: getJestProjects(),
  preset: 'ts-jest',
  testEnvironment: 'node',
  moduleNameMapping: {
    '^@connect-society/(.*)$': '<rootDir>/packages/$1/src',
  },
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
};
