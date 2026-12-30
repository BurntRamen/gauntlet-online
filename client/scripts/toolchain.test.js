const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const http = require("node:http");
const { loadEnvironment, publicEnvironment } = require("../config/environment");
function fixture(t, parent = os.tmpdir()) {
  const directory = fs.mkdtempSync(path.join(parent, "gauntlet-toolchain-"));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  return directory;
}
test("environment precedence, references and test isolation preserve public configuration", t => {
  const dir = fixture(t);
  fs.writeFileSync(path.join(dir, ".env.production.local"), 'REACT_APP_SOURCE=local-production\nURL=https://${HOST}/play\nESCAPED=\\$HOST\nDEFAULT=${MISSING:-fallback}\n');
  fs.writeFileSync(path.join(dir, ".env.local"), "REACT_APP_SOURCE=local\nONLY_LOCAL=yes\n");
  fs.writeFileSync(path.join(dir, ".env.production"), "REACT_APP_SOURCE=production\n");
  fs.writeFileSync(path.join(dir, ".env"), "REACT_APP_SOURCE=base\nHOST=ignored\n");
  const env = loadEnvironment(dir, "production", { HOST: "example.test" });
  assert.equal(env.REACT_APP_SOURCE, "local-production");
  assert.equal(env.URL, "https://example.test/play");
  assert.equal(env.ESCAPED, "$HOST"); assert.equal(env.DEFAULT, "fallback");
  assert.equal(loadEnvironment(dir, "production", { REACT_APP_SOURCE: "hosted" }).REACT_APP_SOURCE, "hosted");
  assert.equal(loadEnvironment(dir, "test", {}).ONLY_LOCAL, undefined);
  fs.writeFileSync(path.join(dir, ".env.test"), "A=${B}\nB=${A}\n");
  assert.throws(() => loadEnvironment(dir, "test", {}), /Circular/);
});
test("only explicitly public variables reach browser definitions and HTML", () => {
  const env = { REACT_APP_SOCKET_URL: "https://api.example.test", PUBLIC_URL: "/game/", SUPABASE_SERVICE_ROLE_KEY: "private-sentinel", GAUNTLET_GITHUB_TOKEN: "private-sentinel" };
  assert.deepEqual(publicEnvironment("production", env), { REACT_APP_MENU_LAYOUT_CUSTOMIZATION: "false", REACT_APP_SOCKET_URL: env.REACT_APP_SOCKET_URL, NODE_ENV: "production", PUBLIC_URL: "/game" });
  assert.equal(publicEnvironment("production", { REACT_APP_MENU_LAYOUT_CUSTOMIZATION: "true" }).REACT_APP_MENU_LAYOUT_CUSTOMIZATION, "true");
  const config = require("../config/webpack.config")("production", env);
  assert.equal(JSON.stringify(config.plugins).includes("private-sentinel"), false);
});
test("generated HTML preserves the startup template and orders only hashed entry assets", async t => {
  // Some Windows temp directories contain a literal !, reserved by Webpack.
  const cache = path.join(__dirname, "../node_modules/.cache");
  fs.mkdirSync(cache, { recursive: true });
  const dir = fixture(t, cache);
  const webpack = require("webpack");
  const createConfig = require("../config/webpack.config");
  fs.writeFileSync(path.join(dir, "entry.js"), "import './theme.css'; window.ready = true; window.loadDeferred = () => import('./lazy.js');");
  fs.writeFileSync(path.join(dir, "theme.css"), "body { color: navy; }");
  fs.writeFileSync(path.join(dir, "lazy.js"), "export const ready = true;");
  for (const [mode, prefix] of [["production", "/"], ["development", "/game/"]]) {
    const config = createConfig(mode, { PUBLIC_URL: prefix });
    const output = path.join(dir, mode);
    config.cache = false;
    config.entry = path.join(dir, "entry.js");
    config.output.path = output;
    config.optimization.runtimeChunk = "single";
    const compiler = webpack(config);
    await new Promise((resolve, reject) => compiler.run((error, stats) => compiler.close(closeError => {
      if (error || closeError) return reject(error || closeError);
      if (stats.hasErrors() || stats.hasWarnings()) return reject(new Error(stats.toString({ preset: "errors-warnings" })));
      resolve();
    })));
    const html = fs.readFileSync(path.join(output, "index.html"), "utf8");
    const manifest = JSON.parse(fs.readFileSync(path.join(output, "asset-manifest.json"), "utf8"));
    const [head, body] = html.split("</head>");
    const scripts = [...body.matchAll(/<script defer src="([^"]+)"><\/script>/g)].map(([, source]) => source);
    const styles = [...head.matchAll(/<link href="([^"]+)" rel="stylesheet">/g)].map(([, source]) => source);
    assert.deepEqual(scripts, manifest.entrypoints.filter(name => name.endsWith(".js")).map(name => prefix + name));
    assert.deepEqual(styles, manifest.entrypoints.filter(name => name.endsWith(".css")).map(name => prefix + name));
    assert.equal(scripts.length, 2);
    assert.match(scripts[0], /\/runtime\.[a-f\d]{8}\.js$/);
    assert.match(scripts[1], /\/main\.[a-f\d]{8}\.js$/);
    assert.equal(styles.length, 1);
    assert.match(styles[0], /\/main\.[a-f\d]{8}\.css$/);
    for (const name of manifest.entrypoints) assert.ok(fs.existsSync(path.join(output, name)));
    const lazyAsset = Object.keys(manifest.files).find(name => name.endsWith(".chunk.js"));
    assert.ok(lazyAsset);
    assert.ok(!html.includes(lazyAsset));
    assert.equal(manifest.files["index.html"], prefix + "index.html");
    assert.ok(head.includes("<title>Gauntlet Online</title>"));
    for (const asset of ["favicon.ico", "logo192.png", "manifest.json"]) assert.ok(head.includes('href="' + prefix + asset + '"'));
    const artworkJson = head.match(/<script type="application\/json" id="initiative-campaign-art">([^<]+)<\/script>/)[1];
    assert.deepEqual(JSON.parse(artworkJson), require("../public/assets/gauntlet/campaigns/initiative-art-v2.json"));
    assert.ok(body.includes("<noscript>You need to enable JavaScript to run this app.</noscript>"));
    assert.ok(body.includes('id="root"'));
    assert.doesNotMatch(html, /%PUBLIC_URL%|%INITIATIVE_CAMPAIGN_ART%/);
  }
});

