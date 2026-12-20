// Bundle local runtime assets as lazy Blob URLs. This lets Chrome start the
// game via file:// without fetching sibling files or contacting a CDN.
import { readFileSync as read, writeFileSync as write, readdirSync } from 'node:fs';
const asset = (name) => read('dist/assets/' + name);
let html = read('dist/index.html', 'utf8');
const js = asset(html.match(/src="\.\/assets\/([^"]+.js)"/)[1]).toString();
const css = asset(html.match(/href="\.\/assets\/([^"]+.css)"/)[1])
  .toString()
  .replace(
    /url\(\.\/([^)]+\.woff2?)\)/g,
    (_, name) =>
      'url(data:font/' + name.split('.').pop() + ';base64,' + asset(name).toString('base64') + ')',
  );
const files = {};
for (const file of readdirSync('dist/mediapipe')) {
  if (file === 'hands.js' || file.includes('lite.tflite')) continue;
  files[file] = read('dist/mediapipe/' + file).toString('base64');
}
function embed(assets) {
  const urls = {};
  window.localAsset = (name) => {
    if (urls[name]) return urls[name];
    if (!(name in assets)) throw new Error('Missing local asset ' + name);
    const bin = atob(assets[name]),
      bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const type = name.endsWith('.js')
      ? 'text/javascript'
      : name.endsWith('.wasm')
        ? 'application/wasm'
        : 'application/octet-stream';
    delete assets[name];
    return (urls[name] = URL.createObjectURL(new Blob([bytes], { type })));
  };
}
const script = (src) => '<script>' + src.replace(/<\/script/gi, '<\\/script') + '</script>';
const code =
  script('(' + embed.toString() + ')(' + JSON.stringify(files) + ')') +
  script(read('dist/mediapipe/hands.js', 'utf8')) +
  script('(()=>{' + js + '})();');
html = html
  .replace(/<script type="module".*?<\/script>/, '')
  .replace(/<link rel="stylesheet"[^>]*>/, () => '<style>' + css + '</style>')
  .replace(/<script src=".*?hands.js"><\/script>/, () => code);
const license = [
  'LICENSE',
  'licenses/Matter.txt',
  'licenses/Nunito.txt',
  'licenses/Lilita.txt',
  'licenses/Apache-2.0.txt',
]
  .map((file) => read(file, 'utf8'))
  .join('\n');
write(
  'Qanot.html',
  html +
    '\n<!-- MediaPipe Hands (Google), Apache 2.0. Third-party licenses:\n' +
    license.replaceAll('--', '—') +
    '\n-->',
);
