import assert from "node:assert/strict";
import test from "node:test";
import {
  assertLoopbackBindings,
  LOOPBACK_NETWORK,
  prepareLoopbackNetwork,
  verifyLoopbackPublishing,
  withLocalStartupCleanup,
} from "./local-network.mjs";

const safeNetwork = () => ({
  Name: LOOPBACK_NETWORK,
  Driver: "bridge",
  Scope: "local",
  Internal: false,
  EnableIPv6: false,
  Labels: {
    "com.matchmaking.local.project": "matchmaking",
    "com.matchmaking.local.purpose": "loopback-development",
  },
  Options: { "com.docker.network.bridge.host_binding_ipv4": "127.0.0.1" },
  Containers: {},
});
const services = () => [
  ["db", "5432/tcp", "54322"],
  ["kong", "8000/tcp", "54321"],
  ["inbucket", "8025/tcp", "54324"],
].map(([service, port, hostPort], index) => ({
  Id: `${index + 1}`.repeat(64),
  Name: `/supabase_${service}_matchmaking`,
  Config: { Labels: { "com.supabase.cli.project": "matchmaking" } },
  State: { Running: true },
  HostConfig: {
    PublishAllPorts: false,
    PortBindings: { [port]: [{ HostIp: "", HostPort: hostPort }] },
  },
  NetworkSettings: {
    Networks: { [LOOPBACK_NETWORK]: {} },
    Ports: { [port]: [{ HostIp: "127.0.0.1", HostPort: hostPort }] },
  },
}));
function fakeDocker({ network = safeNetwork(), containers = [] } = {}) {
  const calls = [];
  const execute = (args) => {
    calls.push(args);
    if (args[0] === "version") return "29.3.0";
    if (args[0] === "network" && args[1] === "ls")
      return network ? LOOPBACK_NETWORK : "";
    if (args[0] === "network" && args[1] === "inspect")
      return JSON.stringify([network]);
    if (args[0] === "container" && args[1] === "ls")
      return containers.map(({ Id }) => Id).join("\n");
    if (args[0] === "container" && args[1] === "inspect")
      return JSON.stringify(containers);
    if (args[0] === "network" && args[1] === "create") {
      network = safeNetwork();
      return "created-local-network";
    }
    throw new Error("Unexpected Docker operation in test.");
  };
  return { execute, calls };
}
function attached(network, containers) {
  network.Containers = Object.fromEntries(containers.map((container) => [
    container.Id, { Name: container.Name.slice(1) },
  ]));
  return network;
}

test("absent bridge is created with scoped labels and an IPv4 loopback default", () => {
  const fixture = fakeDocker({ network: null });
  assert.deepEqual(prepareLoopbackNetwork(fixture), { name: LOOPBACK_NETWORK, created: true });
  const creates = fixture.calls.filter(([kind, operation]) => kind === "network" && operation === "create");
  assert.equal(creates.length, 1);
  assert.deepEqual(creates[0], [
    "network", "create", "--driver", "bridge", "--ipv6=false",
    "--label", "com.matchmaking.local.project=matchmaking",
    "--label", "com.matchmaking.local.purpose=loopback-development",
    "--opt", "com.docker.network.bridge.host_binding_ipv4=127.0.0.1", LOOPBACK_NETWORK,
  ]);
  assert(fixture.calls.every(([kind, operation]) => kind === "version" || ["ls", "inspect", "create"].includes(operation)));
});

test("existing safe stack is reused and all three effective host bindings are proved", () => {
  const containers = services();
  const fixture = fakeDocker({ network: attached(safeNetwork(), containers), containers });
  assert.deepEqual(prepareLoopbackNetwork(fixture), { name: LOOPBACK_NETWORK, created: false });
  assert.deepEqual(assertLoopbackBindings(fixture), {
    network: LOOPBACK_NETWORK, containers: 3, publishedServices: 3,
  });
  assert(!fixture.calls.some(([, operation]) => operation === "create"));
});

