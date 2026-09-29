import { createPollImageRoutes } from "@/lib/poll-image-route";

/* 011: Hintergrundbild einer Abstimmung. */
export const { GET, POST, DELETE } = createPollImageRoutes("poll_backgrounds");
