/// <reference types="vite/client" />
import type { TestConvex } from "convex-test";
import { componentsGeneric, type GenericSchema, type SchemaDefinition } from "convex/server";
import type { ComponentApi } from "./_generated/component";
import schema from "./schema";

const modules = import.meta.glob(["./**/*.ts", "!./**/*.*.ts", "./convex.config.ts"]);

/** Adds the component to a convex-test instance. */
export function register<Schema extends SchemaDefinition<GenericSchema, boolean>>(t: TestConvex<Schema>, name = "pausableClock"): ComponentApi {
  t.registerComponent(name, schema, modules);
  return componentsGeneric()[name] as unknown as ComponentApi;
}
export default { register, schema, modules };
