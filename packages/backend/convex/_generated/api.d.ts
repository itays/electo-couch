/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as auth from "../auth.js";
import type * as health from "../health.js";
import type * as http from "../http.js";
import type * as lib_access from "../lib/access.js";
import type * as lib_consent from "../lib/consent.js";
import type * as lib_env from "../lib/env.js";
import type * as lib_language from "../lib/language.js";
import type * as lib_location from "../lib/location.js";
import type * as lib_otp from "../lib/otp.js";
import type * as lib_phone from "../lib/phone.js";
import type * as lib_posting from "../lib/posting.js";
import type * as lib_twilio from "../lib/twilio.js";
import type * as locations from "../locations.js";
import type * as postings from "../postings.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  auth: typeof auth;
  health: typeof health;
  http: typeof http;
  "lib/access": typeof lib_access;
  "lib/consent": typeof lib_consent;
  "lib/env": typeof lib_env;
  "lib/language": typeof lib_language;
  "lib/location": typeof lib_location;
  "lib/otp": typeof lib_otp;
  "lib/phone": typeof lib_phone;
  "lib/posting": typeof lib_posting;
  "lib/twilio": typeof lib_twilio;
  locations: typeof locations;
  postings: typeof postings;
  users: typeof users;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  betterAuth: import("@convex-dev/better-auth/_generated/component.js").ComponentApi<"betterAuth">;
};
