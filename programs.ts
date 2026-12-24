import { z } from "/p/the8020/db/fields.ts";
import { metadataText } from "./localization.ts";
import { programShortcut } from "./types/program.ts";
import {
  kernel,
  type ProgramSummary as ExecutableProgram,
} from "@the8020/kernel";
// @deno-types="./vendor/smol-toml.ts"
import { parse } from "./vendor/smol-toml.js";

const count = z.bigint().nonnegative().max(BigInt(Number.MAX_SAFE_INTEGER));
const scalingSchema = z.strictObject({
  concurrency_per_worker: count.positive().transform(Number).optional(),
  maximum_workers: count.transform(Number).optional(),
  worker_keep_alive: z.string().refine(validDuration).optional(),
}).optional();
const placementSchema = z.strictObject({
  sandbox_group: z.string().refine((value) =>
    value.trim() === value && !value.includes("\0") &&
    new TextEncoder().encode(value).length <= 256
  ).optional(),
  workers_per_sandbox: count.positive().transform(Number).optional(),
}).optional();

// Match service duration units, including compound durations and zero idle time.
function validDuration(value: string): boolean {
  const units: Record<string, number> = {
    ns: 1,
    us: 1000,
    "µs": 1000,
    "μs": 1000,
    ms: 1e6,
    s: 1e9,
    m: 60e9,
    h: 3600e9,
  };
  let total = 0;
  const part = /(\d+(?:\.\d*)?|\.\d+)(ns|us|µs|μs|ms|s|m|h)/y;
  while (part.lastIndex < value.length) {
    const match = part.exec(value);
    if (!match) return false;
    total += Number(match[1]) * units[match[2]!]!;
  }
  return value.length > 0 && Number.isSafeInteger(total);
}

export interface ProgramManifest {
  schema: 1;
  description: string;
  entrypoint: string;
  scaling?: z.infer<typeof scalingSchema>;
  placement?: z.infer<typeof placementSchema>;
  defaultLayout?: string;
  discoverable: boolean;
  uui: boolean;
  shortcut?: string;
}

export interface ProgramMetadata {
  description: string;
  discoverable: boolean;
  uui: boolean;
  shortcut?: string;
  default_layout?: string;
  metadata_error?: string;
}

export interface ProgramSummary extends ExecutableProgram, ProgramMetadata {}

/** Read application metadata alongside the native ready-executable catalog. */
export async function listPrograms(): Promise<ProgramSummary[]> {
  // Programs are package contents: list only those of viewable packages.
  const { viewablePackages } = await import("./src/admin.ts");
  const programs = await viewablePackages(await kernel.programs.list());
  const result: ProgramSummary[] = [];
  for (const program of programs) {
    result.push({
      ...program,
      ...await readProgramMetadata(program, program.program_id),
    });
  }
  return result;
}

/** Metadata failures leave executable identity and native diagnostics intact. */
export async function readProgramMetadata(
  program: Pick<ExecutableProgram, "entrypoint" | "entrypoint_url">,
  id?: string,
): Promise<ProgramMetadata> {
  try {
    if (!safeRelativePath(program.entrypoint)) {
      throw new TypeError("invalid program entrypoint");
    }
    const path = new URL(
      `${"../".repeat(program.entrypoint.split("/").length - 1)}program.toml`,
      program.entrypoint_url,
    );
    if (path.protocol !== "file:") {
      throw new TypeError("invalid program source");
    }
    const manifest = await readProgramManifest(path);
    return {
      description: id
        ? await metadataText(
          id.split("/").slice(0, 2).join("/"),
          `programs.${id.split("/")[2]}.description`,
          manifest.description,
        )
        : manifest.description,
      discoverable: manifest.discoverable,
      uui: manifest.uui,
      ...(manifest.shortcut ? { shortcut: manifest.shortcut } : {}),
      ...(manifest.defaultLayout
        ? { default_layout: manifest.defaultLayout }
        : {}),
    };
  } catch (error) {
    return {
      description: "",
      discoverable: false,
      uui: false,
      metadata_error: error instanceof Error ? error.message : String(error),
    };
  }
}

export async function readProgramManifest(
  path: string | URL,
): Promise<ProgramManifest> {
  const info = await Deno.lstat(path);
  if (!info.isFile || info.isSymlink) {
    throw new TypeError(`invalid program manifest ${path}`);
  }
  using file = await Deno.open(path);
  const bytes = new Uint8Array(16 * 1024);
  const decoder = new TextDecoder();
  let size = 0;
  let text = "";
  while (true) {
    const count = await file.read(bytes);
    if (count === null) break;
    size += count;
    if (size > 1024 * 1024) {
      throw new TypeError(`program manifest exceeds 1 MiB: ${path}`);
    }
    text += decoder.decode(bytes.subarray(0, count), { stream: true });
  }
  text += decoder.decode();
  let source: Record<string, unknown>;
  try {
    source = parse(text, { integersAsBigInt: true });
  } catch (cause) {
    throw new TypeError(`invalid program manifest ${path}`, { cause });
  }
  const {
    schema,
    description,
    entrypoint: declaredEntrypoint = "program.ts",
    default_layout: defaultLayout,
    discoverable = true,
    uui = false,
    shortcut,
  } = source;
  const scaling = scalingSchema.safeParse(source.scaling);
  const placement = placementSchema.safeParse(source.placement);
  const entrypoint = declaredEntrypoint === ""
    ? "program.ts"
    : declaredEntrypoint;
  if (
    schema !== 1n || typeof description !== "string" ||
    description.trim().length === 0 || typeof entrypoint !== "string" ||
    !safeRelativePath(entrypoint) || typeof discoverable !== "boolean" ||
    typeof uui !== "boolean" ||
    !scaling.success || !placement.success ||
    (shortcut !== undefined && !programShortcut.safeParse(shortcut).success) ||
    (defaultLayout !== undefined &&
      (typeof defaultLayout !== "string" ||
        (defaultLayout !== "" && !safeRelativePath(defaultLayout)))) ||
    Object.keys(source).some((key) =>
      ![
        "schema",
        "description",
        "entrypoint",
        "scaling",
        "placement",
        "default_layout",
        "discoverable",
        "uui",
        "shortcut",
      ].includes(key)
    )
  ) {
    throw new TypeError(`invalid program manifest ${path}`);
  }
  return {
    schema: 1,
    description,
    entrypoint,
    ...(scaling.data && { scaling: scaling.data }),
    ...(placement.data && { placement: placement.data }),
    defaultLayout: defaultLayout || undefined,
    discoverable,
    uui,
    ...(typeof shortcut === "string"
      ? { shortcut: shortcut.toUpperCase() }
      : {}),
  };
}

const segmentPattern = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

function validSegment(value: string): boolean {
  return value !== "." && value !== ".." && segmentPattern.test(value);
}

function safeRelativePath(value: string): boolean {
  return value.length > 0 && !value.startsWith("/") && !value.includes("\\") &&
    !value.includes("\0") &&
    value.split("/").every((part) => validSegment(part));
}
