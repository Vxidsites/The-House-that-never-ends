// Entry point. Boots the game once the page has loaded.
import { Game } from './core/Game.js';

function fail(msg) {
  document.body.innerHTML = `<div style="color:#d9d3c4;font-family:Georgia,serif;padding:10vh 10vw;line-height:1.7"><h1 style="font-weight:normal">The House Never Ends</h1><p>${msg}</p></div>`;
}

try {
  const c = document.createElement('canvas');
  if (!(c.getContext('webgl2') || c.getContext('webgl'))) throw new Error('WebGL is not available in this browser.');
  new Game();
} catch (e) {
  console.error(e);
  fail('The game could not start: ' + e.message + '<br>Use a current desktop Chrome, Edge, Firefox or Safari, and serve the folder over http (see README).');
}