test("Desktop dual-stack localhost stays isolated and still requires IPv4 for every configured port", () => {
  const containers = services();
  for (const container of containers)
    for (const bindings of Object.values(container.NetworkSettings.Ports))
      bindings.push({ HostIp: "::1", HostPort: bindings[0].HostPort });
  const fixture = fakeDocker({ containers });
  assert.equal(assertLoopbackBindings(fixture).publishedServices, 3);
  containers[0].NetworkSettings.Ports["5432/tcp"].shift();
  assert.throws(() => assertLoopbackBindings(fixture), /lacks a verified effective/);
});

test("wrong network owner, driver, IPv6, bind and routed gateway are refused without mutation", () => {
  const mutations = [
    (network) => { network.Driver = "overlay"; },
    (network) => { network.Scope = "swarm"; },
    (network) => { network.EnableIPv6 = true; },
    (network) => { network.EnableIPv4 = false; },
    (network) => { delete network.EnableIPv6; },
    (network) => { network.Internal = true; },
    (network) => { network.Options["com.docker.network.bridge.host_binding_ipv4"] = "0.0.0.0"; },
    (network) => { network.Options["com.docker.network.bridge.host_binding_ipv4"] = "::"; },
    (network) => { network.Options["com.docker.network.bridge.gateway_mode_ipv4"] = "nat-unprotected"; },
    (network) => { network.Options["com.docker.network.bridge.gateway_mode_ipv6"] = "routed"; },
    (network) => { network.Options["com.docker.network.bridge.trusted_host_interfaces"] = "eth0"; },
    (network) => { delete network.Labels["com.matchmaking.local.project"]; },
  ];
  for (const mutate of mutations) {
    const network = safeNetwork();
    mutate(network);
    const fixture = fakeDocker({ network });
    assert.throws(() => prepareLoopbackNetwork(fixture), /dedicated IPv4 loopback/);
    assert(!fixture.calls.some(([, operation]) => operation === "create"));
  }
});

test("foreign container on a namesake bridge is preserved and blocks startup", () => {
  const network = safeNetwork();
  network.Containers.foreign = { Name: "flowboard-db-1" };
  const fixture = fakeDocker({ network });
  assert.throws(() => prepareLoopbackNetwork(fixture), /foreign container/);
  assert(fixture.calls.every(([kind, operation]) => kind === "version" || ["ls", "inspect"].includes(operation)));
});

test("legacy project containers prevent any network creation or automatic restart", () => {
  const fixture = fakeDocker({ network: null, containers: services() });
  assert.throws(() => prepareLoopbackNetwork(fixture), /data-preserving stop/);
  assert(!fixture.calls.some(([, operation]) => operation === "create"));
});

test("explicit wildcard, LAN and IPv6 configured ports are rejected even with safe effective ports", () => {
  for (const HostIp of ["0.0.0.0", "::", "::1", "192.168.0.2", undefined]) {
    const containers = services();
    containers[0].HostConfig.PortBindings["5432/tcp"][0].HostIp = HostIp;
    assert.throws(() => assertLoopbackBindings(fakeDocker({ containers })), /configured project port/);
  }
});

test("effective wildcard and IPv6 listeners are rejected, including an extra listener beside loopback", () => {
  for (const HostIp of ["0.0.0.0", "::", "fe80::1", "2001:db8::1", "192.168.0.2", ""]) {
    const containers = services();
    containers[0].NetworkSettings.Ports["5432/tcp"].push({ HostIp, HostPort: "54322" });
    assert.throws(() => assertLoopbackBindings(fakeDocker({ containers })), /published project port/);
  }
});

test("configured default binding requires the actual running port at loopback", () => {
  const containers = services();
  containers[0].NetworkSettings.Ports["5432/tcp"] = null;
  assert.throws(() => assertLoopbackBindings(fakeDocker({ containers })), /lacks a verified effective/);
});

test("stopped and incomplete stacks never pass the post-start service proof", () => {
  const containers = services();
  containers[0].State.Running = false;
  const fixture = fakeDocker({ containers });
  assert.doesNotThrow(() => prepareLoopbackNetwork(fixture));
  assert.throws(() => assertLoopbackBindings(fixture), /must all prove active/);
  assert.throws(() => assertLoopbackBindings(fakeDocker({ containers: services().slice(1) })), /must all prove active/);
  assert.throws(() => assertLoopbackBindings(fakeDocker({ network: null })), /bridge missing/);
});

