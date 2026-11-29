/**
 * The shared domain model in one import: households, air data, the plan and error codes. The
 * definitions live in ./model/, one file per domain; this module only re-exports them.
 * Everything numeric in the UI comes from these structures, never from the language model.
 */
export * from "./model/air.js";
export * from "./model/errors.js";
export * from "./model/household.js";
export * from "./model/plan.js";
