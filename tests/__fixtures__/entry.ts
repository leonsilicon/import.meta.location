import { getLocation } from "./dep.ts";

console.log("dep", JSON.stringify(getLocation()));
console.log("entry", JSON.stringify(import.meta.location));