test("unexpected network attachment, identity and automatic publishing cannot be reused", () => {
  const mutations = [
    (container) => { container.NetworkSettings.Networks.other_project = {}; },
    (container) => { container.Config.Labels["com.supabase.cli.project"] = "other"; },
    (container) => { container.Name = "/flowboard-db-1"; },
    (container) => { container.HostConfig.PublishAllPorts = true; },
  ];
  for (const mutate of mutations) {
    const containers = services();
    mutate(containers[0]);
    assert.throws(() => prepareLoopbackNetwork(fakeDocker({ containers })));
  }
  const network = safeNetwork();
  network.Containers.unverified = { Name: "supabase_unknown_matchmaking" };
  assert.throws(() => prepareLoopbackNetwork(fakeDocker({ network })), /unverified container/);
});

test("invalid Docker metadata fails closed without echoing captured contents", () => {
  const secret = "operator-sensitive-fixture";
  const fixture = fakeDocker();
  const execute = (args) => args[1] === "inspect" ? secret : fixture.execute(args);
  assert.throws(() => prepareLoopbackNetwork({ execute }), (error) =>
    /Invalid Docker inspection/.test(error.message) && !error.message.includes(secret),
  );
  const malformedIds = (args) => args[0] === "container" && args[1] === "ls" ? secret : fixture.execute(args);
  assert.throws(() => prepareLoopbackNetwork({ execute: malformedIds }), (error) =>
    /Invalid local container identity/.test(error.message) && !error.message.includes(secret),
  );
});

test("old and unknown Docker engines block before inspecting or creating services", () => {
  for (const version of ["27.5.1", "20.10.0", "unknown", "sensitive-version-fixture"]) {
    const calls = [];
    const execute = (args) => { calls.push(args); return version; };
    assert.throws(() => prepareLoopbackNetwork({ execute }), /Engine 28 or newer/);
    assert.equal(calls.length, 1);
    assert.equal(calls[0][0], "version");
  }
});

function probeDocker({ addresses = ["127.0.0.1"], runFailure = false, wrongCleanupLabel = false } = {}) {
  const calls = [];
  const base = fakeDocker();
  let probe = null;
  const execute = (args) => {
    calls.push(args);
    if (args[0] === "container" && args[1] === "run") {
      const name = args[args.indexOf("--name") + 1];
      const label = args[args.indexOf("--label") + 1].split("=")[1];
      probe = {
        Id: "d".repeat(64), Name: `/${name}`,
        Config: { Labels: { "com.matchmaking.local.probe": label } },
        State: { Running: true },
        NetworkSettings: { Ports: { "5432/tcp": addresses.map((HostIp) => ({ HostIp, HostPort: "49180" })) } },
      };
      if (runFailure) throw new Error("Probe start failed in fixture.");
      return probe.Id;
    }
    if (args[0] === "container" && args[1] === "inspect") {
      const result = structuredClone(probe);
      if (wrongCleanupLabel && args[2] === probe.Id)
        result.Config.Labels["com.matchmaking.local.probe"] = "someone-else";
      return JSON.stringify([result]);
    }
    if (args[0] === "container" && args[1] === "ls") return probe?.Id ?? "";
    if (args[0] === "container" && args[1] === "rm") {
      assert.equal(args[3], probe.Id);
      probe = null;
      return "removed";
    }
    return base.execute(args);
  };
  return { execute, calls, remainingProbe: () => probe };
}

test("runtime probe proves an effective loopback binding without running a service or pulling an image", () => {
  const fixture = probeDocker();
  assert.deepEqual(verifyLoopbackPublishing(fixture), { network: LOOPBACK_NETWORK, verified: true });
  const run = fixture.calls.find(([, operation]) => operation === "run");
  assert(run.includes("--pull=never"));
  assert.equal(run[run.indexOf("--entrypoint") + 1], "sleep");
  assert(!run.some((argument) => ["--env", "--volume", "-v", "--privileged"].includes(argument)));
  assert.equal(fixture.remainingProbe(), null);
  assert.equal(fixture.calls.filter(([, operation]) => operation === "rm").length, 1);
});

