'use strict';
// Standalone replay service for synthetic rounds. No remote transport or wallet.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const {createHash, randomUUID} = require('node:crypto');
const {run, modes} = require('./local/validator.cjs');
const {makeTask, validateGrid} = require('../src/subnet.js');

const root = path.resolve(__dirname, '..');
const store = path.join(root, '.adnet-local');
const host = '127.0.0.1', port = 8765;
const authority = host + ':' + port, origin = 'http://' + authority;
const zero = '0'.repeat(64), limit = 20, bytes = 4096;
const digest = data => createHash('sha256').update(JSON.stringify(data)).digest('hex');
const mirrors = ['history.json', 'mirror.json'].map(name => path.join(store, name));
const problem = (status, message) => Object.assign(new Error(message), {status});
const invalid = () => problem(400, '请核对模式、三个广告版本、场景、种子和九项概率。');

function options(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input) ||
      Object.keys(input).some(k => !['mode','assets','scene','seed','custom'].includes(k))) throw invalid();
  const {mode='normal', assets=['A1','B2','C1'], scene=0, seed=731, custom=null} = input;
  if (!modes.includes(mode) || !Number.isInteger(scene) || scene < 0 || scene > 2 ||
      !Array.isArray(assets) || !assets.every(id => typeof id === 'string')) throw invalid();
  try {
    makeTask(seed, assets);
    if (custom !== null) validateGrid(custom);
  } catch { throw invalid(); }
  return {mode, assets, scene, seed, custom};
}

function requestOf(row) {
  return options({mode:row.mode, assets:row.task.assets, scene:row.scene, seed:row.seed,
    custom:row.models.find(m => m.id === 'M04')?.grid ?? null});
}

let history = [], decision = null, active = null, timer = null;
function verifyRow(row) {
  const {digest:actual, ...rest} = row;
  if (digest(rest) !== actual || !Number.isSafeInteger(row.round) || row.round < 1 ||
      !/^[0-9a-f]{64}$/.test(row.previous) || (row.round === 1 && row.previous !== zero) ||
      !row.localOnly || row.chainSubmitted !== false ||
      !['ready','baseline','frozen'].includes(row.state)) throw Error('round');
  requestOf(row);
  if (row.state === 'ready') {
    let sum = 0;
    for (const m of row.models) {
      if (!Number.isFinite(m.weight) || m.weight < 0) throw Error('weight');
      if (m.weight > 0) validateGrid(m.grid);
      sum += m.weight;
    }
    if (Math.abs(sum - 1) > 1e-8) throw Error('sum');
  }
}

// The newest row commits to its predecessor. Keep the most recent non-frozen
// decision too, even if more than 20 consecutive rounds have been frozen.
function readSnapshot(file) {
  const st = fs.lstatSync(file);
  if (!st.isFile() || st.size > 1024 * 1024) throw Error('file');
  const {checksum, data} = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (digest(data) !== checksum || data.version !== 1 || !Array.isArray(data.history) ||
      data.history.length === 0 || data.history.length !== Math.min(data.history[0].round, limit)) throw Error('snapshot');
  const rows = data.history;
  for (let i = 0; i < rows.length; i++) {
    verifyRow(rows[i]);
    if (i && (rows[i-1].previous !== rows[i].digest || rows[i-1].round !== rows[i].round + 1)) throw Error('link');
  }
  const live = rows.find(row => row.state !== 'frozen');
  if (data.decision) {
    verifyRow(data.decision);
    if (data.decision.state === 'frozen' || (live ? data.decision.digest !== live.digest :
          data.decision.round >= rows.at(-1).round)) throw Error('decision');
  } else if (live) throw Error('missing decision');
  return data;
}

function restore() {
  fs.mkdirSync(store, {recursive:true, mode:0o700});
  if (!fs.lstatSync(store).isDirectory()) throw Error('directory');
  const snapshots = [];
  let bad = false;
  for (const file of mirrors) {
    try { snapshots.push(readSnapshot(file)); }
    catch (err) { if (err.code !== 'ENOENT') bad = true; }
  }
  if (!snapshots.length) {
    if (bad) throw Error('no valid snapshots');
    return;
  }
  snapshots.sort((a,b) => b.history[0].round - a.history[0].round);
  if (snapshots.length === 2 && snapshots[0].history[0].round === snapshots[1].history[0].round &&
      snapshots[0].history[0].digest !== snapshots[1].history[0].digest) throw Error('fork');
  ({history, decision} = snapshots[0]);
  if (bad || snapshots.length < 2) console.warn('本地记录有一份缺失或异常，已使用通过校验的副本。');
  console.log('已恢复本地合成评测，第 ' + history[0].round + ' 轮。');
}

