// The rate limiter keeps its state in memory, so start every test with an empty one.
const rateLimiter = require("../../src/services/rateLimiter");

beforeEach(() => rateLimiter.reset());
afterEach(() => jest.restoreAllMocks());
