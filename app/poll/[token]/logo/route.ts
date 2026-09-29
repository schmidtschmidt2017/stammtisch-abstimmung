import { createPollImageRoutes } from "@/lib/poll-image-route";

/* 012: eigenes Logo einer Abstimmung. */
export const { GET, POST, DELETE } = createPollImageRoutes("poll_logos");