function persist(result) {
  const head = history[0];
  const record = {...result, round:(head?.round || 0) + 1,
    previous:head?.digest || zero, time:new Date().toISOString()};
  record.digest = digest(record);
  verifyRow(record);
  const data = {version:1, history:[record,...history].slice(0,limit),
    decision:record.state === 'frozen' ? decision : record};
  const serialized = JSON.stringify({checksum:digest(data), data});
  let written = 0;
  for (const file of mirrors) {
    const temp = path.join(store, randomUUID() + '.tmp');
    try {
      if (!fs.lstatSync(store).isDirectory()) throw Error('directory');
      fs.writeFileSync(temp, serialized, {flag:'wx', mode:0o600, flush:true});
      fs.renameSync(temp, file);
      written++;
    } catch {
      console.warn('一份本地记录未写入，请检查磁盘空间和目录权限。');
    }
  }
  if (!written) throw problem(503, '无法保存本轮，本地历史保持不变。');
  ({history, decision} = data);
  return record;
}

async function submit(opts) {
  const key = digest(opts);
  if (active) {
    if (key === active.key) return active.promise;
    throw problem(409, '已有任务在运行，请等待复核完成。');
  }
  // Double clicks and retries after a dropped response must not settle twice.
  if (history[0] && digest(requestOf(history[0])) === key) return history[0];
  const promise = run(opts).then(persist);
  active = {key, promise};
  try { return await promise; }
  finally { active = null; }
}

function stop() {
  clearInterval(timer);
  timer = null;
}

function start(opts) {
  if (timer || active) throw problem(409, '请先停止连续发题并等待当前轮结束。');
  let seed = opts.seed;
  const tick = async () => {
    if (active) return;
    try {
      await submit({...opts, seed});
      if (timer !== token) return;
      if (seed >= 999999) stop();
      else seed++;
    } catch {
      console.error('连续评测因进程或存储异常暂停。');
      if (timer === token) stop();
    }
  };
  const token = timer = setInterval(tick, 15000);
  void tick();
}

function choose(scene) {
  const round = decision?.round ?? 0;
  if (decision?.state !== 'ready') return {chosen:null, round, weightSource:'baseline'};
  const scores = decision.task.assets.map((id, i) => ({
    id, p:decision.models.reduce((sum, m) => m.weight > 0 ? sum + m.weight*m.grid[3*scene+i] : sum, 0)
  }));
  const chosen = scores.reduce((a,b) => b.p > a.p ? b : a).id;
  return {chosen, round, weightSource:'verified'};
}

const media = {
  '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8', '.json':'application/json; charset=utf-8',
  '.png':'image/png', '.webp':'image/webp', '.svg':'image/svg+xml',
  '.mp4':'video/mp4', '.pdf':'application/pdf', '.pptx':'application/vnd.openxmlformats-officedocument.presentationml.presentation'
};
const publicPath = /^\/(?:(?:index|lab|proposal|talk|delivery|demo)\.html|miner-example\.json|src\/[a-zA-Z0-9_-]+\.(?:js|css)|assets\/[a-zA-Z0-9_-]+\.(?:webp|png|svg)|deck\/(?:AdNet-AI\.(?:pdf|pptx|mp4)|AdNet-Demo\.pptx))$/;

function serveFile(req,res,name) {
  if (name === '/') {
    res.writeHead(302, {Location:'/index.html#demo'});
    return res.end();
  }
  if (!publicPath.test(name)) throw problem(404,'无此页面。');
  let file = root, info;
  try {
    // Only the two fixed directory levels admitted above can be traversed.
    for (const part of name.slice(1).split('/')) {
      file = path.join(file,part);
      info = fs.lstatSync(file);
      if (info.isSymbolicLink()) throw Error();
    }
    if (!info.isFile()) throw Error();
  } catch { throw problem(404,'无此页面。'); }
  res.writeHead(200, {'Content-Type':media[path.extname(file)], 'Content-Length':info.size});
  if (req.method === 'HEAD') return res.end();
  const stream = fs.createReadStream(file);
  stream.once('error',() => res.destroy());
  res.once('close',() => stream.destroy());
  stream.pipe(res);
}

function reply(res,status,data) {
  if (res.destroyed || res.writableEnded) return;
  const raw = JSON.stringify(data);
  res.writeHead(status, {'Content-Type':media['.json'], 'Content-Length':Buffer.byteLength(raw)});
  res.end(raw);
}

function readBody(req, emptyAllowed) {
  const large = problem(413,'请求体上限为 4 KiB。');
  if (Number(req.headers['content-length']) > bytes) throw large;
  const type = req.headers['content-type'] || '';
  if (req.headers['content-encoding'] ||
      !(emptyAllowed && !type) && !/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(type))
    throw problem(415,'请使用 UTF-8 JSON。');
  return new Promise((resolve,reject) => {
    const chunks = [];
    let n = 0;
    req.on('data',chunk => {
      n += chunk.length;
      if (n > bytes) reject(large);
      else chunks.push(chunk);
    });
    req.once('error',() => reject(problem(400,'请求中断。')));
    req.once('end',() => {
      if (n > bytes) return;
      if (emptyAllowed && !n) return resolve({});
      if (!type) return reject(problem(415,'请使用 UTF-8 JSON。'));
      try {
        resolve(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks))));
      } catch { reject(problem(400,'请提交完整的 JSON 对象。')); }
    });
  });
}

