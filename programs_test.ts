import { assertEquals, assertRejects } from "@std/assert";
import { listPrograms, readProgramManifest } from "./programs.ts";
import {
  type KernelInvoke,
  kernelInvokeSymbol,
  type ProgramSummary,
} from "@the8020/kernel";
import { packages } from "./src/admin.ts";
import { installContextProvider } from "../kernel/defaults/config/runtime/deno/context/runtime.ts";

/** Run as the system principal, which bypasses application permissions. */
const asSystem = () =>
  installContextProvider(() => ({
    type: "program",
    id: "the8020/packages/test",
    userId: "user:system",
    username: "system",
    authenticated: true,
    nodeId: "test",
    sandboxId: "test",
    workerId: "test",
    contextId: "test",
  }));

Deno.test("program manifests parse TOML and reject invalid UUI flags", async () => {
  const root = await Deno.makeTempDir({ prefix: "the8020-manifest-test-" });
  const path = `${root}/program.toml`;
  try {
    for (
      const [flag, expected] of [["", false], ["uui = false", false], [
        "uui = true # Interactive",
        true,
      ]] as const
    ) {
      await Deno.writeTextFile(
        path,
        `schema = 1\ndescription = 'Example' # Description\n${flag}\n`,
      );
      const manifest = await readProgramManifest(path);
      assertEquals(manifest.uui, expected);
      assertEquals(manifest.description, "Example");
    }
    await Deno.writeTextFile(
      path,
      'schema = 1\ndescription = "Default entrypoint"\nentrypoint = ""\n[scaling]\nworker_keep_alive = "1m30.5s"\nmaximum_workers = 0\nconcurrency_per_worker = 2\n[placement]\nsandbox_group = ""\nworkers_per_sandbox = 16\n',
    );
    const manifest = await readProgramManifest(path);
    assertEquals(manifest.entrypoint, "program.ts");
    assertEquals(manifest.scaling, {
      worker_keep_alive: "1m30.5s",
      maximum_workers: 0,
      concurrency_per_worker: 2,
    });
    assertEquals(manifest.placement, {
      sandbox_group: "",
      workers_per_sandbox: 16,
    });
    await Deno.writeTextFile(
      path,
      'schema = 1\ndescription = "Shortcuts"\nuui = true\nshortcut = "xy11"\n',
    );
    assertEquals((await readProgramManifest(path)).shortcut, "XY11");
    await Deno.writeTextFile(
      path,
      'schema = 1.0\ndescription = "Invalid schema type"\n',
    );
    await assertRejects(
      () => readProgramManifest(path),
      TypeError,
      "invalid program manifest",
    );
    for (
      const flag of [
        'uui = "true"',
        "uui = 1",
        "uui = true\nuui = false",
        "uui = yes",
        "unknown = true",
        "scaling.worker_keep_alive = 90",
        'scaling.worker_keep_alive = "-1s"',
        'scaling.worker_keep_alive = "3"',
        "scaling.concurrency_per_worker = 0",
        "scaling.maximum_workers = -1",
        "scaling.minimum_workers = 0",
        "placement.workers_per_sandbox = 1.0",
        'placement.sandbox_group = " bad"',
        'shortcut = ""',
        'shortcut = "has spaces"',
        'shortcut = "-BAD"',
        'shortcut = "123456789012345678901"',
        "shortcut = 12",
      ]
    ) {
      await Deno.writeTextFile(
        path,
        `schema = 1\ndescription = "Example"\n${flag}\n`,
      );
      await assertRejects(
        () => readProgramManifest(path),
        TypeError,
        "invalid program manifest",
      );
    }
  } finally {
    await Deno.remove(root, { recursive: true });
  }
});