test("reviewed YAML override preserves NYC config loading and rejects malformed or executable YAML", async t => {
  const dir = fixture(t), { loadNycConfig } = require("@istanbuljs/load-nyc-config");
  fs.writeFileSync(path.join(dir, "package.json"), "{}");
  fs.writeFileSync(path.join(dir, "base.yml"), "all: true\ninclude:\n  - src/**/*.js\ncheck-coverage: true\n");
  fs.writeFileSync(path.join(dir, ".nycrc.yml"), "extends: ./base.yml\nreporter: [text, lcov]\nexclude: test/**\n");
  const config = await loadNycConfig({ cwd: dir });
  assert.equal(config.all, true); assert.equal(config.checkCoverage, true);
  assert.deepEqual(config.include, ["src/**/*.js"]); assert.deepEqual(config.exclude, ["test/**"]); assert.deepEqual(config.reporter, ["text", "lcov"]);
  fs.writeFileSync(path.join(dir, ".nycrc.yml"), "include: [missing-end\n");
  await assert.rejects(loadNycConfig({ cwd: dir }));
  fs.writeFileSync(path.join(dir, ".nycrc.yml"), 'include: !!js/function "function () { return 1; }"');
  await assert.rejects(loadNycConfig({ cwd: dir }), /unknown.*tag/);
});
test("development HTTP serves compiled assets and SPA routes but rejects cross-origin and filesystem access", async t => {
  const dir = fixture(t);
  fs.writeFileSync(path.join(dir, "index.html"), "<h1>Gauntlet</h1>");
  fs.writeFileSync(path.join(dir, "app.js"), "window.ready = true;");
  fs.writeFileSync(path.join(dir, ".env"), "PRIVATE=secret");
  const server = require("./start").createServer(dir);
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise(resolve => { server.closeAllConnections(); server.close(resolve); }));
  const port = server.address().port;
  const request = (url, headers = {}, method = "GET") => new Promise((resolve, reject) => {
    http.request({ hostname: "127.0.0.1", port, path: url, headers, method }, response => { let body = ""; response.on("data", data => { body += data; }); response.on("end", () => resolve({ status: response.statusCode, body, headers: response.headers })); }).on("error", reject).end();
  });
  assert.equal((await request("/admin/gauntlet")).body, "<h1>Gauntlet</h1>");
  assert.equal((await request("/app.js")).headers["content-type"], "text/javascript; charset=utf-8");
  assert.equal((await request("/missing.js")).status, 404);
  for (const url of ["/%2e%2e/private", "/.env", "/%5c..%5cprivate", "/C:/private", "/%00"]) assert.equal((await request(url)).status, 403);
  assert.equal((await request("/%zz")).status, 400);
  assert.equal((await request("/", { host: `attacker.test:${port}` })).status, 403);
  assert.equal((await request("/", { origin: "https://attacker.test" })).status, 403);
  assert.equal((await request("/", { "sec-fetch-site": "cross-site" })).status, 403);
  assert.equal((await request("/", {}, "POST")).status, 405);
});