// The process has just one loopback client population. Bound both polling and
// expensive IPC work; no remote IP, cookies or account identifiers are stored.
const windows = {get:[], post:[]};
function throttle(post) {
  const now = performance.now(), q = post ? windows.post : windows.get;
  while (q.length && q[0] < now - 15000) q.shift();
  if (q.length >= (post ? 60 : 300)) throw problem(429,'操作过快，请稍后重试。');
  q.push(now);
}

async function route(req,res) {
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('X-Frame-Options','DENY');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Cross-Origin-Resource-Policy','same-origin');
  res.setHeader('Cache-Control','no-store');
  const from = req.headers.origin;
  if (req.headersDistinct.host?.length !== 1 || req.headers.host !== authority ||
      (from !== undefined && from !== origin) || req.headersDistinct.origin?.length > 1)
    throw problem(403,'只接受本机同源访问。');
  if (!req.url.startsWith('/') || req.url.length > 1024 || req.url.includes('#'))
    throw problem(400,'请求地址无效。');
  const cut = req.url.indexOf('?');
  const name = cut < 0 ? req.url : req.url.slice(0,cut);
  const query = cut < 0 ? '' : req.url.slice(cut+1);
  if (!name.startsWith('/api/')) {
    if (!['GET','HEAD'].includes(req.method)) throw problem(405,'只支持读取静态资源。');
    return serveFile(req,res,name);
  }
  if (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin' &&
      req.headers['sec-fetch-site'] !== 'none') throw problem(403,'只接受本机同源访问。');
  const post = req.method === 'POST';
  if (post && from !== origin) throw problem(403,'缺少本机来源。');
  throttle(post);
  if (req.method === 'GET' && name === '/api/subnet' && !query)
    return reply(res,200,{history,busy:Boolean(active),running:Boolean(timer)});
  if (req.method === 'GET' && name === '/api/choose') {
    if (query && !/^scene=[012]$/.test(query)) throw invalid();
    return reply(res,200,choose(query ? Number(query.at(-1)) : 0));
  }
  if (!post || query || !['/api/round','/api/start','/api/stop'].includes(name))
    throw problem(404,'无此接口。');
  const body = await readBody(req,name === '/api/stop');
  if (name === '/api/stop') {
    if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).length) throw invalid();
    stop();
    return reply(res,200,{running:false});
  }
  const opts = options(body);
  if (name === '/api/start') {
    start(opts);
    return reply(res,200,{running:true});
  }
  if (timer) throw problem(409,'请先停止连续发题。');
  return reply(res,200,await submit(opts));
}

function main() {
  const server = http.createServer({maxHeaderSize:8192, headersTimeout:5000,
    requestTimeout:10000, keepAliveTimeout:3000}, (req,res) => {
    route(req,res).catch(err => {
      if (!req.complete) {
        res.shouldKeepAlive = false;
        req.resume();
      }
      if (res.headersSent) return res.destroy();
      const known = Number.isInteger(err.status) && err.status >= 400 && err.status < 600;
      reply(res,known ? err.status : 500,{error:known ? err.message : '本轮运行失败，未提交新记录。'});
    });
  });
  server.maxConnections = 32;
  server.on('error',err => {
    console.error(err.code === 'EADDRINUSE' ? '端口 8765 已被占用，未启动第二个服务。' : '无法启动本地子网。');
    stop();
    process.exitCode = 1;
  });
  server.listen(port,host,() => {
    try { restore(); }
    catch {
      console.error('无法验证本地记录，已停止服务。请保留 .adnet-local 并检查两份副本。');
      process.exitCode = 1;
      server.close();
      return;
    }
    const url = origin + '/index.html#demo';
    console.log('AdNet AI 双评审台  ' + url);
    console.log('仅使用本机合成数据，无需钱包。按 Ctrl+C 关闭。');
    if (process.platform === 'win32' && process.argv.includes('--open') && process.env.SystemRoot) {
      const child = require('node:child_process').spawn(path.join(process.env.SystemRoot,'explorer.exe'),
        [url], {stdio:'ignore',windowsHide:true});
      child.once('error',() => console.warn('请手动打开上方地址。'));
      child.unref();
    }
  });
  function shutdown() {
    stop();
    server.close();
  }
  process.once('SIGINT',shutdown);
  process.once('SIGTERM',shutdown);
}

if (require.main === module) main();