Deno.test("application catalog reads metadata without loading code or changing native validity", async () => {
  const root = await Deno.makeTempDir({ prefix: "the8020-program-metadata-" });
  const globals = globalThis as unknown as Record<symbol, unknown>;
  const previous = globals[kernelInvokeSymbol];
  try {
    const definitions: ProgramSummary[] = [];
    for (const name of ["interactive", "broken", "background"]) {
      const directory = `${root}/${name}`;
      await Deno.mkdir(`${directory}/nested`, { recursive: true });
      await Deno.writeTextFile(
        `${directory}/nested/main.ts`,
        'throw new Error("catalog must not import programs");',
      );
      await Deno.writeTextFile(
        `${directory}/program.toml`,
        name === "broken"
          ? 'schema = 1\ndescription = "Broken"\nuui = "invalid"\n'
          : `schema = 1\ndescription = "${name}"\nentrypoint = "nested/main.ts"\nuui = ${
            name === "interactive"
          }\ndiscoverable = false\ndefault_layout = "layouts/main.json"\nshortcut = "TEST"\n`,
      );
      definitions.push({
        program_id: `acme/tools/${name}`,
        package_id: "acme/tools",
        name,
        commit: "native-commit",
        entrypoint: "nested/main.ts",
        entrypoint_url: new URL(`file://${directory}/nested/main.ts`).href,
      });
    }
    const calls: string[] = [];
    globals[kernelInvokeSymbol] = ((_operation, input) => {
      const operation = String(input.operation);
      calls.push(operation);
      if (operation === "program.list") {
        return Promise.resolve({
          success: true,
          result: structuredClone(definitions),
        });
      }
      if (operation === "package.inspect") {
        return Promise.resolve({
          success: true,
          result: {
            package: {
              package_id: "acme/tools",
              path: "/host/path/not-mounted",
              valid: true,
              programs: [
                ...definitions.map((program) => ({
                  ...program,
                  path: `programs/${program.name}`,
                  valid: true,
                })),
                {
                  program_id: "acme/tools/missing",
                  path: "programs/missing",
                  valid: false,
                  validation_errors: ["missing entrypoint"],
                },
              ],
            },
          },
        });
      }
      throw new Error(`unexpected native operation ${operation}`);
    }) satisfies KernelInvoke;
    const restoreContext = asSystem();
    const programs = await listPrograms().finally(restoreContext);
    assertEquals(
      programs.map((program) => program.program_id),
      definitions.map((program) => program.program_id),
    );
    assertEquals(programs[0]!.description, "interactive");
    assertEquals(programs[0]!.uui, true);
    assertEquals(programs[0]!.shortcut, "TEST");
    assertEquals(programs[0]!.discoverable, false);
    assertEquals(programs[0]!.default_layout, "layouts/main.json");
    assertEquals(programs[0]!.commit, "native-commit");
    assertEquals(
      programs[1]!.metadata_error?.includes("invalid program manifest"),
      true,
    );
    assertEquals(programs[2]!.uui, false);
    assertEquals(programs[2]!.metadata_error, undefined);
    const restoreInspect = asSystem();
    const inspection = await packages.inspect("acme/tools").finally(
      restoreInspect,
    );
    assertEquals(inspection.programs![0]!.uui, true);
    assertEquals(inspection.programs![1]!.valid, true);
    assertEquals(
      inspection.programs![1]!.metadata_error?.includes(
        "invalid program manifest",
      ),
      true,
    );
    assertEquals(inspection.programs![3]!.valid, false);
    assertEquals(inspection.programs![3]!.validation_errors, [
      "missing entrypoint",
    ]);
    assertEquals(calls, ["program.list", "package.inspect"]);
  } finally {
    globals[kernelInvokeSymbol] = previous;
    await Deno.remove(root, { recursive: true });
  }
});

Deno.test("program metadata reads reject oversized and linked manifests", async () => {
  const root = await Deno.makeTempDir();
  try {
    const path = `${root}/program.toml`;
    await Deno.writeTextFile(path, "#".repeat(1024 * 1024 + 1));
    await assertRejects(
      () => readProgramManifest(path),
      TypeError,
      "exceeds 1 MiB",
    );
    await Deno.symlink(path, `${root}/linked.toml`);
    await assertRejects(
      () => readProgramManifest(`${root}/linked.toml`),
      TypeError,
      "invalid program manifest",
    );
  } finally {
    await Deno.remove(root, { recursive: true });
  }
});
