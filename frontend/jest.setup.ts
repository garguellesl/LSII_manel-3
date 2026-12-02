import '@testing-library/jest-dom';
import { TextDecoder, TextEncoder } from 'util';

// react-router v7 needs TextEncoder/TextDecoder, which jsdom does not provide
Object.assign(globalThis, { TextEncoder, TextDecoder });

import fetchMock from 'jest-fetch-mock';

jest.mock('./src/utils/Env', () => ({
  getEnv: () => ({
    API_BASE_URL: 'other',
    MEDIA_BASE_URL: 'development',
  }),
}));

fetchMock.enableMocks();

// App tests keep the optional provider unavailable unless the test enables it explicitly.
jest.mock('./src/utils/googleAuthClient', () => ({
  googleAuthClient: {
    available: async () => false,
    startUrl: () => '/oauth2/authorization/google',
  },
}));
