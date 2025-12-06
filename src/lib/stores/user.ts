import { writable, type Writable } from "svelte/store";

export interface User {
    id: string;
    email: string;
    role: "User" | "Admin";
}

export const userStore: Writable<User | null> = writable(null);

