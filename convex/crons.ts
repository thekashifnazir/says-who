import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();
crons.interval("throw away old rooms", { hours: 1 }, internal.rooms.tidy, {});
export default crons;
