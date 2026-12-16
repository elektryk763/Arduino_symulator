/* Tworzy samodzielny plik HTML ze źródeł w dist. Wystarczy Node.js. */
const fs = require('node:fs');
const path = require('node:path');
const read = name => fs.readFileSync(path.join(__dirname, 'dist', name), 'utf8');
const html = read('index.html')
  .replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, file) =>
    '<style>\n' + read(file) + '\n</style>')
  .replace(/<script src="([^"]+)"><\/script>/g, (_, file) => {
    const source = read(file);
    if (/<\/script/i.test(source)) throw Error('Sprawdź znacznik zamykający w ' + file);
    return '<script>\n' + source + '\n</script>';
  });
if (/<script src|<link rel="stylesheet"/.test(html)) throw Error('Pozostały odwołania do plików zewnętrznych.');
fs.writeFileSync(path.join(__dirname, 'NanoLab.html'), html, 'utf8');
console.log('Zbudowano NanoLab.html');
