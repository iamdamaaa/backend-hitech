import { neon } from "@neondatabase/serverless";

export function getDB() {
    if (!process.env.DB_HOST) {
        throw new Error ("database_URL is not set");
    }
    return neon(process.env.DB_HOST);
}