test("runtime probe accepts both localhost families but never IPv6-only or a network address", () => {
  const fixture = probeDocker({ addresses: ["127.0.0.1", "::1"] });
  assert.equal(verifyLoopbackPublishing(fixture).verified, true);
  assert.equal(fixture.remainingProbe(), null);
  for (const addresses of [["::1"], ["127.0.0.1", "fe80::1"], ["127.0.0.1", "2001:db8::1"]]) {
    const invalid = probeDocker({ addresses });
    assert.throws(() => verifyLoopbackPublishing(invalid));
    assert.equal(invalid.remainingProbe(), null);
  }
});

test("a configured loopback network that publishes wildcard or IPv6 fails before real startup and removes only its probe", () => {
  for (const addresses of [["0.0.0.0", "::"], ["127.0.0.1", "::"], ["::1"], []]) {
    const fixture = probeDocker({ addresses });
    assert.throws(() => verifyLoopbackPublishing(fixture), /did not honor IPv4 loopback/);
    assert.equal(fixture.remainingProbe(), null);
    assert.equal(fixture.calls.filter(([, operation]) => operation === "rm").length, 1);
  }
});

test("probe startup failure cleans an exact leftover, while a foreign cleanup identity is preserved", () => {
  const failed = probeDocker({ runFailure: true });
  assert.throws(() => verifyLoopbackPublishing(failed), /Probe start failed/);
  assert.equal(failed.remainingProbe(), null);
  const foreign = probeDocker({ wrongCleanupLabel: true });
  assert.throws(() => verifyLoopbackPublishing(foreign), /cleanup refused an unverified/);
  assert.notEqual(foreign.remainingProbe(), null);
  assert(!foreign.calls.some(([, operation]) => operation === "rm"));
});

test("an incomplete stack rejected by the final service check triggers its data-preserving stop", async () => {
  const containers = services().slice(0, 2);
  const fixture = fakeDocker({ containers });
  let stops = 0;
  await assert.rejects(withLocalStartupCleanup(async () => {
    assertLoopbackBindings({ ...fixture, requireServices: false });
    // A status with an API URL can skip the DB-only restart path, but must
    // still prove Mailpit and every required service before becoming ready.
    await Promise.resolve();
    assertLoopbackBindings(fixture);
  }, () => { stops++; }), /must all prove active/);
  assert.equal(stops, 1);
});

test("a binding becoming unsafe at the final check also triggers cleanup", async () => {
  const containers = services();
  const fixture = fakeDocker({ containers });
  let stops = 0;
  await assert.rejects(withLocalStartupCleanup(async () => {
    assertLoopbackBindings({ ...fixture, requireServices: false });
    containers[0].NetworkSettings.Ports["5432/tcp"].push({ HostIp: "::", HostPort: "54322" });
    assertLoopbackBindings(fixture);
  }, () => { stops++; }), /published project port/);
  assert.equal(stops, 1);
});

test("startup, status and async health failures are preserved after cleanup; success stays running", async () => {
  for (const message of ["Partial start failed", "Local PostgreSQL did not start", "Local Auth health check failed"]) {
    const failure = new Error(message);
    let stops = 0;
    await assert.rejects(withLocalStartupCleanup(async () => {
      await Promise.resolve();
      throw failure;
    }, async () => { stops++; }), (error) => error === failure);
    assert.equal(stops, 1);
  }
  let stops = 0;
  assert.equal(await withLocalStartupCleanup(() => "ready", () => { stops++; }), "ready");
  assert.equal(stops, 0);
});

test("failed cleanup reports unconfirmed stop without echoing command output", async () => {
  const failure = new Error("Sanitized startup failure");
  const secret = "operator-sensitive-fixture";
  await assert.rejects(withLocalStartupCleanup(() => { throw failure; }, () => {
    throw new Error(secret);
  }), (error) => {
    assert.match(error.message, /stop of matchmaking could not be confirmed/);
    assert(!error.message.includes(secret));
    assert.equal(error.cause, failure);
    return true;
  });
});
