import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();
crons.interval("throw away old games", { hours: 1 }, internal.games.tidy, {});
crons.cron("today's small talk", "0 5 * * *", internal.news.refresh, {}); // before anybody's up
crons.cron("today's small talk, second try", "0 8 * * *", internal.news.refresh, {}); // does nothing if the first one worked
export default crons;
