import { beforeEach } from "vitest";
import { writeRateLimiter } from "@/lib/data/rateLimit";

// Päringupiiraja on mooduli tasemel (jagatud kõigi testide vahel): iga test alustab tühjalt.
beforeEach(() => writeRateLimiter.reset());
