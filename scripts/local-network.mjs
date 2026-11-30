import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";

export const LOCAL_PROJECT = "matchmaking";
export const LOOPBACK_NETWORK = "matchmaking_loopback";
const projectLabel = "com.supabase.cli.project";
const labels = {
  "com.matchmaking.local.project": LOCAL_PROJECT,
  "com.matchmaking.local.purpose": "loopback-development",
};
const bindingOption = "com.docker.network.bridge.host_binding_ipv4";
const projectName = /^supabase_[a-z0-9_-]+_matchmaking$/;
const requiredPorts = new Map([
  ["supabase_db_matchmaking", "54322"],
  ["supabase_kong_matchmaking", "54321"],
  ["supabase_inbucket_matchmaking", "54324"],
]);
const isLoopbackBinding = (address) => address === "127.0.0.1" || address === "::1";

// Docker metadata may contain environment secrets. Capture it, never print it or
// attach it to an error. Commands have argument arrays and never invoke a shell.
function docker(args) {
  const child = spawnSync("docker", args, {
    encoding: "utf8",
    windowsHide: true,
    timeout: 30_000,
    maxBuffer: 8 * 1024 * 1024,
    stdio: ["ignore", "pipe", "pipe"],
  });
  if (child.error || child.status !== 0)
    throw new Error("Docker inspection failed; local services were not authorized.");
  return child.stdout;
}
function records(execute, args) {
  let parsed;
  try {
    parsed = JSON.parse(execute(args));
  } catch {
    throw new Error("Invalid Docker inspection metadata; refusing local services.");
  }
  if (!Array.isArray(parsed))
    throw new Error("Invalid Docker inspection metadata; refusing local services.");
  return parsed;
}
function lines(execute, args) {
  return execute(args).trim().split(/\r?\n/).filter(Boolean);
}
function requireSafeEngine(execute) {
  const version = execute(["version", "--format", "{{.Server.Version}}"]).trim();
  // Docker documents an L2 localhost-publishing bypass before Engine 28.
  const match = /^(\d+)\.\d+\.\d+(?:[-+].*)?$/.exec(version);
  if (!match || Number(match[1]) < 28)
    throw new Error("Docker Engine 28 or newer is required for loopback port isolation.");
}
function inspectNetwork(execute) {
  const names = lines(execute, [
    "network", "ls", "--filter", `name=^${LOOPBACK_NETWORK}$`, "--format", "{{.Name}}",
  ]);
  if (!names.length) return null;
  if (names.length !== 1 || names[0] !== LOOPBACK_NETWORK)
    throw new Error("Ambiguous local Docker network; refusing local services.");
  const found = records(execute, ["network", "inspect", LOOPBACK_NETWORK]);
  if (found.length !== 1)
    throw new Error("Ambiguous local Docker network; refusing local services.");
  return found[0];
}
function validateNetwork(network) {
  const options = network.Options ?? {};
  if (
    network.Name !== LOOPBACK_NETWORK || network.Driver !== "bridge" ||
    network.Scope !== "local" || network.EnableIPv6 !== false || network.EnableIPv4 === false || network.Internal !== false ||
    options[bindingOption] !== "127.0.0.1" ||
    ![undefined, ""].includes(options["com.docker.network.bridge.trusted_host_interfaces"]) ||
    ["ipv4", "ipv6"].some((family) =>
      ![undefined, "nat"].includes(options[`com.docker.network.bridge.gateway_mode_${family}`]),
    ) ||
    Object.entries(labels).some(([key, value]) => network.Labels?.[key] !== value)
  )
    throw new Error("Existing local Docker network is not the dedicated IPv4 loopback bridge.");
  for (const endpoint of Object.values(network.Containers ?? {}))
    if (!projectName.test(endpoint.Name ?? ""))
      throw new Error("A foreign container uses the local bridge; no container was changed.");
}
function inspectProject(execute) {
  const ids = new Set([
    ...lines(execute, ["container", "ls", "--all", "--filter", `label=${projectLabel}=${LOCAL_PROJECT}`, "--format", "{{.ID}}"]),
    ...lines(execute, ["container", "ls", "--all", "--filter", "name=^supabase_.*_matchmaking$", "--format", "{{.ID}}"]),
  ]);
  if (![...ids].every((id) => /^[a-f0-9]{12,64}$/.test(id)))
    throw new Error("Invalid local container identity; refusing local services.");
  if (!ids.size) return [];
  const containers = records(execute, ["container", "inspect", ...ids]);
  if (containers.length !== ids.size || containers.some((container) =>
    !/^[a-f0-9]{64}$/.test(container?.Id ?? "") ||
    ![...ids].some((id) => container.Id.startsWith(id)),
  ))
    throw new Error("Incomplete project container inspection; refusing local services.");
  return containers;
}
function validateContainers(containers, network, requireServices) {
  if (!network && containers.length)
    throw new Error("Existing project containers need a data-preserving stop before loopback startup.");
  const observed = new Set();
  const inspectedIds = new Set();
  for (const container of containers) {
    const name = container.Name?.replace(/^\//, "");
    if (!projectName.test(name ?? "") || container.Config?.Labels?.[projectLabel] !== LOCAL_PROJECT)
      throw new Error("Project container identity is ambiguous; no container was changed.");
    inspectedIds.add(container.Id);
    const networks = Object.keys(container.NetworkSettings?.Networks ?? {});
    if (networks.length !== 1 || networks[0] !== LOOPBACK_NETWORK)
      throw new Error("Existing project containers are outside the dedicated loopback network.");
    if (container.HostConfig?.PublishAllPorts !== false)
      throw new Error("Automatic Docker port publishing is refused.");
    const configured = container.HostConfig?.PortBindings ?? {};
    const effective = container.NetworkSettings?.Ports ?? {};
    const running = container.State?.Running === true;
    for (const [port, bindings] of Object.entries(configured)) {
      if (!Array.isArray(bindings))
        throw new Error("Invalid configured port binding; refusing local services.");
      for (const binding of bindings) {
        // An empty host IP means the verified bridge default, not an explicit
        // wildcard. Running containers must also prove the effective binding.
        if (!["", "127.0.0.1"].includes(binding.HostIp) || !/^\d+$/.test(binding.HostPort ?? ""))
          throw new Error("A configured project port is not restricted to IPv4 loopback.");
        if (running && !(effective[port] ?? []).some((actual) =>
          actual.HostIp === "127.0.0.1" && actual.HostPort === binding.HostPort,
        ))
          throw new Error("A configured project port lacks a verified effective loopback binding.");
      }
    }
    for (const bindings of Object.values(effective)) {
      if (bindings === null) continue;
      if (!Array.isArray(bindings))
        throw new Error("Invalid effective port binding; refusing local services.");
      for (const binding of bindings) {
        if (!isLoopbackBinding(binding.HostIp) || !/^\d+$/.test(binding.HostPort ?? ""))
          throw new Error("A published project port is reachable beyond localhost.");
        if (running && binding.HostIp === "127.0.0.1" && requiredPorts.get(name) === binding.HostPort) observed.add(name);
      }
    }
  }
  for (const id of Object.keys(network?.Containers ?? {}))
    if (!inspectedIds.has(id))
      throw new Error("An unverified container uses the local bridge; no container was changed.");
  if (requireServices && [...requiredPorts.keys()].some((name) => !observed.has(name)))
    throw new Error("PostgreSQL, API and Mailpit must all prove active loopback-only bindings.");
  return { network: LOOPBACK_NETWORK, containers: containers.length, publishedServices: observed.size };
}

// Creates only this named bridge. Never removes networks, changes firewall rules,
// stops containers, or modifies the Docker daemon. The caller handles its own
// project stop if an invariant fails after starting Supabase.
export function prepareLoopbackNetwork({ execute = docker } = {}) {
  requireSafeEngine(execute);
  let network = inspectNetwork(execute);
  if (network) validateNetwork(network);
  const containers = inspectProject(execute);
  validateContainers(containers, network, false);
  const created = !network;
  if (created) {
    execute([
      "network", "create", "--driver", "bridge", "--ipv6=false",
      ...Object.entries(labels).flatMap(([key, value]) => ["--label", `${key}=${value}`]),
      "--opt", `${bindingOption}=127.0.0.1`, LOOPBACK_NETWORK,
    ]);
    network = inspectNetwork(execute);
    if (!network) throw new Error("The loopback bridge was not created; refusing local services.");
    validateNetwork(network);
    validateContainers(inspectProject(execute), network, false);
  }
  return { name: LOOPBACK_NETWORK, created };
}

export function assertLoopbackBindings({ execute = docker, requireServices = true } = {}) {
  requireSafeEngine(execute);
  const network = inspectNetwork(execute);
  if (!network) throw new Error("Dedicated loopback bridge missing; refusing local services.");
  validateNetwork(network);
  return validateContainers(inspectProject(execute), network, requireServices);
}

// The caller enters only after the pre-start network/probe checks passed.
// Keep every post-start check inside this boundary, including async health and
// status validation: a failed final check must not leave a partial stack active.
export async function withLocalStartupCleanup(start, stop) {
  try {
    return await start();
  } catch (error) {
    try {
      await stop();
    } catch {
      throw new Error(
        "Local startup failed and the data-preserving stop of matchmaking could not be confirmed. Keep device access blocked and inspect this project's services manually.",
        { cause: error },
      );
    }
    throw error;
  }
}

// Prove the Docker runtime honors this network's default before publishing any
// real service. Desktop's localhost default can add ::1 beside 127.0.0.1;
// both are local-only, but IPv4 must remain present for the app's fixed URLs.
// The existing local Postgres image runs only sleep: no database,
// credentials, volumes, image pull or listening socket. Docker Desktop behavior
// can differ from the configured bridge option, so metadata alone is insufficient.
export function verifyLoopbackPublishing({
  execute = docker,
  image = "public.ecr.aws/supabase/postgres:17.12.0.002",
} = {}) {
  requireSafeEngine(execute);
  const network = inspectNetwork(execute);
  if (!network) throw new Error("Dedicated loopback bridge missing; refusing local services.");
  validateNetwork(network);
  const token = randomUUID();
  const name = `matchmaking_loopback_probe_${token.replaceAll("-", "")}`;
  let verified = false;
  try {
    execute([
      "container", "run", "--detach", "--pull=never", "--name", name,
      "--label", `com.matchmaking.local.probe=${token}`,
      "--network", LOOPBACK_NETWORK, "--entrypoint", "sleep",
      "--publish", "5432/tcp", image, "60",
    ]);
    const probe = records(execute, ["container", "inspect", name]);
    const container = probe[0];
    const bindings = container?.NetworkSettings?.Ports?.["5432/tcp"];
    if (probe.length !== 1 || container?.Name !== `/${name}` ||
      container?.Config?.Labels?.["com.matchmaking.local.probe"] !== token ||
      container?.State?.Running !== true || !Array.isArray(bindings) || !bindings.length ||
      !bindings.some((binding) => binding.HostIp === "127.0.0.1") ||
      bindings.some((binding) => !isLoopbackBinding(binding.HostIp) || !/^\d+$/.test(binding.HostPort ?? "")))
      throw new Error("Docker runtime did not honor IPv4 loopback publishing; local services remain blocked.");
    verified = true;
  } finally {
    // Even a failed `docker run` can leave a created container. Inspect the random
    // exact name and verify this invocation's unique label before removing it.
    const ids = lines(execute, [
      "container", "ls", "--all", "--filter", `name=^${name}$`, "--format", "{{.ID}}",
    ]);
    if (ids.length) {
      if (ids.length !== 1 || !/^[a-f0-9]{12,64}$/.test(ids[0]))
        throw new Error("Loopback probe cleanup could not verify its exact container.");
      const probe = records(execute, ["container", "inspect", ids[0]]);
      if (probe.length !== 1 || probe[0]?.Name !== `/${name}` ||
        probe[0]?.Config?.Labels?.["com.matchmaking.local.probe"] !== token ||
        !/^[a-f0-9]{64}$/.test(probe[0]?.Id ?? "") || !probe[0].Id.startsWith(ids[0]))
        throw new Error("Loopback probe cleanup refused an unverified container.");
      execute(["container", "rm", "--force", probe[0].Id]);
    } else if (verified)
      throw new Error("Loopback probe disappeared before its cleanup could be verified.");
  }
  return { network: LOOPBACK_NETWORK, verified: true };
}
