// Tests run against a separate database: TEST_DATABASE_URL or <DATABASE_URL db>_test.
import "dotenv/config";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET ||= "test-secret-0123456789abcdef";
process.env.AI_PROVIDER = process.env.TEST_AI_PROVIDER ?? "offline";
if (process.env.TEST_DATABASE_URL) {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
} else if (process.env.DATABASE_URL) {
  process.env.DATABASE_URL = process.env.DATABASE_URL.replace(/\/(\w+)(\?|$)/, "/$1_test$2");
}
